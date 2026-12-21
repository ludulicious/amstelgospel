import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  amsterdamDateFromTime,
  compareEventSlots,
  eventPlaceLines,
  isEventPast,
  lastEventDate,
  parseEffectiveAt,
} from '../app/utils/eventSchedule.ts'
import { resolveLibraryPhotos } from '../app/utils/photoLibrary.ts'
import { toYouTubeEmbedUrl } from '../app/utils/video.ts'

test('amsterdamDateFromTime converts UTC instants using Europe/Amsterdam midnight boundaries', () => {
  assert.equal(
    amsterdamDateFromTime(Date.parse('2026-12-19T22:59:59Z')),
    '2026-12-19',
  )
  assert.equal(
    amsterdamDateFromTime(Date.parse('2026-12-19T23:00:00Z')),
    '2026-12-20',
  )
  assert.equal(
    amsterdamDateFromTime(Date.parse('2026-07-01T21:59:59Z')),
    '2026-07-01',
  )
  assert.equal(
    amsterdamDateFromTime(Date.parse('2026-07-01T22:00:00Z')),
    '2026-07-02',
  )
})

test('parseEffectiveAt parses ISO strings, dates, and first array entries while rejecting invalid input', () => {
  assert.equal(
    parseEffectiveAt('2026-12-20T00:00:00+01:00'),
    Date.parse('2026-12-19T23:00:00Z'),
  )
  assert.equal(parseEffectiveAt(['2026-12-25']), Date.parse('2026-12-25'))
  assert.equal(parseEffectiveAt('not-a-date'), undefined)
  assert.equal(parseEffectiveAt(undefined), undefined)
  assert.equal(parseEffectiveAt(''), undefined)
})

test('isEventPast stays false through the last scheduled date and flips to true the next day', () => {
  const schedule = [
    { date: '2026-12-19', time: '20.00 uur' },
    { date: '2026-12-18', time: '20.00 uur' },
    { date: '2026-12-19', time: '14.00 uur' },
  ]
  assert.equal(lastEventDate(schedule), '2026-12-19')
  assert.equal(isEventPast(schedule, '2026-12-18'), false)
  assert.equal(isEventPast(schedule, '2026-12-19'), false)
  assert.equal(isEventPast(schedule, '2026-12-20'), true)
  assert.equal(isEventPast([], '2026-12-20'), false)
})

test('compareEventSlots sorts ascending for upcoming and most-recent-first when descending', () => {
  const slots = [
    { date: '2026-09-27', time: '09:00 uur' },
    { date: '2026-12-19', time: '14:00 en 20:00 uur' },
    { date: '2026-11-15', time: '14:00 uur' },
    { date: '2026-12-18', time: '20:00 uur' },
  ]
  assert.deepEqual(
    [...slots]
      .sort((a, b) => compareEventSlots(a, b, false))
      .map((s) => s.date),
    ['2026-09-27', '2026-11-15', '2026-12-18', '2026-12-19'],
  )
  assert.deepEqual(
    [...slots].sort((a, b) => compareEventSlots(a, b, true)).map((s) => s.date),
    ['2026-12-19', '2026-12-18', '2026-11-15', '2026-09-27'],
  )
})

test('eventPlaceLines omits empty values and deduplicates identical location and city', () => {
  assert.deepEqual(eventPlaceLines('St. Urbanuskerk', 'Amstelveen'), [
    'St. Urbanuskerk',
    'Amstelveen',
  ])
  assert.deepEqual(eventPlaceLines('Besloten', 'Besloten'), ['Besloten'])
  assert.deepEqual(eventPlaceLines('', 'Amstelveen'), ['Amstelveen'])
  assert.deepEqual(eventPlaceLines('', ''), [])
})

test('resolveLibraryPhotos enriches selected photos from the media library and handles originalSrc crops', () => {
  const library = [
    {
      title: 'Kerstconcert 2026 · 01',
      credit: 'Hein Kaaks Photography',
      image: {
        src: '/images/cropped-01.jpg',
        originalSrc: '/images/orig-01.jpg',
        alt: 'Koor op het podium',
      },
      thumbnail: {
        src: '/images/thumb-01.jpg',
        alt: 'Koor op het podium',
      },
    },
    {
      title: 'Kerstconcert 2026 · 02',
      credit: 'Hein Kaaks Photography',
      image: {
        src: '/images/photo-02.jpg',
        alt: 'Zangers in de kerk',
      },
      thumbnail: {
        src: '/images/thumb-02.jpg',
        alt: 'Zangers in de kerk',
      },
    },
  ]

  const resolved = resolveLibraryPhotos(
    [
      { src: '/images/orig-01.jpg', alt: '' },
      { src: '/images/photo-02.jpg', alt: 'Aangepaste alt' },
      { src: '/images/custom-only.jpg', alt: 'Losse foto' },
      { src: '   ', alt: 'Leeg' },
    ],
    library,
    { fullFirst: true },
  )

  assert.equal(resolved.length, 3)
  assert.deepEqual(resolved[0], {
    displaySrc: '/images/cropped-01.jpg',
    fullSrc: '/images/cropped-01.jpg',
    alt: 'Koor op het podium',
    title: 'Kerstconcert 2026 · 01',
    credit: 'Hein Kaaks Photography',
  })
  assert.deepEqual(resolved[1], {
    displaySrc: '/images/thumb-02.jpg',
    fullSrc: '/images/photo-02.jpg',
    alt: 'Aangepaste alt',
    title: 'Aangepaste alt',
    credit: 'Hein Kaaks Photography',
  })
  assert.deepEqual(resolved[2], {
    displaySrc: '/images/custom-only.jpg',
    fullSrc: '/images/custom-only.jpg',
    alt: 'Losse foto',
    title: 'Losse foto',
    credit: undefined,
  })
})

test('toYouTubeEmbedUrl normalizes YouTube links and leaves local videos untouched', () => {
  assert.equal(
    toYouTubeEmbedUrl('https://www.youtube.com/watch?v=8BetgX2Dhu8'),
    'https://www.youtube-nocookie.com/embed/8BetgX2Dhu8?rel=0',
  )
  assert.equal(
    toYouTubeEmbedUrl('https://youtu.be/8BetgX2Dhu8?si=abc'),
    'https://www.youtube-nocookie.com/embed/8BetgX2Dhu8?rel=0',
  )
  assert.equal(
    toYouTubeEmbedUrl(
      'https://www.youtube-nocookie.com/embed/8BetgX2Dhu8?rel=0',
    ),
    'https://www.youtube-nocookie.com/embed/8BetgX2Dhu8?rel=0',
  )
  assert.equal(
    toYouTubeEmbedUrl('https://www.youtube.com/shorts/8BetgX2Dhu8'),
    'https://www.youtube-nocookie.com/embed/8BetgX2Dhu8?rel=0',
  )
  assert.equal(toYouTubeEmbedUrl('/images/aftermovie.mp4'), undefined)
  assert.equal(toYouTubeEmbedUrl(''), undefined)
})
