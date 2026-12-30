export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#DFEAF2]"
    >
      {/* Calm unifying atmospheric base so each section's own dental backdrop transitions cleanly */}
      <div className="ddl-ambient-base absolute inset-0" />
    </div>
  );
}
