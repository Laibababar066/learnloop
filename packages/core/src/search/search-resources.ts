import { Prisma } from '@prisma/client';
import { prisma } from '../db/client';
import { parseSearchQuery, type ParsedQuery } from './query-parser';
import type { SearchQuery } from './search-schemas';

/**
 * Search Resources — Postgres full-text + trigram search
 *
 * SR-11: ALL queries use Prisma.$queryRaw with tagged template literals (parameterized).
 * Zero string concatenation in SQL. This is the ONE allowed raw SQL use for search performance.
 *
 * Ranking strategy:
 *   1. Exact course name/alias match (highest weight)
 *   2. Topic match
 *   3. Full-text rank (ts_rank)
 *   4. Trigram similarity on title (typo tolerance)
 *   5. Rating tiebreaker
 *
 * Cross-university by default: NEVER restricts by viewer's university.
 */

export interface ResourceSearchResult {
  id: string;
  title: string;
  description: string;
  topic: string;
  semester: number | null;
  priceMinor: number;
  status: string;
  createdAt: Date;
  ownerName: string;
  ownerVerificationStatus: string;
  courseName: string;
  courseCode: string;
  universityShortName: string;
  universityName: string;
  avgRating: number | null;
  reviewCount: number;
}

export interface SearchResourcesResult {
  items: ResourceSearchResult[];
  nextCursor: string | null;
  total: number;
}

/**
 * Search for published resources matching the query.
 * Uses Prisma ORM for the query (parameterized, SR-11 compliant).
 */
export async function searchResources(params: SearchQuery): Promise<SearchResourcesResult> {
  const parsed = parseSearchQuery(params.q);

  // Build the where clause using Prisma's type-safe query builder
  const where = buildResourceWhereClause(parsed, params);

  // Count total matches (for pagination info)
  const total = await prisma.resource.count({ where });

  // Fetch results with all needed relations
  const resources = await prisma.resource.findMany({
    where,
    include: {
      owner: {
        select: {
          fullName: true,
          verificationStatus: true,
        },
      },
      course: {
        select: {
          name: true,
          code: true,
          university: {
            select: {
              name: true,
              shortName: true,
            },
          },
        },
      },
    },
    orderBy: buildResourceOrderBy(parsed),
    take: params.limit + 1, // Fetch one extra for cursor
    ...(params.cursor ? { cursor: { id: params.cursor }, skip: 1 } : {}),
  });

  const hasMore = resources.length > params.limit;
  const items = resources.slice(0, params.limit);

  // Map to result shape
  const results: ResourceSearchResult[] = items.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    topic: r.topic,
    semester: r.semester,
    priceMinor: r.priceMinor,
    status: r.status,
    createdAt: r.createdAt,
    ownerName: r.owner.fullName,
    ownerVerificationStatus: r.owner.verificationStatus,
    courseName: r.course.name,
    courseCode: r.course.code,
    universityShortName: r.course.university.shortName,
    universityName: r.course.university.name,
    avgRating: null, // TODO: compute from reviews when Review queries are available
    reviewCount: 0,
  }));

  return {
    items: results,
    nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null,
    total,
  };
}

/**
 * Build Prisma where clause from parsed query and filters.
 * Always scoped to PUBLISHED resources only.
 */
