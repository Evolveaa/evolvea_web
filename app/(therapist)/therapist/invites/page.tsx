import { getFormatter, getTranslations } from "next-intl/server";
import { Group, Row, SectionHeader, Tag, EmptyState } from "@/components/ds";
import ConfirmSubmit from "@/components/app/ConfirmSubmit";
import InviteForm, { CopyButton } from "@/components/therapist/InviteForm";
import PageHeader from "@/components/therapist/PageHeader";
import { billingOn } from "@/lib/billing-server";
import { getInvites } from "@/lib/data/therapist";
import { deleteInviteAction } from "@/lib/therapist/actions";

export default async function InvitesPage() {
  const billing = await billingOn();
  const [t, tt, format, invites] = await Promise.all([
    getTranslations("therapist.invites"),
    getTranslations("evTherapist.invites"),
    getFormatter(),
    getInvites(),
  ]);

  return (
    <>
      <PageHeader title={t("pageTitle")} lede={billing ? t("pageLead") : t("pageLeadNeutral")} />

      <div className="tp-split">
        <InviteForm />

        <section aria-labelledby="inv-list">
          <SectionHeader id="inv-list" flush title={t("listTitle")} />
          {invites.length === 0 ? (
            <EmptyState icon="mail" title={t("noInvites")} />
          ) : (
            <Group list>
              {invites.map((inv) => (
                <Row
                  key={inv.id}
                  title={<span className="tp-code-sm">{inv.code}</span>}
                  meta={
                    <>
                      <span className="row__meta-item">
                        {inv.child_first_name}
                        {inv.child_birth_year ? ` (${inv.child_birth_year})` : ""}
                        <span aria-hidden="true">{" ·"}</span>
                        <span className="visually-hidden">,</span>
                      </span>{" "}
                      <span className="row__meta-item">
                        {format.dateTime(new Date(inv.created_at), { day: "numeric", month: "numeric" })}
                        {inv.note && <span aria-hidden="true">{" ·"}</span>}
                        {inv.note && <span className="visually-hidden">,</span>}
                      </span>
                      {inv.note && (
                        <>
                          {" "}
                          <span className="row__meta-item tp-meta-wrap">{inv.note}</span>
                        </>
                      )}
                    </>
                  }
                  trailing={
                    inv.redeemed_at ? (
                      <Tag icon="tick">{t("redeemed")}</Tag>
                    ) : (
                      <span className="tp-actions">
                        <CopyButton text={inv.code} label={t("copy")} copied={tt("copied")} />
                        <form action={deleteInviteAction}>
                          <input type="hidden" name="invite_id" value={inv.id} />
                          <ConfirmSubmit label={t("delete")} confirmLabel={t("deleteConfirm")} />
                        </form>
                      </span>
                    )
                  }
                />
              ))}
            </Group>
          )}
        </section>
      </div>
    </>
  );
}
