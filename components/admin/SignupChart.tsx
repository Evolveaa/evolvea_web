import { formatDayShort } from "@/lib/admin/format";

/** 1 → "zápis", 2–4 → "zápisy", else "zápisov". */
function zapisov(n: number): string {
  return n === 1 ? "zápis" : n >= 2 && n <= 4 ? "zápisy" : "zápisov";
}

/** A round step (1, 2, 5 × 10ⁿ) so the grid has about 3 lines above zero. */
function niceStep(max: number): number {
  const raw = Math.max(1, max) / 3;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
}

/**
 * 30-day chart of waiting-list sign-ups: one series in the accent colour, thin bars with rounded tops on the baseline,
 * a recessive grid (0 · step · …), four date labels ending with "Dnes". Plain SVG, no dependencies; every bar has a
 * tooltip ("3. 12. · 9 zápisov") and the figure a text alternative.
 */
export function SignupChart({ data }: { data: { day: string; n: number }[] }) {
  const W = 720;
  const H = 230;
  const left = 30;
  const base = 196;
  const top = 12;
  const n = data.length || 1;
  const total = data.reduce((a, d) => a + d.n, 0);
  const max = Math.max(0, ...data.map((d) => d.n));
  const step = niceStep(max);
  const ceil = Math.max(step * 3, Math.ceil(max / step) * step);
  const ticks: number[] = [];
  for (let v = 0; v <= ceil; v += step) ticks.push(v);
  const y = (v: number) => base - (v / ceil) * (base - top);
  const slot = (W - left) / n;
  const bw = Math.max(3, slot * 0.56);
  const labelAt = new Set([0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1]);
  return (
    <figure className="ap-adm-chart">
      <div className="ap-adm-chart__scroll">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Zápisy do čakacej listiny za posledných 30 dní, spolu ${total}`}>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={left} x2={W} y1={y(v)} y2={y(v)} className={v === 0 ? "ap-adm-chart__axis" : "ap-adm-chart__grid"} />
              <text x={left - 8} y={y(v) + 4} textAnchor="end" className="ap-adm-chart__lbl">
                {v}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const h = d.n > 0 ? Math.max(3, y(0) - y(d.n)) : 0;
            const x = left + i * slot + (slot - bw) / 2;
            const r = Math.min(4, bw / 2, h);
            return (
              <g key={d.day} className="ap-adm-chart__col">
                <title>{`${formatDayShort(d.day)} · ${d.n} ${zapisov(d.n)}`}</title>
                <rect x={left + i * slot} y={top} width={slot} height={base - top} fill="transparent" />
                {h > 0 && (
                  <path
                    className="ap-adm-chart__bar"
                    d={`M${x} ${base}V${base - h + r}a${r} ${r} 0 0 1 ${r} ${-r}h${bw - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}V${base}z`}
                  />
                )}
              </g>
            );
          })}
          {data.map((d, i) =>
            labelAt.has(i) ? (
              <text key={d.day} x={left + i * slot + slot / 2} y={H - 10} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="ap-adm-chart__lbl">
                {i === n - 1 ? "Dnes" : formatDayShort(d.day)}
              </text>
            ) : null,
          )}
        </svg>
      </div>
      <figcaption className="ap-adm-cap">
        Spolu za 30 dní: {total}
        {max > 0 ? ` · najviac za deň: ${max}` : ""}
      </figcaption>
    </figure>
  );
}
