/**
 * Clean Warm Ivory (#FAF9F5) spatial canvas with zero visual leaf or orb clutter
 * so long reading sessions stay calm, bright, and strain-free.
 */
export function AmbientBlushBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 select-none bg-[#FAF9F5]"
    />
  );
}
