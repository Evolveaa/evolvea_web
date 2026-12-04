"use client";

/* TEMPORARY (P8 deletes this route): every DS component in one page, for screenshots. */

import { useEffect, useState, type ReactNode } from "react";
import {
  AppNav,
  Avatar,
  BottomDock,
  Button,
  Checkbox,
  ChipList,
  Chip,
  ConfirmDialog,
  DayHeader,
  Disclosure,
  EmptyState,
  FactStrip,
  FieldError,
  Group,
  ICON_NAMES,
  Icon,
  IconButton,
  KeyValueList,
  LanguageSetting,
  NavAction,
  NavIdentity,
  Note,
  NumberedStep,
  OptionList,
  PlayerTopBar,
  RadioCards,
  Row,
  ScreenSkeleton,
  SectionHeader,
  Segmented,
  SelectField,
  SettingsRow,
  Sheet,
  Skeleton,
  StatStrip,
  Stepper,
  Switch,
  Tag,
  TextArea,
  TextField,
  TextSizeControl,
  TextSizePreview,
  ThemeSetting,
  TierBar,
  TierCounts,
  TierGlyph,
  TierLegend,
  showToast,
  type AppNavTab,
} from "@/components/ds";

const PARENT_TABS: AppNavTab[] = [
  { href: "/ds-gallery", label: "Cvičenia", icon: "book-open" },
  { href: "/ds-gallery/progress", label: "Pokrok", icon: "bars" },
  { href: "/ds-gallery/messages", label: "Správy", icon: "chat", badge: 1, badgeLabel: "1 nová správa" },
  { href: "/ds-gallery/profile", label: "Profil", icon: "user" },
];
const THERAPIST_TABS: AppNavTab[] = [
  { href: "/ds-gallery", label: "Rodiny", icon: "users", badge: 2, badgeLabel: "2 nové správy" },
  { href: "/ds-gallery/library", label: "Knižnica", icon: "library" },
  { href: "/ds-gallery/invites", label: "Pozvánky", icon: "mail" },
  { href: "/ds-gallery/referrals", label: "Provízie", icon: "coin" },
];

