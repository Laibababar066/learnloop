import { prisma } from '../db/client';
import { parseSearchQuery } from './query-parser';
import type { SearchQuery } from './search-schemas';

/**
 * Search Tutors — find tutors by subject, course, name, or university.
 *
 * SR-11: Parameterized queries only via Prisma ORM.
 * Cross-university by default.
 */

export interface TutorSearchResult {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  hourlyRateMinor: number;
  isAvailable: boolean;
  isVerifiedTutor: boolean;
  userName: string;
  userVerificationStatus: string;
  universityShortName: string;
  universityName: string;
  subjects: string[];
  avgRating: number | null;
  reviewCount: number;
}

export interface SearchTutorsResult {
  items: TutorSearchResult[];
  nextCursor: string | null;
  total: number;
}

export async function searchTutors(params: SearchQuery): Promise<SearchTutorsResult> {
  const parsed = parseSearchQuery(params.q);

  // Build where clause
  const where = buildTutorWhereClause(parsed, params);

  const total = await prisma.tutorProfile.count({ where });

  const tutors = await prisma.tutorProfile.findMany({
    where,
    include: {
      user: {
        select: {
          fullName: true,
          verificationStatus: true,
          university: {
            select: { name: true, shortName: true },
          },
        },
      },
      subjects: {
        include: {
          course: {
            select: { name: true },
          },
        },
      },
    },
    orderBy: [{ isVerifiedTutor: 'desc' }, { hourlyRateMinor: 'asc' }],
    take: params.limit + 1,
    ...(params.cursor ? { cursor: { id: params.cursor }, skip: 1 } : {}),
  });

  const hasMore = tutors.length > params.limit;
  const items = tutors.slice(0, params.limit);

  const results: TutorSearchResult[] = items.map((t) => ({
    id: t.id,
    userId: t.userId,
    headline: t.headline,
    bio: t.bio,
    hourlyRateMinor: t.hourlyRateMinor,
    isAvailable: t.isAvailable,
    isVerifiedTutor: t.isVerifiedTutor,
    userName: t.user.fullName,
    userVerificationStatus: t.user.verificationStatus,
    universityShortName: t.user.university?.shortName ?? '',
    universityName: t.user.university?.name ?? '',
    subjects: t.subjects.map((s) => s.course.name),
    avgRating: null,
    reviewCount: 0,
  }));

  return {
    items: results,
    nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null,
    total,
  };
}

function buildTutorWhereClause(
  parsed: ReturnType<typeof parseSearchQuery>,
  params: SearchQuery,
): import('@prisma/client').Prisma.TutorProfileWhereInput {
  const conditions: import('@prisma/client').Prisma.TutorProfileWhereInput[] = [
    { isAvailable: true },
  ];

  // University filter
  const uniFilters = [...parsed.universityTokens, ...(params.universities as string[])];
  if (uniFilters.length > 0) {
    conditions.push({
      user: {
        university: {
          shortName: { in: uniFilters },
        },
      },
    });
  }

  // Course/subject filter
  if (parsed.courseTokens.length > 0) {
    conditions.push({
      subjects: {
        some: {
          course: {
            OR: parsed.courseTokens.map((name) => ({
              OR: [
                { name: { contains: name, mode: 'insensitive' as const } },
                { aliases: { has: name } },
              ],
            })),
          },
        },
      },
    });
  }

  // Free text search (name, headline, bio)
  if (parsed.freeTextTokens.length > 0) {
    const textQuery = parsed.freeTextTokens.join(' ');
    conditions.push({
      OR: [
        { headline: { contains: textQuery, mode: 'insensitive' } },
        { bio: { contains: textQuery, mode: 'insensitive' } },
        { user: { fullName: { contains: textQuery, mode: 'insensitive' } } },
      ],
    });
  }

  // Fallback: if raw query didn't parse into anything, search broadly
  if (
    parsed.freeTextTokens.length === 0 &&
    parsed.courseTokens.length === 0 &&
    parsed.universityTokens.length === 0 &&
    parsed.raw.length > 0
  ) {
    conditions.push({
      OR: [
        { headline: { contains: parsed.raw, mode: 'insensitive' } },
        { bio: { contains: parsed.raw, mode: 'insensitive' } },
        { user: { fullName: { contains: parsed.raw, mode: 'insensitive' } } },
        {
          subjects: {
            some: {
              course: {
                OR: [
                  { name: { contains: parsed.raw, mode: 'insensitive' } },
                  { aliases: { hasSome: [parsed.raw] } },
                ],
              },
            },
          },
        },
      ],
    });
  }

  return { AND: conditions };
}
