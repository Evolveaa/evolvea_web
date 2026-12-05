import { getTranslations } from "next-intl/server";

/** Small diagrams of the research cards (design/home-b2c). Text comes from messages. */
const SANS = { fontFamily: 'var(--hm-sans), "Instrument Sans", sans-serif' };

export async function Cycle() {
  const t = await getTranslations("evHome.res");
  return (
    <svg className="hm-cycle" viewBox="0 0 520 300" width="100%" role="img" aria-label={t("cycleLabel")}>
      <ellipse cx="260" cy="150" rx="170" ry="100" fill="none" stroke="#E6E3DA" strokeWidth="2" />
      <ellipse className="hm-run" cx="260" cy="150" rx="170" ry="100" fill="none" stroke="#345EAC" strokeWidth="2" opacity=".6" />
      <circle cx="260" cy="50" r="9" fill="#23407A" />
      <text x="260" y="26" textAnchor="middle">{t("cyc1")}</text>
      <circle cx="430" cy="150" r="9" fill="#4b8a70" />
      <text x="444" y="146">{t("cyc2a")}</text>
      <text className="hm-sm" x="444" y="166">{t("cyc2b")}</text>
      <circle cx="260" cy="250" r="9" fill="#E9A93A" />
      <text x="260" y="284" textAnchor="middle">{t("cyc3")}</text>
      <circle cx="90" cy="150" r="9" fill="#7b78b6" />
      <text x="76" y="146" textAnchor="end">{t("cyc4a")}</text>
      <text x="76" y="166" textAnchor="end">{t("cyc4b")}</text>
      <circle r="6" fill="#F4C25A" className="hm-mover">
        <animateMotion dur="7s" repeatCount="indefinite" path="M260,50 A170,100 0 1,1 259.9,50" />
      </circle>
      <text x="260" y="146" textAnchor="middle" className="hm-sm">{t("cycMid1")}</text>
      <text x="260" y="166" textAnchor="middle" className="hm-sm">{t("cycMid2")}</text>
    </svg>
  );
}

export async function StoryArc() {
  const t = await getTranslations("evHome.res");
  return (
    <svg width="210" height="70" viewBox="0 0 210 70" aria-hidden="true">
      <path d="M18 40H192" stroke="#E6E3DA" strokeWidth="2" />
      <g style={SANS} fontSize="10.5" fill="#57544B" textAnchor="middle">
        <circle cx="18" cy="40" r="7" fill="#23407A" />
        <text x="18" y="64">{t("p2d1")}</text>
        <circle cx="76" cy="40" r="7" fill="#345EAC" />
        <text x="76" y="64">{t("p2d2")}</text>
        <circle cx="134" cy="40" r="7" fill="#7b9bd0" />
        <text x="134" y="64">{t("p2d3")}</text>
        <circle cx="192" cy="40" r="7" fill="#E9A93A" />
        <text x="192" y="64">{t("p2d4")}</text>
      </g>
      <path d="M18 26 Q76 2 134 20 T192 26" fill="none" stroke="#E9A93A" strokeWidth="1.5" strokeDasharray="3 4" />
    </svg>
  );
}

export async function Scaffold() {
  const t = await getTranslations("evHome.res");
  return (
    <svg width="200" height="100" viewBox="0 0 200 100" aria-hidden="true">
      <circle cx="100" cy="50" r="46" fill="#F4E6C8" opacity=".6" />
      <circle cx="100" cy="50" r="46" fill="none" stroke="#D8D4C9" strokeDasharray="3 4" />
      <circle cx="100" cy="50" r="30" fill="#F4C25A" opacity=".55" />
      <circle cx="100" cy="50" r="15" fill="#23407A" />
      <g style={SANS} fontSize="10" fill="#57544B">
        <text x="148" y="20">{t("p3d1")}</text>
        <text x="148" y="32">{t("p3d1b")}</text>
        <text x="6" y="92">{t("p3d2")}</text>
      </g>
      <path d="M147 28 L126 40" stroke="#8A5A0B" strokeWidth="1.2" />
      <path d="M30 88 L92 56" stroke="#23407A" strokeWidth="1.2" />
    </svg>
  );
}

export function Scale() {
  return (
    <svg width="200" height="60" viewBox="0 0 200 60" aria-hidden="true">
      <rect x="10" y="26" width="180" height="8" rx="4" fill="#eae7df" />
      <rect x="10" y="26" width="118" height="8" rx="4" fill="#345EAC" />
      <circle cx="128" cy="30" r="13" fill="#F4C25A" />
      <text x="128" y="35" textAnchor="middle" style={SANS} fontSize="13" fontWeight="600" fill="#191813">7</text>
      <g style={SANS} fontSize="10" fill="#6E6B60">
        <text x="10" y="54">1</text>
        <text x="182" y="54">10</text>
      </g>
    </svg>
  );
}

export function Elkonin() {
  return (
    <svg width="170" height="64" viewBox="0 0 170 64" aria-hidden="true">
      <g fill="#fff" stroke="#D8D4C9" strokeWidth="1.5">
        <rect x="10" y="8" width="46" height="46" rx="8" />
        <rect x="62" y="8" width="46" height="46" rx="8" />
        <rect x="114" y="8" width="46" height="46" rx="8" />
      </g>
      <circle cx="33" cy="31" r="11" fill="#23407A" />
      <circle cx="85" cy="31" r="11" fill="#E9A93A" />
      <circle cx="137" cy="31" r="11" fill="#23407A" />
      <g style={SANS} fontSize="12" fontWeight="600" fill="#fff" textAnchor="middle">
        <text x="33" y="35">p</text>
        <text x="85" y="35" fill="#191813">e</text>
        <text x="137" y="35">s</text>
      </g>
    </svg>
  );
}
