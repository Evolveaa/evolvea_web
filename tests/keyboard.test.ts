import { test } from "node:test";
import assert from "node:assert/strict";
import { coveredHeight, opensKeyboard } from "../lib/ui/keyboard";

test("only text inputs open the keyboard", () => {
  const input = (type: string) => ({ tagName: "INPUT", type }) as unknown as Element;
  for (const t of ["text", "email", "password", "search"]) assert.equal(opensKeyboard(input(t)), true, t);
  for (const t of ["checkbox", "radio", "submit", "hidden"]) assert.equal(opensKeyboard(input(t)), false, t);
  assert.equal(opensKeyboard({ tagName: "TEXTAREA" }), true);
  assert.equal(opensKeyboard({ tagName: "BUTTON" }), false);
  assert.equal(opensKeyboard(null), false);
});

test("covered height: the keyboard counts, browser bars do not", () => {
  assert.equal(coveredHeight(844, 508, 0), 336);
  assert.equal(coveredHeight(844, 508, 40), 296, "a scrolled visual viewport");
  assert.equal(coveredHeight(844, 790, 0), 0, "a collapsing address bar");
  assert.equal(coveredHeight(508, 508, 0), 0, "the web view itself was resized");
});
