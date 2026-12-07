import { test } from "node:test";
import assert from "node:assert/strict";
import { quote, splitDialogue } from "../components/conversation/text";
import { draftQuestionNumber, savedQuote } from "../lib/conversation/session";
import type { ConversationQuestion } from "../lib/conversation/types";

test("quote wraps spoken words in the content language's marks", () => {
  assert.equal(quote("sk", "Ahoj"), "„Ahoj“");
  assert.equal(quote("en", "Hello"), "“Hello”");
  assert.equal(quote("sk", "„Už quoted“"), "„Už quoted“");
});

test("quote: speech inside the line takes the inner marks", () => {
  assert.equal(quote("sk", "Povedal: „Pomoc“ a utiekol"), "„Povedal: ‚Pomoc‘ a utiekol“");
  assert.equal(quote("en", "He said “help” and ran"), "“He said ‘help’ and ran”");
});

test("splitDialogue: a quote after narration starts its own paragraph", () => {
  assert.equal(splitDialogue("Mačiatko plakalo. „Pomoc!“ zavolalo."), "Mačiatko plakalo.\n\n„Pomoc!“ zavolalo.");
});

test("splitDialogue: one speaker's quote, attribution and next quote stay together; narration after the closed quote splits", () => {
  const src = "Mačiatko plakalo. „Neboj sa,“ povedala láskavo. „Porozmýšľajme spolu.“ Rozprávali sa a rozprávali.";
  assert.equal(
    splitDialogue(src),
    "Mačiatko plakalo.\n\n„Neboj sa,“ povedala láskavo. „Porozmýšľajme spolu.“\n\nRozprávali sa a rozprávali.",
  );
});

test("splitDialogue: another speaker's quote right after a closed quote splits; no split after a comma or colon", () => {
  assert.equal(splitDialogue("„Ahoj.“ „Ahoj!“"), "„Ahoj.“\n\n„Ahoj!“");
  assert.equal(splitDialogue("Povedala: „Ahoj.“"), "Povedala: „Ahoj.“");
  assert.equal(splitDialogue("Povedala, „ahoj“ a odišla."), "Povedala, „ahoj“ a odišla.");
});

test("splitDialogue: plain narration and the author's own blank lines are untouched", () => {
  assert.equal(splitDialogue("Prvá veta. Druhá veta."), "Prvá veta. Druhá veta.");
  assert.equal(splitDialogue("Prvý odsek.\n\nDruhý odsek."), "Prvý odsek.\n\nDruhý odsek.");
});

test("splitDialogue works with English quotation marks", () => {
  assert.equal(splitDialogue("The kitten cried. “Help!” it called."), "The kitten cried.\n\n“Help!” it called.");
});

const q = {
  text: "Q",
  answers: [
    { tier: "strong", quote: "S0", next: "n" },
    { tier: "strong", quote: "S1", next: "n" },
    { tier: "needs", quote: "N0", next: "n" },
  ],
} as unknown as ConversationQuestion;

test("savedQuote: saved quote first, then the picked example, null for a skip or an older record without a pick", () => {
  assert.equal(savedQuote(q, { tier: "strong", quote: "saved" }), "saved");
  assert.equal(savedQuote(q, { tier: "strong", ex: 1 }), "S1");
  assert.equal(savedQuote(q, { tier: "needs", ex: 0 }), "N0");
  assert.equal(savedQuote(q, { tier: "strong" }), null);
  assert.equal(savedQuote(q, { tier: null, quote: "x" }), null);
  assert.equal(savedQuote(undefined, { tier: "strong", ex: 0 }), null);
});

test("draftQuestionNumber stays within 1…N", () => {
  assert.equal(draftQuestionNumber(0, 8), 1);
  assert.equal(draftQuestionNumber(2, 8), 1);
  assert.equal(draftQuestionNumber(3, 8), 2);
  assert.equal(draftQuestionNumber(40, 8), 8);
});
