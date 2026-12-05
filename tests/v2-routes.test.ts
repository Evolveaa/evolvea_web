import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { METHOD_SOURCE_COUNT } from "../lib/v2/routes";

test("METHOD_SOURCE_COUNT equals the references of the method page content", () => {
  for (const locale of ["sk", "en", "de"]) {
    const about = JSON.parse(readFileSync(join(process.cwd(), `content/exercises/conversation/about.${locale}.json`), "utf8")) as { references: unknown[] };
    assert.equal(about.references.length, METHOD_SOURCE_COUNT, locale);
  }
});
