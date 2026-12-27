import { assertEquals } from 'https://deno.land/std@0.168.0/testing/asserts.ts';
import { PAGE_SIZE, readAll } from './paging.ts';

const rows = (count: number) => Array.from({ length: count }, (_, id) => ({ id }));

Deno.test('readAll returns every row, in order, however many pages it takes', async () => {
  for (const count of [0, 1, PAGE_SIZE - 1, PAGE_SIZE, PAGE_SIZE * 2 + 5]) {
    const all = rows(count);
    const result = await readAll((from, to) =>
      Promise.resolve({ data: all.slice(from, to + 1), error: null })
    );
    assertEquals(result, { data: all, error: null });
  }
});

Deno.test('readAll gives nothing when a later page fails, never a part of it', async () => {
  const result = await readAll((from) =>
    Promise.resolve(
      from === 0 ? { data: rows(PAGE_SIZE), error: null } : { data: null, error: 'lost' }
    )
  );
  assertEquals(result, { data: [], error: 'lost' });
});
