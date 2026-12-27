/** What PostgREST returns at most for one request, unless a project changes it. */
export const PAGE_SIZE = 1000;

type Page<Row, Problem> = PromiseLike<{ data: Row[] | null; error: Problem | null }>;

/**
 * Every row of a query, a page at a time. One request stops at a thousand rows without saying so,
 * and a copy of someone's data that silently leaves some out is not the copy they asked for.
 *
 * The query needs an order that no two rows share, or a row can fall between two pages.
 */
export async function readAll<Row, Problem>(
  page: (from: number, to: number) => Page<Row, Problem>
): Promise<{ data: Row[]; error: Problem | null }> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) return { data: [], error };
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE_SIZE) return { data: rows, error: null };
  }
}
