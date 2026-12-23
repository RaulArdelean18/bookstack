import type { ReactNode } from "react";

/** Names and values joined by dots, like in a table of contents. Rows without a value are left out. */
export function DottedList({ rows }: { rows: [name: ReactNode, value: ReactNode][] }) {
  return (
    <dl>
      {rows.map(
        ([name, value], i) =>
          value !== null && (
            <div key={i} className="flex items-baseline gap-1.5 py-1">
              <dt className="max-w-[60%] flex-none break-words text-muted">{name}</dt>
              <span
                aria-hidden="true"
                className="min-w-2 flex-1 border-b-[1.5px] border-dotted border-muted/60"
              />
              <dd className="min-w-0 text-right break-words">{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

/** The total of a cart or an order. */
export function Total({ children }: { children: ReactNode }) {
  return (
    <p className="flex justify-between gap-4 border-t border-line pt-3 text-xl font-bold">
      <span>Total</span>
      <span className="tabular-nums">{children}</span>
    </p>
  );
}
