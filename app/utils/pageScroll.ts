import type { RouteLocationNormalizedLoaded } from 'vue-router'

export interface SavedScrollPosition {
  left: number
  top: number
}

export type ScrollDecision =
  | false
  | {
      left?: number
      top?: number
      el?: string
      behavior: 'instant' | 'smooth'
    }

let lastEnteredPath: string | undefined
let lastEnteredAt = 0
let pendingTargetPath: string | undefined
let pendingResolve: (() => void) | undefined

export function markPageEnterReady(path: string) {
  lastEnteredPath = path
  lastEnteredAt = Date.now()
  if (pendingResolve && (!pendingTargetPath || pendingTargetPath === path)) {
    const resolve = pendingResolve
    pendingResolve = undefined
    pendingTargetPath = undefined
    resolve()
  }
}

export function waitForPageEnter(targetPath: string, timeoutMs = 260) {
  if (lastEnteredPath === targetPath && Date.now() - lastEnteredAt < 120) {
    return Promise.resolve()
  }

  return new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer)
      if (pendingResolve === finish) {
        pendingResolve = undefined
        pendingTargetPath = undefined
      }
      resolve()
    }
    pendingResolve?.()
    pendingTargetPath = targetPath
    pendingResolve = finish
    const timer = setTimeout(finish, timeoutMs)
  })
}

export function resetPageEnterState() {
  lastEnteredPath = undefined
  lastEnteredAt = 0
  pendingTargetPath = undefined
  pendingResolve = undefined
}

export function resolveRouteScroll(
  to: Pick<RouteLocationNormalizedLoaded, 'path' | 'hash'>,
  from: Pick<RouteLocationNormalizedLoaded, 'path' | 'hash'>,
  savedPosition: SavedScrollPosition | null,
  options: { reducedMotion?: boolean } = {},
): { waitForEnter: boolean; position: ScrollDecision } {
  const samePath = to.path === from.path

  if (samePath) {
    if (to.hash) {
      return {
        waitForEnter: false,
        position: {
          el: to.hash,
          behavior: options.reducedMotion ? 'instant' : 'smooth',
        },
      }
    }
    // Preserve scroll position on query-only updates (e.g. timeline effectiveAt).
    return { waitForEnter: false, position: false }
  }

  if (to.hash) {
    return {
      waitForEnter: true,
      position: { el: to.hash, behavior: 'instant' },
    }
  }

  if (savedPosition) {
    return {
      waitForEnter: true,
      position: {
        left: savedPosition.left,
        top: savedPosition.top,
        behavior: 'instant',
      },
    }
  }

  return {
    waitForEnter: true,
    position: { left: 0, top: 0, behavior: 'instant' },
  }
}
