import type { RouterConfig } from '@nuxt/schema'

export default <RouterConfig>{
  async scrollBehavior(to, from, savedPosition) {
    const reducedMotion =
      import.meta.client &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const { waitForEnter, position } = resolveRouteScroll(
      to,
      from,
      savedPosition,
      { reducedMotion },
    )

    if (!position) return false

    if (waitForEnter && import.meta.client) {
      await waitForPageEnter(to.path)
      await nextTick()
    }

    if ('el' in position && position.el && import.meta.client) {
      if (!document.querySelector(position.el)) {
        return { left: 0, top: 0, behavior: 'instant' }
      }
    }

    return position
  },
}
