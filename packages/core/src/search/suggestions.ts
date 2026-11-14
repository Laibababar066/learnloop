import { prisma } from '../db/client';

/**
 * Typeahead Suggestions
 *
 * Returns quick suggestions for the search bar:
 * - Courses first (matched by name, code, or alias)
 * - Then university names
 *
 * SR-11: Parameterized queries only via Prisma ORM.
 */

export interface Suggestion {
  type: 'course' | 'university';
  label: string;
  sublabel?: string;
  value: string;
}

export async function getSuggestions(query: string, limit: number = 8): Promise<Suggestion[]> {
  if (!query || query.length < 1) return [];

  const suggestions: Suggestion[] = [];
  const q = query.trim();

  // 1. Course suggestions (matched by name, code, or alias)
  // Get distinct course names across universities
  const courses = await prisma.course.findMany({
    where: {
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { code: { contains: q, mode: 'insensitive' } },
        { aliases: { hasSome: [q] } },
      ],
    },
    select: {
      name: true,
      code: true,
      university: {
        select: { shortName: true },
      },
    },
    take: limit * 2, // Fetch extra for deduplication
    distinct: ['name'],
    orderBy: { name: 'asc' },
  });

  // Deduplicate by course name (since same course exists at multiple universities)
  const seenCourses = new Set<string>();
  for (const c of courses) {
    if (seenCourses.has(c.name)) continue;
    seenCourses.add(c.name);

    // Count universities offering this course
    const uniCount = courses.filter((cc) => cc.name === c.name).length;
    const sublabel = uniCount > 1 ? `${uniCount} universities` : c.university.shortName;

    suggestions.push({
      type: 'course',
      label: c.name,
      sublabel,
      value: c.name,
    });

    if (suggestions.length >= limit) break;
  }

  // 2. University suggestions (if we still have room)
  if (suggestions.length < limit) {
    const remaining = limit - suggestions.length;
    const universities = await prisma.university.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { shortName: { contains: q, mode: 'insensitive' } },
          { aliases: { hasSome: [q] } },
        ],
      },
      select: {
        shortName: true,
        name: true,
      },
      take: remaining,
      orderBy: { name: 'asc' },
    });

    for (const u of universities) {
      suggestions.push({
        type: 'university',
        label: u.shortName,
        sublabel: u.name,
        value: u.shortName,
      });
    }
  }

  return suggestions;
}
