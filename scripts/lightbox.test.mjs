import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  resolveSwipeDirection,
  stepLightboxIndex,
} from '../app/utils/lightbox.ts'

test('stepLightboxIndex wraps around in both directions', () => {
  assert.equal(stepLightboxIndex(0, 1, 3), 1)
  assert.equal(stepLightboxIndex(2, 1, 3), 0)
  assert.equal(stepLightboxIndex(0, -1, 3), 2)
  assert.equal(stepLightboxIndex(1, -1, 3), 0)
  assert.equal(stepLightboxIndex(0, 1, 1), 0)
  assert.equal(stepLightboxIndex(0, 1, 0), 0)
})

test('resolveSwipeDirection detects horizontal swipes and ignores vertical scrolling or taps', () => {
  assert.equal(resolveSwipeDirection(-80, 10, 300), 1)
  assert.equal(resolveSwipeDirection(80, -10, 300), -1)
  // Quick horizontal flick below 48px threshold still registers.
  assert.equal(resolveSwipeDirection(-30, 5, 120), 1)
  assert.equal(resolveSwipeDirection(30, 5, 120), -1)
  // Slow short drag or tap does not trigger navigation.
  assert.equal(resolveSwipeDirection(-30, 5, 450), 0)
  assert.equal(resolveSwipeDirection(10, 2, 100), 0)
  // Vertical scroll dominates -> ignored.
  assert.equal(resolveSwipeDirection(-50, 80, 200), 0)
})
