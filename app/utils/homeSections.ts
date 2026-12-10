import type { Collections } from '@nuxt/content'
type Section = Collections['home']['sections'][number]
export type HomeSection<Id extends Section['blockId']> = Extract<
  Section,
  { blockId: Id }
>

export function visibleHomeSections(sections: Section[], now: number) {
  return sections.filter((section) => {
    if (!section.data.visible) return false
    const window = section.studioAvailability?.window
    return (
      (!window?.start || Date.parse(window.start) <= now) &&
      (!window?.end || now < Date.parse(window.end))
    )
  })
}

export function nextHomeTransition(sections: Section[], now: number) {
  let next = Infinity
  for (const section of sections) {
    const window = section.studioAvailability?.window
    for (const bound of [window?.start, window?.end]) {
      if (!bound) continue
      const time = Date.parse(bound)
      if (time > now && time < next) next = time
    }
  }
  return next
}
