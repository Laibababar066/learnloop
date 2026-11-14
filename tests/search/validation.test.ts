import { describe, it, expect } from 'vitest';
import {
  searchQuerySchema,
  suggestionQuerySchema,
  searchParamsToObject,
  MAX_QUERY_LENGTH,
} from '@learnloop/core/search';

/**
 * SR-09: Input validation with zod at every boundary.
 * Reject unknown fields, enforce length limits, sanitize inputs.
 */
describe('SR-09: Search Input Validation Schemas', () => {
  it('should accept valid search parameters', () => {
    const input = {
      q: 'Data Structures and Algorithms',
      tab: 'notes',
      universities: ['nust', 'fast'],
      priceMin: '0',
      priceMax: '50000',
      semester: '3',
      limit: '15',
    };

    const parsed = searchQuerySchema.safeParse(input);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.q).toBe('Data Structures and Algorithms');
      expect(parsed.data.tab).toBe('notes');
      expect(parsed.data.universities).toEqual(['nust', 'fast']);
      expect(parsed.data.priceMin).toBe(0);
      expect(parsed.data.priceMax).toBe(50000);
      expect(parsed.data.semester).toBe(3);
      expect(parsed.data.limit).toBe(15);
    }
  });

  it('should reject search queries exceeding MAX_QUERY_LENGTH (200 chars)', () => {
    const oversizedQuery = 'A'.repeat(MAX_QUERY_LENGTH + 1);
    const parsed = searchQuerySchema.safeParse({ q: oversizedQuery });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const issues = parsed.error.issues;
      expect(issues.some((i) => i.path.includes('q'))).toBe(true);
    }
  });

  it('should reject invalid tab values', () => {
    const parsed = searchQuerySchema.safeParse({ tab: 'invalid_tab' });
    expect(parsed.success).toBe(false);
  });

  it('should clamp limit between 1 and 50', () => {
    // Over max
    const overMax = searchQuerySchema.safeParse({ limit: '100' });
    expect(overMax.success).toBe(false);

    // Negative limit
    const negative = searchQuerySchema.safeParse({ limit: '-5' });
    expect(negative.success).toBe(false);

    // Zero limit
    const zero = searchQuerySchema.safeParse({ limit: '0' });
    expect(zero.success).toBe(false);
  });

  it('should reject negative price values', () => {
    const negativeMin = searchQuerySchema.safeParse({ priceMin: '-100' });
    expect(negativeMin.success).toBe(false);

    const negativeMax = searchQuerySchema.safeParse({ priceMax: '-1' });
    expect(negativeMax.success).toBe(false);
  });

  it('should reject out-of-range semesters (must be 1-8)', () => {
    const sem0 = searchQuerySchema.safeParse({ semester: '0' });
    expect(sem0.success).toBe(false);

    const sem9 = searchQuerySchema.safeParse({ semester: '9' });
    expect(sem9.success).toBe(false);

    const sem3 = searchQuerySchema.safeParse({ semester: '3' });
    expect(sem3.success).toBe(true);
  });

  it('should safely accept SQL injection strings as literal text and not crash', () => {
    const sqliPayloads = [
      "' OR '1'='1",
      '\'; DROP TABLE "Resource";--',
      'UNION SELECT * FROM "User"',
      "admin'--",
      '1; SELECT pg_sleep(5);',
    ];

    for (const payload of sqliPayloads) {
      const parsed = searchQuerySchema.safeParse({ q: payload });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.q).toBe(payload);
      }
    }
  });

  it('should correctly parse URLSearchParams into validated search query objects', () => {
    const params = new URLSearchParams({
      q: 'DSA NUST',
      tab: 'notes',
      universities: 'nust,fast',
      priceMax: '20000',
    });

    const rawObj = searchParamsToObject(params);
    const validated = searchQuerySchema.parse(rawObj);
    expect(validated.q).toBe('DSA NUST');
    expect(validated.tab).toBe('notes');
    expect(validated.universities).toEqual(['nust', 'fast']);
    expect(validated.priceMax).toBe(20000);
  });

  it('should validate suggestion query schema with min 1 and max 100 characters', () => {
    const valid = suggestionQuerySchema.safeParse({ q: 'dsa' });
    expect(valid.success).toBe(true);

    const empty = suggestionQuerySchema.safeParse({ q: '' });
    expect(empty.success).toBe(false);

    const tooLong = suggestionQuerySchema.safeParse({ q: 'x'.repeat(101) });
    expect(tooLong.success).toBe(false);
  });
});
