/** After an action, bring its result into view if it landed off screen (common on phones) and move focus to its heading. */
export function revealResult(headingId: string) {
  window.setTimeout(() => {
    const heading = document.getElementById(headingId);
    if (!heading) return;
    const { top } = heading.getBoundingClientRect();
    if (top >= 0 && top < window.innerHeight * 0.6) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, 50);
}
