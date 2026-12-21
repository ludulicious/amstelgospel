import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  computeEtag,
  createSourceHasher,
  etagMatches,
  ipxCacheKey,
  parseLocalIpxPath,
  readCachedIpx,
  writeCachedIpx,
} from '../server/utils/ipxCache.ts'

test('parseLocalIpxPath accepts local image transforms and rejects unsafe or auto-format paths', () => {
  assert.deepEqual(parseLocalIpxPath('/_ipx/f_webp&w_800/images/photo.jpg'), {
    modifiers: 'f_webp&w_800',
    relativePath: 'images/photo.jpg',
  })
  assert.deepEqual(
    parseLocalIpxPath('/_ipx/f_webp&w_800/images/sub%20dir/foto.jpeg'),
    {
      modifiers: 'f_webp&w_800',
      relativePath: 'images/sub dir/foto.jpeg',
    },
  )
  assert.equal(parseLocalIpxPath('/_ipx/f_auto&w_800/images/photo.jpg'), null)
  assert.equal(parseLocalIpxPath('/_ipx/f_webp/images/../secret.txt'), null)
  assert.equal(parseLocalIpxPath('/_ipx/f_webp/images/%2e%2e/secret.txt'), null)
  assert.equal(parseLocalIpxPath('/_ipx/f_webp/other/photo.jpg'), null)
  assert.equal(parseLocalIpxPath('/images/photo.jpg'), null)
})

test('source hashing and disk cache round-trip binary WebP images and invalidate changed files', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'agc-ipx-cache-'))
  const publicDir = join(root, 'public')
  const cacheDir = join(root, 'cache')
  t.after(() => rm(root, { recursive: true, force: true }))

  await mkdir(join(publicDir, 'images'), { recursive: true })
  const sourceFile = join(publicDir, 'images/photo.jpg')
  await writeFile(sourceFile, 'source-bytes-v1')

  const hasherV1 = createSourceHasher()
  const hash1 = await hasherV1([publicDir], 'images/photo.jpg')
  assert.ok(hash1)
  assert.equal(await hasherV1([publicDir], 'images/missing.jpg'), null)

  const key1 = ipxCacheKey(hash1, 'f_webp&w_800', 'images/photo.jpg')
  const webp = Buffer.concat([
    Buffer.from('RIFF0000WEBP'),
    Buffer.from([0, 255, 128, 1]),
  ])
  const etag = computeEtag(webp)

  assert.equal(await readCachedIpx(cacheDir, key1), null)
  await writeCachedIpx(cacheDir, key1, {
    body: webp,
    contentType: 'image/webp',
    etag,
  })

  const restored = await readCachedIpx(cacheDir, key1)
  assert.ok(restored)
  assert.deepEqual(restored.body, webp)
  assert.equal(restored.contentType, 'image/webp')
  assert.equal(restored.etag, etag)

  // Non-image content types must never be cached.
  await writeCachedIpx(cacheDir, 'non-image', {
    body: Buffer.from('not an image'),
    contentType: 'text/plain',
    etag: '"txt"',
  })
  assert.equal(await readCachedIpx(cacheDir, 'non-image'), null)

  // Updating source bytes produces a distinct cache key in a fresh process.
  await writeFile(sourceFile, 'source-bytes-v2')
  const hasherV2 = createSourceHasher()
  const hash2 = await hasherV2([publicDir], 'images/photo.jpg')
  assert.ok(hash2)
  assert.notEqual(hash2, hash1)
  const key2 = ipxCacheKey(hash2, 'f_webp&w_800', 'images/photo.jpg')
  assert.equal(await readCachedIpx(cacheDir, key2), null)
})

test('etagMatches compares strong, weak, wildcard, and multi-tag headers', () => {
  assert.equal(etagMatches('"abc"', '"abc"'), true)
  assert.equal(etagMatches('W/"abc"', '"abc"'), true)
  assert.equal(etagMatches('"other", W/"abc"', '"abc"'), true)
  assert.equal(etagMatches('*', '"abc"'), true)
  assert.equal(etagMatches('"other"', '"abc"'), false)
  assert.equal(etagMatches(undefined, '"abc"'), false)
})
