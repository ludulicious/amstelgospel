export type EventSlot = { date: string; time: string }

const amsterdamDateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Amsterdam',
})

export const amsterdamDateFromTime = (time: number) =>
  amsterdamDateFormatter.format(new Date(time))

export const parseEffectiveAt = (value: unknown): number | undefined => {
  const raw = Array.isArray(value) ? value[0] : value
  const time = typeof raw === 'string' ? Date.parse(raw) : NaN
  return Number.isFinite(time) ? time : undefined
}

export const compareEventSlots = (
  a: EventSlot,
  b: EventSlot,
  descending = false,
) => {
  const order =
    a.date.localeCompare(b.date) ||
    a.time.localeCompare(b.time, 'nl', { numeric: true })
  return descending ? -order : order
}

export const sortedEventSchedule = (schedule: EventSlot[] = []) =>
  [...schedule].sort((a, b) => compareEventSlots(a, b))

export const lastEventDate = (schedule: EventSlot[] = []) => {
  const sorted = sortedEventSchedule(schedule).filter((slot) =>
    /^\d{4}-\d{2}-\d{2}$/.test(slot.date),
  )
  return sorted.at(-1)?.date
}

export const isEventPast = (schedule: EventSlot[] = [], today: string) => {
  const lastDate = lastEventDate(schedule)
  return Boolean(lastDate && lastDate < today)
}

export const eventPlaceLines = (location?: string, city?: string) => {
  const parts = [location?.trim(), city?.trim()].filter(Boolean) as string[]
  if (
    parts.length === 2 &&
    parts[0]!.localeCompare(parts[1]!, 'nl', { sensitivity: 'accent' }) === 0
  ) {
    return [parts[0]!]
  }
  return parts
}

export const eventDateLabel = (date: string) =>
  new Intl.DateTimeFormat('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Amsterdam',
  }).format(new Date(`${date}T12:00:00Z`))

export const groupedEventSchedule = (schedule: EventSlot[] = []) => {
  const dates = new Map<string, string[]>()
  for (const slot of sortedEventSchedule(schedule)) {
    const times = dates.get(slot.date) || []
    if (!times.includes(slot.time)) times.push(slot.time)
    dates.set(slot.date, times)
  }
  const list = new Intl.ListFormat('nl-NL', {
    style: 'long',
    type: 'conjunction',
  })
  return Array.from(dates, ([date, times]) => {
    const clockTimes = times.map((time) =>
      time.trim().match(/^(\d{1,2})[.:](\d{2})(?:\s*uur)?$/),
    )
    const time = clockTimes.every(Boolean)
      ? `${list.format(clockTimes.map((match) => `${match![1]!.padStart(2, '0')}:${match![2]}`))} uur`
      : list.format(times)
    return { date, time }
  })
}
