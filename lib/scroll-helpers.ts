/**
 * Scroll the viewport (or the closest custom scroll container) to a finding
 * card and briefly ring-highlight it. Used by the Ariad correction log when
 * the user clicks a related-finding chip, and by the Inspector's "Open finding"
 * deep-link when a thread is anchored to a specific finding.
 *
 * Looks for `[data-finding="{id}"]` — the same attribute the finding cards in
 * dimension-findings-list.tsx already set.
 */
export function scrollToFinding(findingId: string): boolean {
  if (typeof document === "undefined") return false;
  const el = document.querySelector(`[data-finding="${findingId}"]`);
  if (!el) return false;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.add("ring-2", "ring-primary/60");
  setTimeout(() => {
    el.classList.remove("ring-2", "ring-primary/60");
  }, 1600);
  return true;
}
