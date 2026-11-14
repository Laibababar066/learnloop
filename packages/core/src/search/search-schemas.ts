import { z } from 'zod';

/**
 * SR-09: Zod validation schemas for search endpoints.
 * All query inputs length-capped and type-coerced.
 */

/** Max allowed search query length */
export const MAX_QUERY_LENGTH = 200;

/** Allowed search tab values */
export const SEARCH_TABS = ['notes', 'tutors', 'skills'] as const;
export type SearchTab = (typeof SEARCH_TABS)[number];

/** Price filter enum */
export const PRICE_FILTERS = ['any', 'free', 'paid'] as const;
export type PriceFilter = (typeof PRICE_FILTERS)[number];

/**
 * Main search query schema.
 * Used by GET /api/search — all params arrive as strings from URL.
 */
export const searchQuerySchema = z
  .object({
    q: z
      .string()
      .max(MAX_QUERY_LENGTH, `Query must be at most ${MAX_QUERY_LENGTH} characters.`)
      .trim()
      .default(''),
    tab: z.enum(SEARCH_TABS).default('notes'),
    universities: z
      .union([z.string(), z.array(z.string())])
      .transform((v) => {
        if (Array.isArray(v)) return v;
        if (!v) return [];
        return v.includes(',')
          ? v
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [v];
      })
      .default([]),
    course: z.string().max(100).trim().optional(),
    price: z.enum(PRICE_FILTERS).default('any'),
    priceMin: z.coerce.number().int().min(0).optional(),
    priceMax: z.coerce.number().int().min(0).optional(),
    rating: z.coerce.number().min(0).max(5).optional(),
    semester: z.coerce.number().int().min(1).max(8).optional(),
    cursor: z.string().max(100).optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export type SearchQuery = z.infer<typeof searchQuerySchema>;

/**
 * Suggestion query schema.
 * Used by GET /api/search/suggestions.
 */
export const suggestionQuerySchema = z
  .object({
    q: z
      .string()
      .min(1, 'Query is required.')
      .max(100, 'Query must be at most 100 characters.')
      .trim(),
    limit: z.coerce.number().int().min(1).max(10).default(8),
  })
  .strict();

export type SuggestionQuery = z.infer<typeof suggestionQuerySchema>;

/**
 * Resource ID param schema.
 * Validates cuid format for resource IDs.
 */
export const resourceIdSchema = z
  .string()
  .min(1, 'Resource ID is required.')
  .max(30)
  .regex(/^[a-z0-9]+$/, 'Invalid resource ID format.');

/**
 * Parse URL search params into a plain object for zod validation.
 * Handles repeated keys (e.g., ?universities=a&universities=b).
 */
export function searchParamsToObject(params: URLSearchParams): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const key of params.keys()) {
    const values = params.getAll(key);
    obj[key] = values.length > 1 ? values : values[0];
  }
  return obj;
}
