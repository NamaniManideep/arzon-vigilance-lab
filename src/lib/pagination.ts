/**
 * Deterministic cursor-based pagination helper with deduplication and empty-page termination.
 */
export async function paginateWithCursor<T extends { id: string }, C>(
  fetchPage: (cursor: C | null, pageSize: number) => Promise<{ items: T[]; nextCursor: C | null }>,
  pageSize = 500,
  maxPages = 20
): Promise<T[]> {
  const results: T[] = [];
  const seenIds = new Set<string>();
  let cursor: C | null = null;

  for (let page = 0; page < maxPages; page += 1) {
    const { items, nextCursor } = await fetchPage(cursor, pageSize);
    if (items.length === 0) break;

    for (const item of items) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        results.push(item);
      }
    }

    if (items.length < pageSize || nextCursor === null) break;
    cursor = nextCursor;
  }

  return results;
}
