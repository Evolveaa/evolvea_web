/** Player route while the server loads the conversation: a calm grey page, no spinner. */
export default function Loading() {
  return (
    <div className="ap-skeleton" aria-busy="true">
      <i />
    </div>
  );
}
