import { NextRequest, NextResponse } from 'next/server';
import { pipeline, withRateLimit } from '@learnloop/core/pipeline';
import { suggestionQuerySchema, getSuggestions } from '@learnloop/core/search';
import type { PipelineContext } from '@learnloop/core/pipeline';

/**
 * GET /api/search/suggestions
 *
 * Typeahead suggestions endpoint. Returns courses first, then universities.
 * Rate limited: 60 req/min per IP (higher limit for typeahead).
 *
 * SR-09: Input validated.
 * SR-11: Parameterized queries.
 */
export const GET = pipeline(withRateLimit('suggestions', 60, 60))(async (
  req: NextRequest,
  _ctx: PipelineContext,
) => {
  const q = req.nextUrl.searchParams.get('q') ?? '';
  const limitStr = req.nextUrl.searchParams.get('limit') ?? '8';

  const parsed = suggestionQuerySchema.safeParse({ q, limit: limitStr });
  if (!parsed.success) {
    return NextResponse.json({ suggestions: [] });
  }

  const suggestions = await getSuggestions(parsed.data.q, parsed.data.limit);
  return NextResponse.json({ suggestions });
});
