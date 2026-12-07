import { getAdmin, loadAllWaitlist } from "@/lib/admin/data";
import { buildCsv, parseQuery, WAITLIST_CSV_HEADER, waitlistCsvRow } from "@/lib/admin/format";

export const dynamic = "force-dynamic";

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

/**
 * GET /admin/cakacia-listina/export?q=…            → waitlist.csv (UTF-8 BOM, ";" separator, every matching row)
 * GET /admin/cakacia-listina/export?q=…&format=emails → plain text, one e-mail per line (for the copy button)
 * Admin only; everyone else gets a bare 404.
 */
export async function GET(request: Request) {
  if (!(await getAdmin())) return notFound();
  const url = new URL(request.url);
  const q = parseQuery(url.searchParams.get("q") ?? "");
  const rows = await loadAllWaitlist(q);
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

  if (url.searchParams.get("format") === "emails") {
    return new Response(rows.map((r) => r.email).join("\n"), { headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } });
  }

  const stamp = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Bratislava" }).format(new Date());
  return new Response(buildCsv(WAITLIST_CSV_HEADER, rows.map(waitlistCsvRow)), {
    headers: {
      ...headers,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cakacia-listina-${stamp}.csv"`,
    },
  });
}
