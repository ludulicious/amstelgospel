export interface LightboxPhoto {
  src: string
  alt: string
  title?: string
  description?: string
}

export function stepLightboxIndex(
  current: number,
  direction: number,
  length: number,
): number {
  if (length <= 0) return 0
  return (((current + direction) % length) + length) % length
}

export function resolveSwipeDirection(
  dx: number,
  dy: number,
  durationMs: number,
): -1 | 0 | 1 {
  const absX = Math.abs(dx)
  const absY = Math.abs(dy)
  if (absX <= absY * 1.2) return 0
  const isSwipe =
    absX >= 48 || (absX >= 24 && durationMs > 0 && durationMs <= 250)
  if (!isSwipe) return 0
  // Swiping left (dx < 0) advances to the next photo; swiping right goes back.
  return dx < 0 ? 1 : -1
}
