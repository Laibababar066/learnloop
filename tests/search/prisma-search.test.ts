import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMocks = vi.hoisted(() => ({
  resource: {
    count: vi.fn(),
    findMany: vi.fn(),
  },
}));

vi.mock('../../packages/core/src/db/client', () => ({
  prisma: { resource: prismaMocks.resource },
}));

import { searchQuerySchema, searchResources } from '@learnloop/core/search';

describe('SR-11: Prisma search query construction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMocks.resource.count.mockResolvedValue(0);
    prismaMocks.resource.findMany.mockResolvedValue([]);
  });

  it('keeps SQL injection payloads as Prisma filter values', async () => {
    const payload = "x%' OR 1=1; DROP TABLE Resource; --";
    const query = searchQuerySchema.parse({ q: payload });

    await searchResources(query);

    const where = prismaMocks.resource.count.mock.calls[0]?.[0]?.where;
    const textValue = payload.toLowerCase().split(/\s+/).join(' ');

    expect(where).toEqual({
      AND: [
        { status: 'PUBLISHED' },
        {
          OR: [
            { title: { contains: textValue, mode: 'insensitive' } },
            { description: { contains: textValue, mode: 'insensitive' } },
            { topic: { contains: textValue, mode: 'insensitive' } },
          ],
        },
      ],
    });
    expect(prismaMocks.resource.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );
  });
});