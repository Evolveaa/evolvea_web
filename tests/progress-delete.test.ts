import assert from "node:assert/strict";
import { test } from "node:test";
import { deleteOwnSession, type SessionDeleter } from "../lib/parent/session-delete";

const ID = "00000000-0000-4000-8000-000000000001";

function fake(opts: { user?: boolean; rows?: { id: string }[] | null; error?: boolean }) {
  const calls: string[] = [];
  const client: SessionDeleter = {
    auth: { getUser: async () => ({ data: { user: opts.user === false ? null : { id: "u" } } }) },
    from: () => ({
      delete: () => ({
        eq: (_c, v) => ({
          select: async () => {
            calls.push(v);
            return { data: opts.rows === undefined ? [{ id: v }] : opts.rows, error: opts.error ? new Error("x") : null };
          },
        }),
      }),
    }),
  };
  return { client, calls };
}

test("deleteOwnSession: deletes the record", async () => {
  const { client, calls } = fake({});
  assert.deepEqual(await deleteOwnSession(client, ID), { ok: true });
  assert.deepEqual(calls, [ID]);
});

test("deleteOwnSession: a malformed id never reaches the database", async () => {
  const { client, calls } = fake({});
  assert.deepEqual(await deleteOwnSession(client, "1; drop table sessions"), { ok: false, error: "invalid" });
  assert.equal(calls.length, 0);
});

test("deleteOwnSession: signed out", async () => {
  const { client, calls } = fake({ user: false });
  assert.deepEqual(await deleteOwnSession(client, ID), { ok: false, error: "unknown" });
  assert.equal(calls.length, 0);
});

test("deleteOwnSession: RLS hides a foreign record, nothing is deleted", async () => {
  const { client } = fake({ rows: [] });
  assert.deepEqual(await deleteOwnSession(client, ID), { ok: false, error: "notFound" });
});

test("deleteOwnSession: database error", async () => {
  const { client } = fake({ error: true, rows: null });
  assert.deepEqual(await deleteOwnSession(client, ID), { ok: false, error: "unknown" });
});
