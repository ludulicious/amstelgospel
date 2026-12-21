import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'

const CACHE_VERSION = 'ipx-runtime-cache-v1'
const MAX_CACHE_BYTES = 25 * 1024 * 1024
const AUTO_FORMAT_RE = /(?:^|[&,])(?:f|format)[:=_]auto(?:$|[&,])/i
let writeWarningLogged = false

export interface ParsedIpxPath {
  modifiers: string
  relativePath: string
}

export interface CachedIpxEntry {
  body: Buffer
  contentType: string
  etag: string
}

export function parseLocalIpxPath(
  pathname: string,
  baseURL = '/_ipx',
): ParsedIpxPath | null {
  const prefix = `${baseURL.replace(/\/+$/, '')}/`
  if (!pathname.startsWith(prefix)) return null

  const rest = pathname.slice(prefix.length)
  const slashIndex = rest.indexOf('/')
  if (slashIndex <= 0) return null

  const modifiers = rest.slice(0, slashIndex)
  if (!modifiers || AUTO_FORMAT_RE.test(modifiers)) return null

  let relativePath: string
  try {
    relativePath = decodeURIComponent(rest.slice(slashIndex + 1))
  } catch {
    return null
  }

  if (
    !relativePath.startsWith('images/') ||
    relativePath.includes('\0') ||
    relativePath.includes('\\')
  ) {
    return null
  }

  const segments = relativePath.split('/')
  if (
    segments.some(
      (segment) => segment === '' || segment === '.' || segment === '..',
    )
  ) {
    return null
  }

  return { modifiers, relativePath }
}

export function resolveLocalImagePath(
  fsDirs: string[],
  relativePath: string,
): string[] {
  const candidates: string[] = []
  for (const dir of fsDirs) {
    const root = resolve(dir)
    const candidate = resolve(root, relativePath)
    if (candidate.startsWith(root + sep)) {
      candidates.push(candidate)
    }
  }
  return candidates
}

export function createSourceHasher() {
  const hashes = new Map<string, string>()
  const inflight = new Map<string, Promise<string | null>>()

  return async function getSourceHash(
    fsDirs: string[],
    relativePath: string,
  ): Promise<string | null> {
    const cacheKey = `${fsDirs.join('\0')}\0${relativePath}`
    const cached = hashes.get(cacheKey)
    if (cached) return cached

    let pending = inflight.get(cacheKey)
    if (!pending) {
      pending = (async () => {
        for (const candidate of resolveLocalImagePath(fsDirs, relativePath)) {
          try {
            const bytes = await readFile(candidate)
            const digest = createHash('sha256')
              .update(bytes)
              .digest('hex')
              .slice(0, 16)
            hashes.set(cacheKey, digest)
            return digest
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue
            return null
          }
        }
        return null
      })().finally(() => {
        inflight.delete(cacheKey)
      })
      inflight.set(cacheKey, pending)
    }

    return pending
  }
}

export function ipxCacheKey(
  sourceHash: string,
  modifiers: string,
  relativePath: string,
): string {
  return createHash('sha256')
    .update(CACHE_VERSION)
    .update('\0')
    .update(sourceHash)
    .update('\0')
    .update(modifiers)
    .update('\0')
    .update(relativePath)
    .digest('hex')
}

function cachePaths(cacheDir: string, key: string) {
  const dir = join(cacheDir, key.slice(0, 2))
  return {
    bin: join(dir, `${key}.bin`),
    meta: join(dir, `${key}.json`),
  }
}

export function computeEtag(body: Buffer): string {
  const digest = createHash('sha256')
    .update(body)
    .digest('base64url')
    .slice(0, 27)
  return `"${digest}"`
}

export function etagMatches(
  ifNoneMatch: string | undefined,
  etag: string,
): boolean {
  if (!ifNoneMatch || !etag) return false
  const trimmed = ifNoneMatch.trim()
  if (trimmed === '*') return true
  const target = opaqueTag(etag)
  return trimmed
    .split(',')
    .some((candidate) => opaqueTag(candidate.trim()) === target)
}

function opaqueTag(tag: string): string {
  return tag.startsWith('W/') ? tag.slice(2) : tag
}

export async function readCachedIpx(
  cacheDir: string,
  key: string,
): Promise<CachedIpxEntry | null> {
  const { bin, meta } = cachePaths(cacheDir, key)
  try {
    const [rawMeta, body] = await Promise.all([
      readFile(meta, 'utf8'),
      readFile(bin),
    ])
    const parsed = JSON.parse(rawMeta) as {
      contentType?: unknown
      etag?: unknown
    }
    if (
      typeof parsed.contentType !== 'string' ||
      !parsed.contentType.startsWith('image/') ||
      typeof parsed.etag !== 'string' ||
      !parsed.etag ||
      body.length === 0
    ) {
      return null
    }
    return { body, contentType: parsed.contentType, etag: parsed.etag }
  } catch {
    return null
  }
}

export async function writeCachedIpx(
  cacheDir: string,
  key: string,
  entry: CachedIpxEntry,
): Promise<void> {
  if (
    !entry.contentType.startsWith('image/') ||
    entry.body.length === 0 ||
    entry.body.length > MAX_CACHE_BYTES
  ) {
    return
  }

  const { bin, meta } = cachePaths(cacheDir, key)
  const suffix = `.tmp.${process.pid}.${Math.random().toString(36).slice(2)}`
  const binTmp = `${bin}${suffix}`
  const metaTmp = `${meta}${suffix}`

  try {
    await mkdir(dirname(bin), { recursive: true })
    await writeFile(binTmp, entry.body)
    await rename(binTmp, bin)
    await writeFile(
      metaTmp,
      JSON.stringify({
        contentType: entry.contentType,
        etag: entry.etag,
      }),
    )
    await rename(metaTmp, meta)
  } catch (error) {
    if (!writeWarningLogged) {
      writeWarningLogged = true
      const message = error instanceof Error ? error.message : String(error)
      console.warn(`[ipx-cache] failed to write ${cacheDir}: ${message}`)
    }
    await Promise.allSettled([
      rm(binTmp, { force: true }),
      rm(metaTmp, { force: true }),
    ])
  }
}
