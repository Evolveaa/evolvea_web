import "@/styles/ds/screens/messages.css";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import MessageThread from "@/components/app/MessageThread";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { InitialsAvatar } from "@/components/v2/Avatars";
import { V2Icon } from "@/components/v2/V2Icon";
import { getThread, type MessageRow } from "@/lib/data/messages";
import { getActiveChild } from "@/lib/data/parent";
import { getSessionProfile } from "@/lib/data/user";
import { therapistNamesFor } from "@/lib/parent/data";
import { THERAPIST_ENABLED } from "@/lib/therapist";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evParent");
  return { title: `${t("messages.title")} · Evolvea` };
}

const isDev = process.env.NODE_ENV !== "production";

/** non-production preview thread (`?preview=1`, or `?preview=empty` for the empty state): shown instead of the real one; the thread runs `dry`, so nothing is read from or written to the database */
function previewThread(childId: string, me: string): MessageRow[] {
  const at = (d: number, h: number, m: number) => new Date(Date.UTC(2026, 10, d, h, m)).toISOString();
  const row = (id: number, p: Partial<MessageRow>): MessageRow => ({
    id: `preview-${id}`, child_id: childId, sender_id: "preview-therapist", kind: "text", body: "", meta: null, read_at: at(20, 12, 0), created_at: at(12, 10, 0), ...p,
  });
  return [
    row(1, { kind: "system", created_at: at(12, 9, 0), meta: { event: "welcome" } }),
    row(2, { body: "Vitajte! Pozrela som si, ako ste začali. Pre Miška som pripravila prvý plán.", created_at: at(12, 9, 30) }),
    row(3, { kind: "system", created_at: at(12, 9, 31), meta: { event: "plan_assigned", plan_title: "Hláska R · prvé týždne" } }),
    row(4, { sender_id: me, body: "Ďakujem! Cvičíme každý večer, ide to dobre.", created_at: at(13, 18, 5) }),
    row(5, { sender_id: me, body: "Len pri slove „rajčina“ sa zasekne.", created_at: at(13, 18, 6) }),
    row(6, { body: "Super, že ste skúsili hlásku R. Zajtra pridám ešte jedno cvičenie.", created_at: at(14, 8, 15) }),
  ];
}

/**
 * Messages with the linked therapist (Design v2: there is no Správy tab; this is a sub-screen of Profil, reached from
 * the therapist card). The therapist header (fixed while the thread scrolls) and the shared thread with its composer
 * above the tab bar. Without a linked therapist there is nothing to show: back to Profil.
 */
export default async function MessagesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // B2C: no therapist thread in the parent area (lib/therapist.ts)
  if (!THERAPIST_ENABLED) redirect("/app/profile");
  const session = await getSessionProfile();
  const { child } = await getActiveChild();
  if (!child || !session) return <RedeemScreen />;

  const mode = isDev ? (await searchParams).preview : undefined;
  const preview = mode === "1" || mode === "empty";
  const [tp, tb, real, therapists] = await Promise.all([
    getTranslations("evParent.messages"),
    getTranslations("evParent.back"),
    preview ? Promise.resolve([]) : getThread(child.id),
    therapistNamesFor([child]),
  ]);
  const therapistName = preview ? "Mgr. Jana Kováčová" : child.therapist_id ? therapists.get(child.therapist_id) : undefined;
  if (!therapistName) redirect("/app/profile");
  const messages = mode === "empty" ? [] : preview ? previewThread(child.id, session.profile.id) : real;
  const hasUnread = !preview && messages.some((m) => m.read_at === null && m.sender_id !== session.profile.id);

  return (
    <div className="msgs">
      <Link href="/app/profile" className="v2-link msgs-back">
        <V2Icon name="arrowL" />
        {tb("profile")}
      </Link>
      <div className="msgs-who">
        <InitialsAvatar name={therapistName} size="m" />
        <div className="msgs-who__text">
          <h1 className="v2-title">{therapistName}</h1>
          <p className="v2-cap">{tp("therapistFoot")}</p>
        </div>
      </div>
      <MessageThread
        childId={child.id}
        myId={session.profile.id}
        messages={messages}
        hasUnread={hasUnread}
        layout="page"
        now={new Date().toISOString()}
        otherName={therapistName}
        planHref="/app/plan"
        dry={preview}
      />
    </div>
  );
}
