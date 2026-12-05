import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@/components/ds";
import { ParentNav } from "@/components/parent/ParentNav";
import {
  AREAS_V2,
  AreaChip,
  AreaSpot,
  AreaCount,
  AreaMark,
  AreaTag,
  AuthorChips,
  BrandMark,
  BrandPanel,
  Card,
  ChildAvatar,
  ConversationMap,
  Cover,
  DOMAIN_KEYS,
  DisplayTitle,
  ExerciseCard,
  FactTiles,
  GhostMap,
  InitialsAvatar,
  METHOD_ART_NAMES,
  MethodPictogram,
  Numeral,
  PositionLine,
  PrintFrame,
  PrintStack,
  PrivacyTiles,
  ReadText,
  SectionHead,
  STATE_ART_NAMES,
  SectionLabel,
  StateArt,
  Sphere,
  TierTiles,
  V2Icon,
  V2Screen,
  V2TierGlyph,
  WeekStrip,
  type NodeState,
} from "@/components/v2";
import { ICON_FILES, V2_ICON_NAMES } from "@/lib/v2/art";
import { CompactSegmentedDemo, SheetDemo, TierSegmentedDemo } from "./demos";
import "./gallery.css";

export const metadata: Metadata = { title: "Design v2 gallery (QA)", robots: { index: false } };

const ill = (n: string) => `/illustrations/cv/${n}.svg`;
const PICS: Record<number, string[]> = {
  6: ["ex06-1", "ex06-2", "ex06-3"].map(ill),
  9: ["ex09-1"].map(ill),
  13: ["ex13-5", "ex13-6"].map(ill),
  15: ["ex15-1", "ex15-2", "ex15-3", "ex15-4", "ex15-5", "ex15-6"].map(ill),
  18: ["ex18-1.sk"].map(ill),
  19: ["ex19-1.sk"].map(ill),
};
const STATES: Record<number, NodeState> = { 1: "done", 2: "done", 3: "done", 4: "done", 6: "done", 9: "done", 11: "done", 13: "done", 15: "half" };

