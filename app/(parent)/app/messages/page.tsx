import "@/styles/ds/screens/messages.css";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Avatar, EmptyState } from "@/components/ds";
import MessageThread from "@/components/app/MessageThread";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { getThread } from "@/lib/data/messages";
import { getActiveChild } from "@/lib/data/parent";
import { getSessionProfile } from "@/lib/data/user";
import { therapistNamesFor } from "@/lib/parent/data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evParent");
  return { title: `${t("messages.title")} · Evolvea` };
}

/**
 * Správy (REDESIGN §1.6, DESIGN-WEB §3.3, mockups d, o): title, the therapist
 * header (fixed while the thread scrolls) and the shared thread with its
 * composer above the tab bar. Column 640 on tablet and desktop.
 */
export default async function MessagesPage() {
  const session = await getSessionProfile();
  const { child } = await getActiveChild();
  if (!child || !session) return <RedeemScreen />;

  const [tp, messages, therapists] = await Promise.all([
    getTranslations("evParent.messages"),
    getThread(child.id),
    therapistNamesFor([child]),
  ]);
  const therapistName = child.therapist_id ? therapists.get(child.therapist_id) : undefined;
  const hasUnread = messages.some((m) => m.read_at === null && m.sender_id !== session.profile.id);

  return (
    <div className="msgs">
      <h1 className="t-large pa-title">{tp("title")}</h1>
      {therapistName ? (
        <>
          <div className="msgs-who">
            <Avatar name={therapistName} size={40} />
            <div className="msgs-who__text">
              <p className="t-row">{therapistName}</p>
              <p className="t-foot t-soft">{tp("therapistFoot")}</p>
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
          />
        </>
      ) : (
        <EmptyState icon="chat" title={tp("title")} body={tp("noTherapist")} className="msgs-empty" />
      )}
    </div>
  );
}
