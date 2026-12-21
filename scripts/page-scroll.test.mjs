import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  markPageEnterReady,
  resetPageEnterState,
  resolveRouteScroll,
  waitForPageEnter,
} from '../app/utils/pageScroll.ts'

test('cross-page navigation jumps instantly to top after page enter', () => {
  assert.deepEqual(
    resolveRouteScroll(
      { path: '/agenda/kerstconcerten-2026', hash: '' },
      { path: '/agenda', hash: '' },
      null,
    ),
    {
      waitForEnter: true,
      position: { left: 0, top: 0, behavior: 'instant' },
    },
  )
})

test('cross-page navigation with hash jumps instantly to the anchor', () => {
  assert.deepEqual(
    resolveRouteScroll(
      { path: '/steun-ons', hash: '#donateur' },
      { path: '/', hash: '' },
      null,
    ),
    {
      waitForEnter: true,
      position: { el: '#donateur', behavior: 'instant' },
    },
  )
})

test('browser back/forward restores savedPosition instantly', () => {
  assert.deepEqual(
    resolveRouteScroll(
      { path: '/agenda', hash: '' },
      { path: '/agenda/kerstconcerten-2026', hash: '' },
      { left: 0, top: 640 },
    ),
    {
      waitForEnter: true,
      position: { left: 0, top: 640, behavior: 'instant' },
    },
  )
})

test('same-page hash scrolls smoothly unless reduced motion is enabled, and query-only keeps scroll', () => {
  assert.deepEqual(
    resolveRouteScroll(
      { path: '/boeken', hash: '#contact-form' },
      { path: '/boeken', hash: '' },
      null,
      { reducedMotion: false },
    ),
    {
      waitForEnter: false,
      position: { el: '#contact-form', behavior: 'smooth' },
    },
  )
  assert.deepEqual(
    resolveRouteScroll(
      { path: '/boeken', hash: '#contact-form' },
      { path: '/boeken', hash: '' },
      null,
      { reducedMotion: true },
    ),
    {
      waitForEnter: false,
      position: { el: '#contact-form', behavior: 'instant' },
    },
  )
  assert.deepEqual(
    resolveRouteScroll(
      { path: '/agenda', hash: '' },
      { path: '/agenda', hash: '' },
      null,
    ),
    {
      waitForEnter: false,
      position: false,
    },
  )
})

test('waitForPageEnter resolves immediately when page enter fires before or during wait', async () => {
  resetPageEnterState()
  const waiting = waitForPageEnter('/over-ons', 500)
  markPageEnterReady('/over-ons')
  await waiting

  // Already-entered path resolves immediately without waiting for timeout.
  const started = Date.now()
  await waitForPageEnter('/over-ons', 500)
  assert.ok(Date.now() - started < 100)
})