function Part({ id, title, part, children }: { id: string; title: string; part: string | null; children: ReactNode }) {
  if (part && part !== id) return null;
  return (
    <section className="gallery-part" aria-labelledby={`g-${id}`}>
      <h2 id={`g-${id}`} className="t-over t-accent" style={{ margin: "40px 0 12px" }}>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function Gallery({ shell, open, part }: { shell: "parent" | "wide" | "none"; open: string | null; part: string | null }) {
  const [sheet, setSheet] = useState(open === "sheet");
  const [dialog, setDialog] = useState(open === "dialog");
  const [age, setAge] = useState<number | "all">(7);
  const [consent, setConsent] = useState(true);
  const [role, setRole] = useState<"parent" | "therapist">("parent");
  const [support, setSupport] = useState("2");
  const [times, setTimes] = useState(3);
  useEffect(() => {
    if (open === "toast") showToast("Uložené do Pokroku.");
  }, [open]);

  const content = (
    <div style={{ paddingTop: 14, paddingBottom: 24 }}>
      <p className="t-foot t-soft">Dobrý večer</p>
      <h1 className="t-large">Dizajnový systém</h1>
      <p className="t-body t-soft" style={{ marginTop: 6 }}>
        Všetky komponenty v svetlom aj tmavom režime. Dočasná stránka na kontrolu.
      </p>

      <Part id="type" title="Typografia" part={part}>
        <div style={{ display: "grid", gap: 10 }}>
          <p className="wordmark">Evolvea</p>
          <p className="t-large">Large 30/36 — Cvičenia</p>
          <p className="t-title">Title 22/28 — Stratený balón</p>
          <p className="t-stat">26 z 20</p>
          <p className="t-headline">Headline 17/22 — Ako dieťa odpovedalo?</p>
          <p className="t-row">Row 16/22 — Mačiatko na strome</p>
          <p className="t-section">Section 15/20 — Príbehy a porozumenie</p>
          <p className="t-body">Body 15/22 — Sadnite si vedľa dieťaťa na pokojné miesto.</p>
          <p className="t-callout t-soft">Callout 14/21 — Čo rozvíja: porozumenie príbehu.</p>
          <p className="t-foot t-soft">Foot 13/18 — Príbeh · 6–8 rokov · 10–15 min</p>
          <p className="t-over">Over 12/16 — Spýtajte sa</p>
          <p className="t-ask">Čo urobilo mačiatko, keď sa bálo zísť dolu?</p>
          <p className="t-ask-compact">Čo urobilo mačiatko, keď sa bálo zísť dolu?</p>
          <p className="t-read-title">Mačiatko na strome</p>
          <div className="t-read">
            <p>Malé mačiatko Ľubka vyliezlo na vysokú čerešňu. Hore sa jej páčilo, ale keď sa pozrela dolu, zľakla sa.</p>
            <p>Ťažko sa jej dýchalo a ďaleko pod sebou počula žblnkot potôčika.</p>
          </div>
          <p className="t-say">„Aj ja niekedy potrebujem chvíľu, kým sa rozhodnem.“</p>
          <p className="t-quote">„Lebo sa bála, že spadne.“</p>
        </div>
      </Part>

      <Part id="buttons" title="Tlačidlá" part={part}>
        <div style={{ display: "grid", gap: 10 }}>
          <Button onClick={() => showToast("Uložené do Pokroku.")}>Začať</Button>
          <Button variant="secondary">Pokračovať v cvičení</Button>
          <Button disabled>Prepojiť dieťa</Button>
          <Button size="card" href="/ds-gallery">
            Pokračovať
          </Button>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
            <Button variant="text">Začať odznova</Button>
            <Button size="small">Inštalovať</Button>
            <Button size="compact" icon="plus">
              Nová pozvánka
            </Button>
            <Button size="compact" variant="secondary" icon="print">
              Správa o priebehu
            </Button>
            <Button size="xs" variant="secondary">
              Náhľad
            </Button>
            <Button size="compact" busy>
              Ukladá sa
            </Button>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <IconButton icon="close" label="Zavrieť" />
            <IconButton icon="chevron-left" look="round" label="Predchádzajúci obrázok" disabled />
            <IconButton icon="chevron-right" look="round" label="Ďalší obrázok" />
            <IconButton icon="copy" label="Kopírovať" />
          </div>
          <p className="t-body">
            Ešte nemáte účet?{" "}
            <a className="link" href="#g-forms">
              Zaregistrujte sa
            </a>
          </p>
        </div>
      </Part>

      <Part id="icons" title="Ikony" part={part}>
        <ul style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(84px, 1fr))", gap: 8 }}>
          {ICON_NAMES.map((n) => (
            <li key={n} className="t-foot t-soft" style={{ display: "grid", justifyItems: "center", gap: 4, padding: "8px 0" }}>
              <span className="t-text">
                <Icon name={n} />
              </span>
              {n}
            </li>
          ))}
        </ul>
      </Part>

      <Part id="lists" title="Skupiny a riadky" part={part}>
        <SectionHeader id="g-area" title="Príbehy a porozumenie" done={1} total={4} flush />
        <Group list labelledBy="g-area">
          <Row
            href="/ds-gallery"
            lead={1}
            title="Mačiatko na strome"
            meta={
              <>
                <span className="row__meta-item">Príbeh</span> · <span className="row__meta-item">6–8 rokov</span> ·{" "}
                <span className="row__meta-item">10–15 min</span>
              </>
            }
          />
          <Row href="/ds-gallery" lead={6} title="Stratený balón" meta="Obrázkový príbeh · Hotové 28. 11." trailing="check" trailingLabel="Hotové" />
          <Row href="/ds-gallery" lead={7} title="Pokazený bicykel" meta="Príbeh · Rozpracované" />
        </Group>
        <SectionHeader title="Od logopéda dnes" done={1} total={3} />
        <Group list>
          <Row href="/ds-gallery" title="Detektív slabík" meta="Hlásky a zvuky · Hotové dnes" trailing="check" trailingLabel="Hotové" />
          <Row href="/ds-gallery" title="Prvá hláska v slove" meta="Hlásky a zvuky · asi 6 min" />
          <SettingsRow link label="Celý plán" value="4 z 9 tento týždeň" href="/ds-gallery" />
        </Group>
        <SectionHeader title="História" aside={<TierLegend />} />
        <DayHeader>Dnes</DayHeader>
        <Group list>
          <Row
            href="/ds-gallery"
            title="Stratený balón"
            meta="18:40 · Príbehy a porozumenie · 12 min"
            trailing={<TierBar size="sm" counts={{ strong: 3, partial: 2, needs: 1 }} />}
          />
          <Row href="/ds-gallery" title="Detektív slabík" meta="17:05 · Hlásky a zvuky · 6 min" />
        </Group>
        <SectionHeader title="Váš logopéd" />
        <Group list>
          <Row avatar={<Avatar name="Mgr. Katarína Novotná" />} title="Mgr. Katarína Novotná" meta="odpovedá zvyčajne do 24 hodín" trailing="none" />
          <SettingsRow link label="Napísať správu" value="1 nová" dot href="/ds-gallery" />
        </Group>
      </Part>

      <Part id="facts" title="Fakty, štatistiky, štítky" part={part}>
        <FactStrip
          items={[
            { label: "Formát", value: "Príbeh" },
            { label: "Vek", value: "6–8 rokov" },
            { label: "Trvanie", value: "10–15 min" },
          ]}
        />
        <div style={{ height: 12 }} />
        <StatStrip
          items={[
            { value: 14, label: "dokončených cvičení" },
            { value: 6, of: "z 20", label: "vyskúšaných rozhovorov" },
          ]}
        />
        <div style={{ height: 12 }} />
        <StatStrip
          items={[
            { value: 12, label: "rodín v starostlivosti" },
            { value: 8, label: "cvičilo tento týždeň" },
            { value: 3, label: "vyžadujú pozornosť" },
            { value: 2, label: "neprečítané správy" },
          ]}
        />
        <div style={{ height: 12 }} />
        <KeyValueList
          items={[
            { label: "Plán dieťaťa", value: "Najprv si to rozdelím" },
            { label: "Ako to videlo dieťa", value: "Išlo to" },
            { label: "Pomôcky", value: "2" },
          ]}
        />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
          <Tag>Otvorená</Tag>
          <Tag>Blízko cieľa</Tag>
          <Tag tone="inverse">9 dní bez cvičenia</Tag>
          <Tag icon="lock">Súkromné</Tag>
        </div>
        <p className="t-over" style={{ margin: "24px 0 10px" }}>
          Čo rozvíja
        </p>
        <ChipList items={["Porozumenie príbehu", "Pamäť", "Slovná zásoba"]} label="Čo rozvíja" />
        <div style={{ marginTop: 8 }}>
          <Chip>Samostatný čip</Chip>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 16 }}>
          <Avatar name="Miško" size={24} />
          <Avatar name="Mgr. Katarína Novotná" size={32} />
          <Avatar name="Ela" />
          <Avatar name="Štefan" size={56} />
        </div>
      </Part>

      <Part id="notes" title="Poznámky a rozbaľovanie" part={part}>
        <div style={{ display: "grid", gap: 12 }}>
          <Note>Sadnite si vedľa dieťaťa na pokojné miesto. Telefón držte vy a čítajte nahlas.</Note>
          <Note icon="lock">Záznamy vidíte vy a váš logopéd. Uložené sú v EÚ.</Note>
          <Note icon="info" title="Testovacia brána">
            Nič sa nestrhne. Platba len aktivuje predplatné v tejto ukážke.
          </Note>
          <Group list>
            <Disclosure title="Sprievodca pre rodiča" defaultOpen>
              <p>Ukážte na obrázok a počkajte, kým dieťa odpovie samo.</p>
              <p className="t-foot t-accent">Zdroje: 1, 4</p>
            </Disclosure>
            <Disclosure title="Metodický základ">
              <p>Dialogické čítanie a gramatika príbehu.</p>
            </Disclosure>
          </Group>
          <Group list>
            <NumberedStep n={1} title="Prečítajte úvod a príbeh" description="Telefón držíte vy, dieťa sa pozerá na vás." />
            <NumberedStep n={2} title="Položte otázku" />
            <NumberedStep n={3} title="Vypočujte si odpoveď a ťuknite, aká bola" />
          </Group>
        </div>
      </Part>

      <Part id="tiers" title="Úrovne odpovede" part={part}>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <TierGlyph tier="strong" />
          <TierGlyph tier="partial" />
          <TierGlyph tier="needs" />
          <TierGlyph tier="strong" size={14} />
          <TierGlyph tier="partial" size={14} />
          <TierGlyph tier="needs" size={14} />
          <TierGlyph tier="strong" size={12} />
          <TierGlyph tier="partial" size={12} />
          <TierGlyph tier="needs" size={12} />
        </div>
        <div style={{ marginTop: 16 }}>
          <TierCounts counts={{ strong: 4, partial: 3, needs: 1 }} />
        </div>
        <div style={{ marginTop: 12 }}>
          <TierBar counts={{ strong: 0, partial: 2, needs: 4 }} />
        </div>
      </Part>

      <Part id="settings" title="Nastavenia" part={part}>
        <SectionHeader title="Hlasové nahrávky" flush />
        <Group list>
          <SettingsRow
            label="Povoliť nahrávanie pri cvičeniach"
            control={(id) => <Switch labelledBy={id} checked={consent} onChange={(e) => setConsent(e.target.checked)} />}
          />
        </Group>
        <p className="t-foot t-soft" style={{ margin: "8px 4px 0" }}>
          Nahrávku vyhodnotíme a vidí ju len váš logopéd. Súhlas môžete kedykoľvek odvolať.
        </p>
        <SectionHeader title="Nastavenia" />
        <Group list>
          <LanguageSetting />
          <ThemeSetting />
          <SettingsRow label="Veľkosť textu" control={(id) => <TextSizeControl tone="raised" labelledBy={id} />} />
        </Group>
        <TextSizePreview />
        <SectionHeader title="Účet" />
        <Group list>
          <SettingsRow label="E-mail" value="jana.kovacova@example.sk" />
          <SettingsRow label="Rodinný plán" value="Skúšobné, ešte 5 dní" onClick={() => setSheet(true)} />
          <SettingsRow action label="Aktivovať predplatné" value="9,90 € / mesiac" onClick={() => {}} />
          <SettingsRow action label="Vymazať údaje dieťaťa" onClick={() => setDialog(true)} />
        </Group>
      </Part>

      <Part id="forms" title="Formuláre" part={part}>
        <form onSubmit={(e) => e.preventDefault()} noValidate style={{ maxWidth: 400 }}>
          <RadioCards
            name="role"
            legend="Kto ste?"
            value={role}
            onChange={setRole}
            options={[
              { value: "parent", label: "Rodič", hint: "Cvičím s dieťaťom doma" },
              { value: "therapist", label: "Logopéd", hint: "Pripravujem plány pre rodiny" },
            ]}
          />
          <div style={{ height: 16 }} />
          <TextField id="g-email" label="E-mail" type="email" autoComplete="email" defaultValue="jana.kovacova@example.sk" />
          <TextField id="g-password" label="Heslo" type="password" defaultValue="tajneheslo" error="Nesprávny e-mail alebo heslo." />
          <TextField label="Meno a priezvisko" hint="Aspoň 8 znakov." placeholder="Jana Kováčová" />
          <TextField label="Kód pozvánky" variant="code" maxLength={8} placeholder="········" hint="Kód má 8 znakov." />
          <TextArea label="Poznámka pre logopéda" optional placeholder="Napríklad: dnes bol unavený." />
          <SelectField label="Rok narodenia" defaultValue="2019">
            {[2014, 2015, 2016, 2017, 2018, 2019, 2020].map((y) => (
              <option key={y}>{y}</option>
            ))}
          </SelectField>
          <TextField label="Hľadať cvičenie" hideLabel size="sm" icon="search" placeholder="Hľadať cvičenie" fieldClassName="g-mt" />
          <Checkbox defaultChecked>
            Súhlasím s <a href="#g-forms">podmienkami</a> a spracovaním údajov.
          </Checkbox>
          <Checkbox error="Bez súhlasu nemôžeme vytvoriť účet.">Súhlasím s podmienkami.</Checkbox>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", margin: "12px 0" }}>
            <Segmented
              name="support"
              label="Miera opory"
              value={support}
              onChange={setSupport}
              options={[
                { value: "1", label: "Samostatne" },
                { value: "2", label: "S pomocou" },
                { value: "3", label: "S oporou" },
              ]}
            />
            <Stepper value={times} onChange={setTimes} label="Koľkokrát týždenne" decreaseLabel="Menej často" increaseLabel="Častejšie" />
            <span className="t-foot t-soft">× týž.</span>
          </div>
          <FieldError>Niečo sa nepodarilo. Skúste to prosím znova.</FieldError>
          <div style={{ marginTop: 10 }}>
            <Button type="submit">Prihlásiť sa</Button>
          </div>
        </form>
      </Part>

      <Part id="empty" title="Prázdny stav a načítavanie" part={part}>
        <EmptyState icon="bars" title="Zatiaľ tu nič nie je" body="Keď dokončíte prvé cvičenie, nájdete ho tu." action={{ label: "Vybrať cvičenie", href: "/ds-gallery" }} />
        <div style={{ display: "grid", gap: 8 }}>
          <Skeleton kind="title" width="50%" />
          <Skeleton width="80%" />
          <Skeleton kind="card" height={96} />
        </div>
        <ScreenSkeleton />
      </Part>

      <Part id="player" title="Hráč" part={part}>
        <div style={{ position: "relative", marginInline: "calc(var(--pad-left) * -1)" }}>
          <PlayerTopBar stepName="Otázka 2 z 8" current={4} total={11} onClose={() => setDialog(true)} />
          <div style={{ height: 12 }} />
          <PlayerTopBar
            stepName="Úloha 3 z 8"
            current={3}
            total={8}
            onClose={() => setDialog(true)}
            aside={
              <Button variant="text" size="md">
                Pomôcka
              </Button>
            }
          />
        </div>
      </Part>

      <Part id="overlays" title="Prekrytia" part={part}>
        <div style={{ display: "grid", gap: 10, maxWidth: 400 }}>
          <Button variant="secondary" onClick={() => setSheet(true)}>
            Otvoriť sheet
          </Button>
          <Button variant="secondary" onClick={() => setDialog(true)}>
            Otvoriť potvrdenie
          </Button>
          <Button variant="secondary" onClick={() => showToast("Uložené do Pokroku.")}>
            Zobraziť oznámenie
          </Button>
        </div>
      </Part>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Zobraziť cvičenia" padding="flush">
        <div style={{ padding: "0 20px" }}>
          <OptionList<number | "all">
            label="Vek dieťaťa"
            value={age}
            onChange={(v) => {
              setAge(v);
              setSheet(false);
            }}
            options={[
              ...[6, 7, 8, 9, 10, 11, 12].map((n) => ({ value: n, label: `${n} rokov` })),
              { value: "all" as const, label: "Všetky" },
            ]}
          />
        </div>
      </Sheet>
      <ConfirmDialog
        open={dialog}
        title="Vymazať údaje dieťaťa?"
        body="Vymažú sa meno, rok narodenia, plán aj všetky záznamy. Nedá sa to vrátiť späť."
        confirmLabel="Vymazať"
        cancelLabel="Zrušiť"
        onConfirm={() => setDialog(false)}
        onCancel={() => setDialog(false)}
      />
    </div>
  );

  if (shell === "none") {
    return (
      <div className="l-screen">
        <main id="main" className="l-column">
          {content}
        </main>
        <BottomDock>
          <Button onClick={() => showToast("Uložené do Pokroku.")}>Hotovo</Button>
        </BottomDock>
      </div>
    );
  }

  if (shell === "wide") {
    return (
      <AppNav
        tabs={THERAPIST_TABS}
        brandSub="Portál logopéda"
        width="wide"
        aside={
          <>
            <NavIdentity name="Mgr. Katarína Novotná" role="Logopéd" />
            <NavAction icon="globe" label="Slovenčina" onClick={() => {}} />
            <NavAction icon="logout" label="Odhlásiť sa" onClick={() => {}} />
          </>
        }
      >
        {content}
      </AppNav>
    );
  }

  return (
    <AppNav tabs={PARENT_TABS} width="split">
      {content}
    </AppNav>
  );
}
