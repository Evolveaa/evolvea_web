import { test } from "node:test";
import assert from "node:assert/strict";
import { signupBlocked } from "../lib/signup";
import { execFileSync } from "node:child_process";

/** lib/signup.ts reads the environment once at import, so each case runs in its own process. */
function flag(value: string | undefined): string {
  const env = { ...process.env };
  delete env.EVOLVEA_PARENT_SIGNUP;
  if (value !== undefined) env.EVOLVEA_PARENT_SIGNUP = value;
  return execFileSync(
    process.execPath,
    ["--import", "tsx", "-e", 'import("./lib/signup.ts").then((m) => console.log(String(m.PARENT_SIGNUP_OPEN)))'],
    { env, encoding: "utf8", cwd: new URL("..", import.meta.url).pathname },
  ).trim();
}

test("parent sign-up is closed unless EVOLVEA_PARENT_SIGNUP is exactly 'open'", () => {
  assert.equal(flag(undefined), "false");
  assert.equal(flag(""), "false");
  assert.equal(flag("true"), "false");
  assert.equal(flag("OPEN"), "false");
  assert.equal(flag("open"), "true");
});

test("signupBlocked: parents are blocked while closed, therapists never, parents pass when open", () => {
  assert.equal(signupBlocked("parent", false), true);
  assert.equal(signupBlocked("therapist", false), false);
  assert.equal(signupBlocked("parent", true), false);
});
