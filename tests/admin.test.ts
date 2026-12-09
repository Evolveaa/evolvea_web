import { test } from "node:test";
import assert from "node:assert/strict";
import {
  barHeights,
  buildCsv,
  csvCell,
  formatDate,
  formatDateRel,
  formatDateTime,
  formatDayShort,
  formatSource,
  isTestEmail,
  listHref,
  pageCount,
  parsePage,
  parseQuery,
  rangeLabel,
  waitlistCsvRow,
  type WaitlistRow,
} from "../lib/admin/format";

test("formatDateTime uses Bratislava time (winter and summer)", () => {
  assert.equal(formatDateTime("2026-12-07T13:05:00Z"), "7. 12. 2026 14:05");
  assert.equal(formatDateTime("2026-07-01T22:30:00Z"), "2. 7. 2026 00:30");
  assert.equal(formatDate("2026-12-07T13:05:00Z"), "7. 12. 2026");
  assert.equal(formatDateTime(null), "—");
  assert.equal(formatDateTime("nonsense"), "—");
});

test("formatDateRel: today, yesterday, this year, older", () => {
  const now = new Date("2026-12-09T10:00:00Z");
  assert.equal(formatDateRel("2026-12-09T08:42:00Z", now), "Dnes 09:42");
  assert.equal(formatDateRel("2026-12-08T20:13:00Z", now), "Včera 21:13");
  assert.equal(formatDateRel("2026-12-07T19:37:00Z", now), "7. 12. 20:37");
  assert.equal(formatDateRel("2025-12-07T19:37:00Z", now), "7. 12. 2025 20:37");
  assert.equal(formatDateRel(null, now), "—");
});

test("formatDayShort", () => {
  assert.equal(formatDayShort("2026-12-07"), "7. 12.");
  assert.equal(formatDayShort("x"), "x");
});

test("isTestEmail flags +test mailboxes and our own domain", () => {
  assert.equal(isTestEmail("stuodstrelovaci+test@gmail.com"), true);
  assert.equal(isTestEmail("Admin@Evolvea.sk"), true);
  assert.equal(isTestEmail("stuodstrelovaci+rodic1@gmail.com"), true);
  assert.equal(isTestEmail("jana@gmail.com"), false);
  assert.equal(isTestEmail("jana@evolvea.sk.example.com"), false);
  assert.equal(isTestEmail(null), false);
});

test("formatSource: utm first, then referrer host, else a dash", () => {
  assert.equal(formatSource({ utm_source: "instagram", utm_medium: "social", utm_campaign: "jar" }), "instagram · social · jar");
  assert.equal(formatSource({ utm_source: "fb", referrer: "https://x.sk/a" }), "fb");
  assert.equal(formatSource({ referrer: "https://www.google.com/" }), "google.com");
  assert.equal(formatSource({ referrer: "https://evolvea.sk/pre-logopedov", placement: "hero" }), "evolvea.sk/pre-logopedov");
  assert.equal(formatSource({ placement: "hero" }), "—");
  assert.equal(formatSource(null), "—");
});

test("csvCell quotes separators, quotes and line breaks, and defuses formulas", () => {
  assert.equal(csvCell("plain"), "plain");
  assert.equal(csvCell("a;b"), '"a;b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell("line1\nline2"), '"line1\nline2"');
  assert.equal(csvCell("a,b"), "a,b");
  assert.equal(csvCell("=SUM(A1)"), "'=SUM(A1)");
  assert.equal(csvCell("+421900"), "'+421900");
  assert.equal(csvCell(null), "");
  assert.equal(csvCell(0), "0");
});

test("buildCsv: BOM, semicolons, CRLF", () => {
  const out = buildCsv(["A", "B"], [["x;y", 2], ["z", ""]]);
  assert.equal(out, '﻿A;B\r\n"x;y";2\r\nz;\r\n');
});

test("waitlistCsvRow", () => {
  const r: WaitlistRow = {
    email: "jana+test@gmail.com",
    created_at: "2026-12-07T13:05:00Z",
    locale: "sk",
    code: "ABC123",
    referred_by: "XYZ",
    referrer_email: "peter@x.sk",
    referrals: 2,
    source: { utm_source: "ig" },
    child_age: null,
    interests: null,
    total: 1,
  };
  assert.deepEqual(waitlistCsvRow(r), ["jana+test@gmail.com", "2026-12-07 14:05", "sk", "ig", "peter@x.sk", 2, "ABC123", "áno"]);
});

test("paging helpers", () => {
  assert.equal(parsePage(undefined), 1);
  assert.equal(parsePage("0"), 1);
  assert.equal(parsePage("abc"), 1);
  assert.equal(parsePage("3"), 3);
  assert.equal(parsePage(["2", "5"]), 2);
  assert.equal(parseQuery("  jana "), "jana");
  assert.equal(parseQuery(undefined), "");
  assert.equal(parseQuery("x".repeat(500)).length, 100);
  assert.equal(pageCount(0), 1);
  assert.equal(pageCount(100), 1);
  assert.equal(pageCount(101), 2);
  assert.equal(rangeLabel(2, 345), "101–200 z 345");
  assert.equal(rangeLabel(4, 345), "301–345 z 345");
  assert.equal(rangeLabel(1, 0), "0");
  assert.equal(listHref("/admin/x", {}), "/admin/x");
  assert.equal(listHref("/admin/x", { q: "a b", strana: 1 }), "/admin/x?q=a+b");
  assert.equal(listHref("/admin/x", { q: "a", strana: 3 }), "/admin/x?q=a&strana=3");
});

test("barHeights scales to the tallest bar", () => {
  assert.deepEqual(barHeights([0, 2, 4]), [0, 0.5, 1]);
  assert.deepEqual(barHeights([0, 0]), [0, 0]);
  assert.deepEqual(barHeights([]), []);
});
