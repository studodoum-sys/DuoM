import { type GetColumnData, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

type Row<T extends Record<string, PgColumn>> = { [K in keyof T]: GetColumnData<T[K]> };

// A row as one JSON column. Postgres sends the name and type of every column with each answer: for an item page's 40 columns
// that was more than 40% of what the page read, and the free database may send 5 GB a month.
export function packed<T extends Record<string, PgColumn>>(columns: T) {
  const list = Object.entries<PgColumn>(columns);
  return sql`json_build_array(${sql.join(list.map(([, c]) => sql`${c}`), sql`, `)})`.mapWith(
    (values: unknown[]) => Object.fromEntries(list.map(([key, c], i) => [key, values[i] === null ? null : c.mapFromDriverValue(values[i])])) as Row<T>,
  );
}
