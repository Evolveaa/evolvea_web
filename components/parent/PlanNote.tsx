/**
 * The therapist's note on the plan page, in full, as a quote (Fraunces, „…“). The page header right above already
 * says who wrote the plan and since when, so the card repeats neither.
 */
export function PlanNote({ note }: { note: string }) {
  return (
    <figure className="v2-card v2p-note">
      <blockquote className="v2-read v2p-quote">{note}</blockquote>
    </figure>
  );
}
