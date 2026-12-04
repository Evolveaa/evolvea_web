/**
 * DESIGN-WEB §2.18: 72 × 22 polyline, 1.5px --soft, no fill, no dots.
 * `role="img"` with a text label ("z 62 % na 74 %"). Server-compatible.
 */
export default function Sparkline({ values, label }: { values: number[]; label: string }) {
  if (values.length < 3) return <span className="tp-spark tp-spark--none" aria-hidden="true" />;
  const W = 72;
  const H = 22;
  const pad = 2;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const step = (W - pad * 2) / (values.length - 1);
  const pts = values
    .map((v, i) => `${(pad + i * step).toFixed(1)},${(H - pad - ((v - min) / span) * (H - pad * 2)).toFixed(1)}`)
    .join(" ");
  return (
    <svg className="tp-spark" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
