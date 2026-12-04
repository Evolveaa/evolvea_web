/** Postgres unique_violation: the session with this id was already stored. */
const UNIQUE_VIOLATION = "23505";

interface InsertResult {
  error: { code?: string } | null;
}

/**
 * Inserts the session row; a repeat of the same save (double tap, retry after a
 * lost response) hits the primary key and counts as success.
 */
export async function insertSessionOnce(
  insert: () => PromiseLike<InsertResult>,
): Promise<boolean> {
  const { error } = await insert();
  return !error || error.code === UNIQUE_VIOLATION;
}
