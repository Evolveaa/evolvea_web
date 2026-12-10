import { Ic } from "@/components/ios/ui";

/** Player route while the server loads the conversation: the same grey ground and top bar as the player, so nothing flips. */
export default function Loading() {
  return (
    <div className="ap" aria-busy="true" style={{ minHeight: "100dvh" }}>
      <header className="ap-ptop">
        <div className="ap-ptop__in">
          <span className="ap-circle">
            <Ic.x size={13} />
          </span>
        </div>
      </header>
    </div>
  );
}
