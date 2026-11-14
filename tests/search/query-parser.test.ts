import { describe, it, expect } from 'vitest';
import { parseSearchQuery } from '@learnloop/core/search';

describe('Search Query Parser & Tokenization', () => {
  it('should detect Pakistani university aliases in search queries and map to canonical shortNames', () => {
    const result1 = parseSearchQuery('DSA NUST');
    expect(result1.universityTokens).toContain('NUST');
    expect(result1.courseTokens).toContain('Data Structures and Algorithms');

    const result2 = parseSearchQuery('OS FAST');
    expect(result2.universityTokens).toContain('FAST-NUCES');
    expect(result2.courseTokens).toContain('Operating Systems');

    const result3 = parseSearchQuery('calculus giki');
    expect(result3.universityTokens).toContain('GIKI');
    expect(result3.courseTokens).toContain('Calculus & Analytical Geometry');
  });

  it('should detect course alias tokens case-insensitively and map to canonical names', () => {
    const parsed = parseSearchQuery('dsa notes');
    expect(parsed.courseTokens).toContain('Data Structures and Algorithms');
    expect(parsed.freeTextTokens).toContain('notes');

    const parsed2 = parseSearchQuery('oPeRaTiNg sYsTeMs');
    expect(parsed2.courseTokens).toContain('Operating Systems');
  });

  it('should extract free-text keywords while separating structured aliases', () => {
    const parsed = parseSearchQuery('FAST midterm preparation notes for database');
    expect(parsed.universityTokens).toContain('FAST-NUCES');
    expect(parsed.courseTokens).toContain('Database Systems');
    expect(parsed.freeTextTokens).toContain('midterm');
    expect(parsed.freeTextTokens).toContain('preparation');
    expect(parsed.freeTextTokens).toContain('notes');
  });

  it('should handle special characters, SQL injection attempts and punctuation gracefully', () => {
    const parsed = parseSearchQuery("DSA'; DROP TABLE-- NUST");
    expect(parsed.universityTokens).toContain('NUST');
    expect(parsed.courseTokens).toContain('Data Structures and Algorithms');
    expect(parsed.raw).toBe("DSA'; DROP TABLE-- NUST");
  });

  it('should handle empty or whitespace-only queries without throwing', () => {
    const empty = parseSearchQuery('   ');
    expect(empty.universityTokens).toEqual([]);
    expect(empty.courseTokens).toEqual([]);
    expect(empty.freeTextTokens).toEqual([]);
  });
});
