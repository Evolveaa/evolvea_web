import { Fragment } from "react";

/**
 * Row meta from separate values (DS §6.6): the line wraps between values,
 * never inside one, and never starts with the separator. Server-compatible.
 */
export function MetaParts({ parts, sep = " · " }: { parts: (string | null | undefined | false)[]; sep?: string }) {
  const list = parts.filter((p): p is string => !!p);
  return (
    <>
      {list.map((p, i) => (
        <Fragment key={i}>
          <span className="row__meta-item">
            {p}
            {i < list.length - 1 && <span aria-hidden="true">{sep.trimEnd()}</span>}
            {i < list.length - 1 && <span className="visually-hidden">,</span>}
          </span>
          {i < list.length - 1 && " "}
        </Fragment>
      ))}
    </>
  );
}
