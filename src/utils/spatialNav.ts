export type NavDirection = 'up' | 'down' | 'left' | 'right';

/**
 * Picks the best focusable element in a 2D direction using screen geometry
 * so Android TV D-pad Up/Down/Left/Right jumps intuitively between rows and columns.
 */
export function findNextSpatialElement(
  current: HTMLElement | null,
  direction: NavDirection,
  candidates: HTMLElement[]
): HTMLElement | null {
  if (candidates.length === 0) return null;
  if (!current || !candidates.includes(current)) {
    return candidates[0];
  }

  const origin = current.getBoundingClientRect();
  const ox = origin.left + origin.width / 2;
  const oy = origin.top + origin.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    if (el === current) continue;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const dx = cx - ox;
    const dy = cy - oy;

    // Require the candidate to be meaningfully in the requested direction
    const threshold = 6;
    if (direction === 'up' && dy >= -threshold) continue;
    if (direction === 'down' && dy <= threshold) continue;
    if (direction === 'left' && dx >= -threshold) continue;
    if (direction === 'right' && dx <= threshold) continue;

    // Weight cross-axis distance heavier so same-column / same-row targets win naturally
    const primary = direction === 'up' || direction === 'down' ? Math.abs(dy) : Math.abs(dx);
    const secondary = direction === 'up' || direction === 'down' ? Math.abs(dx) : Math.abs(dy);
    const score = primary + secondary * 2.2;

    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}
