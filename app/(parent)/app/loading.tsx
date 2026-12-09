/** Parent tabs while the server renders: a calm grey page with one cell, no spinner. */
export default function Loading() {
  return (
    <div className="ap-skeleton" aria-busy="true">
      <i />
      <i />
    </div>
  );
}
