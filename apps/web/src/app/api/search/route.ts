import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withRateLimit } from '@learnloop/core/pipeline';
import {
  searchQuerySchema,
  searchParamsToObject,
  searchResources,
  searchTutors,
} from '@learnloop/core/search';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * GET /api/search
 *
 * Main search endpoint. Accepts query params for text search, tab selection, and filters.
 * Rate limited: 30 req/min per IP.
 *
 * SR-09: All input validated via zod schema.
 * SR-11: All queries parameterized via Prisma ORM.
 */
export const GET = pipeline(withRateLimit('search', 30, 60))(async (
  req: NextRequest,
  _ctx: PipelineContext,
) => {
  // Parse and validate query params
  const params = searchParamsToObject(req.nextUrl.searchParams);
  const parsed = searchQuerySchema.safeParse(params);

  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    return NextResponse.json(
      { error: 'Invalid search parameters.', fields: fieldErrors },
      { status: 400 },
    );
  }

  const query = parsed.data;

  // Route to the appropriate search service based on tab
  if (query.tab === 'tutors') {
    const results = await searchTutors(query);
    return NextResponse.json(results);
  }

  // Default: notes (resources) search
  // Skills tab also returns resources tagged with skill-like topics
  const results = await searchResources(query);
  return NextResponse.json(results);
});
