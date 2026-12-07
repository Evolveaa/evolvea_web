import { barHeights, formatDayShort } from "@/lib/admin/format";

/** 30-day bar chart of waiting-list sign-ups: plain SVG, no dependencies, with a text alternative. */
export function SignupChart({ data }: { data: { day: string; n: number }[] }) {
  const W = 720;
  const H = 180;
  const base = 150;
  const top = 18;
  const n = data.length || 1;
  const slot = W / n;
  const bw = Math.max(4, slot - 6);
  const hs = barHeights(data.map((d) => d.n));
  const total = data.reduce((a, d) => a + d.n, 0);
  const max = Math.max(0, ...data.map((d) => d.n));
  return (
    <figure className="adm-chart">
      <div className="adm-chart__scroll"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Zápisy do čakacej listiny za posledných 30 dní, spolu ${total}`}>
        <line x1="0" x2={W} y1={base} y2={base} className="adm-chart__axis" />
        {data.map((d, i) => {
          const h = hs[i] * (base - top);
          const x = i * slot + (slot - bw) / 2;
          return (
            <g key={d.day}>
              <title>{`${formatDayShort(d.day)}: ${d.n}`}</title>
              <rect x={x} y={base - Math.max(h, d.n > 0 ? 2 : 0)} width={bw} height={Math.max(h, d.n > 0 ? 2 : 0)} rx="2" className={d.n > 0 ? "adm-chart__bar" : "adm-chart__bar is-zero"} />
              {d.n > 0 && n <= 31 ? (
                <text x={x + bw / 2} y={base - h - 5} textAnchor="middle" className="adm-chart__val">{d.n}</text>
              ) : null}
            </g>
          );
        })}
        {data.map((d, i) =>
          i % 5 === 0 || i === data.length - 1 ? (
            <text key={d.day} x={i * slot + slot / 2} y={H - 8} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} className="adm-chart__lbl">
              {formatDayShort(d.day)}
            </text>
          ) : null,
        )}
      </svg></div>
      <figcaption className="adm-cap">Spolu za 30 dní: {total}{max > 0 ? ` · najviac za deň: ${max}` : ""}</figcaption>
    </figure>
  );
}