/** Every primitive once; rendered inside a 390 px and a 1200 px V2Screen, light and dark. */
function Primitives({ wide }: { wide: boolean }) {
  return (
    <div className="g-stack">
      <SectionLabel>Type roles</SectionLabel>
      <DisplayTitle size="xxl" as="p">XXL</DisplayTitle>
      <DisplayTitle size="xl" as="p">Display XL title</DisplayTitle>
      <DisplayTitle size="l" as="p">Display L title</DisplayTitle>
      <DisplayTitle size="m" as="p">Display M title</DisplayTitle>
      <DisplayTitle size="s" as="p">Display S title</DisplayTitle>
      <ReadText>Read: what the parent says aloud. Is the chair always smaller than the table?</ReadText>
      <p className="v2-title">Title 17 / 600</p>
      <p className="v2-body">Body 16 / 1.55. A lede is one sentence.</p>
      <p className="v2-small">Small 14</p>
      <p className="v2-cap">Caption 13</p>
      <div className="g-row"><Numeral>20</Numeral><Numeral unit="min">10</Numeral></div>

      <SectionLabel>Buttons (one primary per screen)</SectionLabel>
      <div className="g-row">
        <Button block={false}>Primary</Button>
        <Button variant="secondary" block={false}>Outline</Button>
        <Button block={false} disabled aria-disabled="true">Disabled</Button>
      </div>

      <SectionLabel>Area marks, tags, chips (5 areas + 7 domains)</SectionLabel>
      <div className="g-row">{AREAS_V2.map((a) => <AreaMark key={a.key} area={a.key} />)}</div>
      <div className="g-row">{DOMAIN_KEYS.map((d) => <AreaMark key={d} area={d} size="s" />)}</div>
      <div className="g-row">{AREAS_V2.map((a) => <AreaTag key={a.key} area={a.key} />)}</div>
      <div className="g-row">{DOMAIN_KEYS.map((d) => <AreaTag key={d} area={d} />)}</div>
      <div className="g-row"><AreaChip on label="All · 20" />{AREAS_V2.map((a) => <AreaChip key={a.key} area={a.key} />)}</div>
      <div className="g-row">{AREAS_V2.map((a) => <AreaCount key={a.key} area={a.key}>{a.ids.length}</AreaCount>)}</div>

      <SectionLabel>Tier glyphs</SectionLabel>
      <div className="g-row"><V2TierGlyph tier="strong" size={22} /><V2TierGlyph tier="partial" size={22} /><V2TierGlyph tier="needs" size={22} /></div>

      <SectionLabel>Cards</SectionLabel>
      <div className="g-grid2">
        <Card pad><p className="v2-card-title">Default card</p><p className="v2-cap">sh-1</p></Card>
        <Card pad tone="flat"><p className="v2-card-title">Flat</p><p className="v2-cap">ring</p></Card>
        <Card pad tone="raised"><p className="v2-card-title">Raised</p><p className="v2-cap">sh-2</p></Card>
        <Card pad tone="outline"><p className="v2-card-title">Outline</p><p className="v2-cap">rule</p></Card>
      </div>

      <SectionLabel>Covers: generated marks (all 20) and own pictures</SectionLabel>
      <div className="g-covers">
        {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
          <Cover key={n} n={n} pictures={PICS[n]} />
        ))}
      </div>
      <SectionLabel>Every cover file (cover/cv-01…20.svg) through Cover, generated mode</SectionLabel>
      <div className="g-covers">
        {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
          <Cover key={n} n={n} mode="gen" />
        ))}
      </div>
      <div className="g-grid2">
        <Cover n={3} />
        <Cover n={3} square />
        <Cover n={15} mode="stack" pictures={PICS[15]} />
        <Cover n={15} pictures={PICS[15]} />
      </div>

      <SectionLabel>Spots (spot/*.svg), states (state/*.svg), method pictograms (method/*.svg)</SectionLabel>
      <div className="g-art">{AREAS_V2.map((a) => <AreaSpot key={a.key} area={a.key} />)}</div>
      <div className="g-art">{STATE_ART_NAMES.map((n) => <StateArt key={n} name={n} />)}</div>
      <div className="g-row">{METHOD_ART_NAMES.map((n) => <MethodPictogram key={n} name={n} />)}</div>
      <div className="g-row g-icons">{Object.entries(ICON_FILES).map(([file, icon]) => <V2Icon key={file} name={icon} size="l" />)}</div>

      <SectionLabel>Print stack, frame, exercise card</SectionLabel>
      <PrintFrame area="logic" pictures={PICS[15]} pill="6 pictures" />
      <div className="g-grid2">
        <ExerciseCard href="#" n={15} pictures={PICS[15]} title="What does not belong here?" meta="Sorting · 8–12 min" />
        <ExerciseCard href="#" n={17} title="The broken mug and a very long title that clamps after two lines" meta="Story · 10–15 min" />
      </div>
      <PrintStack pictures={PICS[6]} />

      <SectionLabel>Fact tiles, source chips</SectionLabel>
      <FactTiles area="logic" facts={[{ icon: "child", value: "6–8", unit: "years" }, { icon: "clock", value: "8–12", unit: "minutes" }, { icon: "qbubble", value: "8", unit: "questions" }]} />
      <AuthorChips items={[{ author: "Whitehurst", year: "1988" }, { author: "Wood a kol.", year: "1976" }, { author: "EEF", year: "2021", note: "metacognition" }]} />

      <SectionLabel>Tier tiles</SectionLabel>
      <Card pad><TierTiles counts={{ strong: 21, partial: 14, needs: 9 }} /></Card>

      <SectionLabel>Segmented (tier control and compact)</SectionLabel>
      <TierSegmentedDemo />
      <div><CompactSegmentedDemo /></div>
      <PositionLine total={8} current={3} area="logic" />

      <SectionLabel>Week strip</SectionLabel>
      <Card pad>
        <WeekStrip
          label="This week"
          days={[
            { label: "Mo", text: "Monday: 1", areas: ["stories"] },
            { label: "Tu", text: "Tuesday: 0", areas: [] },
            { label: "We", text: "Wednesday: 2", areas: ["logic", "feelings"] },
            { label: "Th", text: "Thursday: 1", areas: ["sounds"] },
            { label: "Fr", text: "Friday: 1", areas: ["sounds"], state: "today" },
            { label: "Sa", text: "Saturday", areas: [], state: "future" },
            { label: "Su", text: "Sunday", areas: [], state: "future" },
          ]}
        />
      </Card>

      <SectionLabel>Conversation map (20 stops)</SectionLabel>
      <Card pad><ConversationMap states={STATES} /></Card>
      <Card pad tone="outline"><GhostMap /></Card>

      <SectionLabel>Sphere: plain, lit dots, seed, synapses</SectionLabel>
      <div className="g-grid2">
        <Sphere size={wide ? 220 : 150} />
        <Sphere size={wide ? 220 : 150} lit={["stories", "logic", "feelings", "sounds", "stories", "logic", "sounds", "stories"]} dim={0.85} rotY={0.5} N={300} />
        <Sphere size={wide ? 220 : 150} faint seed rotY={1.2} N={360} />
        <Sphere size={wide ? 220 : 150} arcs={2} rotY={2.2} N={360} rngSeed={5} />
      </div>

      <SectionLabel>Privacy tiles, avatars, icons</SectionLabel>
      <PrivacyTiles />
      <div className="g-row">{[0, 1, 2, 3, 4, 5].map((v) => <ChildAvatar key={v} variant={v} size="m" />)}<ChildAvatar size="xl" /><InitialsAvatar name="Mgr. Jana Kováčová" size="m" /></div>
      <div className="g-row g-icons">{V2_ICON_NAMES.map((n) => <V2Icon key={n} name={n} />)}</div>

      <SectionLabel>Sheet</SectionLabel>
      <SheetDemo />

      <SectionLabel>Brand panel</SectionLabel>
      <div className="g-panel">
        <BrandPanel
          brand={<BrandMark name="Evolvea" onBlue />}
          questions={["Why do you think so?", "How do you know?"]}
          say={{ kicker: "Say", text: "“Good idea! That is another way to sort. Would the car belong here?”" }}
          example={{ src: ill("ex15-1"), title: "What does not belong here?", meta: "Logic · 8–12 min", area: "logic" }}
        />
      </div>
      <SectionHead label="Section head" title="Conversations" aside={<span className="v2-link">All</span>} />
    </div>
  );
}

function Frame({ theme, width, label, shell }: { theme: "light" | "dark"; width: number; label: string; shell?: boolean }) {
  const inner = shell ? (
    <ParentNav unread={1} child={{ id: "demo-child", name: "Mišo", meta: "7 years" }}>
      <DisplayTitle size="l" as="h1">Shell content</DisplayTitle>
      <p className="v2-body">The Profil tab carries an unread dot; the rail card sits above the child chip.</p>
    </ParentNav>
  ) : (
    <V2Screen><div className="g-pad"><Primitives wide={width >= 900} /></div></V2Screen>
  );
  return (
    <figure className="g-frame" data-theme-frame={theme}>
      <figcaption>{label}</figcaption>
      <div data-theme={theme}>
        <div className={`ev g-ev g-ev--${theme}`} style={{ width }}>
          {inner}
        </div>
      </div>
    </figure>
  );
}

/** QA only (404 in production). /app/__v2?f=prim|shell. */
export default async function GalleryPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { f } = await searchParams;
  return (
    <div className="g-page">
      <h1 className="g-h">Design v2 gallery</h1>
      {(!f || f === "prim") && (
        <div className="g-frames">
          <Frame theme="light" width={390} label="primitives · 390 · light" />
          <Frame theme="dark" width={390} label="primitives · 390 · dark" />
          <Frame theme="light" width={1200} label="primitives · 1200 · light" />
          <Frame theme="dark" width={1200} label="primitives · 1200 · dark" />
        </div>
      )}
      {(!f || f === "shell") && (
        <div className="g-frames">
          <Frame theme="light" width={390} label="shell · 390 · light" shell />
          <Frame theme="dark" width={1280} label="shell · 1280 · dark" shell />
        </div>
      )}
    </div>
  );
}
