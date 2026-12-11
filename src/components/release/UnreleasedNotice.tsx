/**
 * Marks content whose release switch is off (src/lib/release/releases.ts).
 * Only staging and preview builds render such content, so the public never
 * sees these. Internal wording, English only.
 */

const MESSAGE =
  "Not released. Only staging shows this; it's hidden on the public site until its switch in src/lib/release/releases.ts is on.";

export function UnreleasedNotice() {
  return (
    <div
      role="note"
      dir="ltr"
      className="w-full bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900"
    >
      {MESSAGE}
    </div>
  );
}

export function UnreleasedBadge() {
  return (
    <span
      dir="ltr"
      title={MESSAGE}
      className="rounded-sm bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900"
    >
      Not released
    </span>
  );
}