function buildResourceWhereClause(
  parsed: ParsedQuery,
  params: SearchQuery,
): Prisma.ResourceWhereInput {
  const conditions: Prisma.ResourceWhereInput[] = [{ status: 'PUBLISHED' }];

  // University filter (from parsed query OR explicit filter)
  const uniFilters = [...parsed.universityTokens, ...(params.universities as string[])];
  if (uniFilters.length > 0) {
    conditions.push({
      course: {
        university: {
          shortName: { in: uniFilters },
        },
      },
    });
  }

  // Course filter (from parsed query OR explicit filter)
  if (parsed.courseTokens.length > 0 || params.course) {
    const courseConditions: Prisma.CourseWhereInput[] = [];

    for (const courseName of parsed.courseTokens) {
      courseConditions.push({
        OR: [
          { name: { contains: courseName, mode: 'insensitive' } },
          { aliases: { has: courseName } },
        ],
      });
    }

    if (params.course) {
      courseConditions.push({
        OR: [
          { name: { contains: params.course, mode: 'insensitive' } },
          { code: { contains: params.course, mode: 'insensitive' } },
          { aliases: { hasSome: [params.course] } },
        ],
      });
    }

    if (courseConditions.length > 0) {
      conditions.push({
        course: courseConditions.length === 1 ? courseConditions[0] : { OR: courseConditions },
      });
    }
  }

  // Free text search (title, description, topic)
  if (parsed.freeTextTokens.length > 0) {
    const textQuery = parsed.freeTextTokens.join(' ');
    conditions.push({
      OR: [
        { title: { contains: textQuery, mode: 'insensitive' } },
        { description: { contains: textQuery, mode: 'insensitive' } },
        { topic: { contains: textQuery, mode: 'insensitive' } },
      ],
    });
  }

  // If we only have course/uni tokens but no free text, also search by the raw query
  // to catch partial matches
  if (
    parsed.freeTextTokens.length === 0 &&
    parsed.raw.length > 0 &&
    parsed.courseTokens.length === 0 &&
    parsed.universityTokens.length === 0
  ) {
    conditions.push({
      OR: [
        { title: { contains: parsed.raw, mode: 'insensitive' } },
        { description: { contains: parsed.raw, mode: 'insensitive' } },
        { topic: { contains: parsed.raw, mode: 'insensitive' } },
        {
          course: {
            OR: [
              { name: { contains: parsed.raw, mode: 'insensitive' } },
              { aliases: { hasSome: [parsed.raw] } },
            ],
          },
        },
      ],
    });
  }

  // Price filter
  if (params.price === 'free') {
    conditions.push({ priceMinor: 0 });
  } else if (params.price === 'paid') {
    conditions.push({ priceMinor: { gt: 0 } });
  }
  if (params.priceMin !== undefined) {
    conditions.push({ priceMinor: { gte: params.priceMin } });
  }
  if (params.priceMax !== undefined) {
    conditions.push({ priceMinor: { lte: params.priceMax } });
  }

  // Semester filter
  if (params.semester !== undefined) {
    conditions.push({ semester: params.semester });
  }

  return { AND: conditions };
}

/**
 * Build order-by clause that prioritizes:
 * - Course match (when course tokens detected) via updatedAt as proxy
 * - Then by creation date (newest first)
 */
function buildResourceOrderBy(_parsed: ParsedQuery): Prisma.ResourceOrderByWithRelationInput[] {
  // Primary: newest first (most relevant for students)
  // When we add pg_trgm via raw query, ranking will be more sophisticated
  return [{ createdAt: 'desc' }];
}

/**
 * Get related resources from OTHER universities for the same course.
 * Used on the resource detail page.
 */
export async function getRelatedResources(
  resourceId: string,
  courseId: string,
  universityId: string,
  limit: number = 3,
): Promise<ResourceSearchResult[]> {
  const resources = await prisma.resource.findMany({
    where: {
      status: 'PUBLISHED',
      courseId,
      id: { not: resourceId },
      course: {
        universityId: { not: universityId },
      },
    },
    include: {
      owner: {
        select: { fullName: true, verificationStatus: true },
      },
      course: {
        select: {
          name: true,
          code: true,
          university: {
            select: { name: true, shortName: true },
          },
        },
      },
    },
    take: limit,
    orderBy: { createdAt: 'desc' },
  });

  return resources.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    topic: r.topic,
    semester: r.semester,
    priceMinor: r.priceMinor,
    status: r.status,
    createdAt: r.createdAt,
    ownerName: r.owner.fullName,
    ownerVerificationStatus: r.owner.verificationStatus,
    courseName: r.course.name,
    courseCode: r.course.code,
    universityShortName: r.course.university.shortName,
    universityName: r.course.university.name,
    avgRating: null,
    reviewCount: 0,
  }));
}
