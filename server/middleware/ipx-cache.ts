import { isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  computeEtag,
  createSourceHasher,
  etagMatches,
  ipxCacheKey,
  parseLocalIpxPath,
  readCachedIpx,
  writeCachedIpx,
} from '../utils/ipxCache'

const MAX_CAPTURE_BYTES = 25 * 1024 * 1024
const getSourceHash = createSourceHasher()

function resolveIpxFsDirs(rawDir: string | string[] | undefined): string[] {
  const dirs = Array.isArray(rawDir) ? rawDir : rawDir ? [rawDir] : []
  return dirs.map((dir) =>
    isAbsolute(dir) ? dir : fileURLToPath(new URL(dir, import.meta.url)),
  )
}

export default defineEventHandler(async (event) => {
  if (import.meta.dev || import.meta.prerender) return
  if (event.method !== 'GET' && event.method !== 'HEAD') return

  const config = useRuntimeConfig(event)
  const cacheDir =
    typeof config.ipxCacheDir === 'string' ? config.ipxCacheDir.trim() : ''
  if (!cacheDir) return

  const ipxConfig = (config.ipx || {}) as {
    baseURL?: string
    maxAge?: number
    fs?: { dir?: string | string[] }
  }
  const baseURL = ipxConfig.baseURL || '/_ipx'

  const rawUrl = event.path || event.node.req.url || ''
  const queryIndex = rawUrl.indexOf('?')
  const pathname = queryIndex === -1 ? rawUrl : rawUrl.slice(0, queryIndex)
  const parsed = parseLocalIpxPath(pathname, baseURL)
  if (!parsed) return

  const fsDirs = resolveIpxFsDirs(ipxConfig.fs?.dir)
  if (fsDirs.length === 0) return

  const sourceHash = await getSourceHash(fsDirs, parsed.relativePath)
  if (!sourceHash) return

  const key = ipxCacheKey(sourceHash, parsed.modifiers, parsed.relativePath)
  const maxAge = typeof ipxConfig.maxAge === 'number' ? ipxConfig.maxAge : 60

  const cached = await readCachedIpx(cacheDir, key)
  if (cached) {
    setResponseHeader(event, 'content-security-policy', "default-src 'none'")
    setResponseHeader(event, 'x-content-type-options', 'nosniff')
    setResponseHeader(
      event,
      'cache-control',
      `max-age=${maxAge}, public, s-maxage=${maxAge}`,
    )
    setResponseHeader(event, 'etag', cached.etag)
    setResponseHeader(event, 'content-type', cached.contentType)
    setResponseHeader(event, 'x-ipx-cache', 'HIT')

    if (etagMatches(getRequestHeader(event, 'if-none-match'), cached.etag)) {
      setResponseStatus(event, 304)
      return ''
    }

    setResponseHeader(event, 'content-length', cached.body.length)
    return event.method === 'HEAD' ? '' : cached.body
  }

  if (event.method !== 'GET') return

  const res = event.node.res
  res.setHeader('x-ipx-cache', 'MISS')

  const chunks: Buffer[] = []
  let capturedBytes = 0
  let overflowed = false

  const captureChunk = (chunk: unknown, encoding?: BufferEncoding): void => {
    if (overflowed || chunk == null) return
    const buf = Buffer.isBuffer(chunk)
      ? chunk
      : chunk instanceof Uint8Array
        ? Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength)
        : typeof chunk === 'string'
          ? Buffer.from(chunk, encoding || 'utf8')
          : null
    if (!buf) {
      overflowed = true
      return
    }
    capturedBytes += buf.length
    if (capturedBytes > MAX_CAPTURE_BYTES) {
      overflowed = true
      chunks.length = 0
      return
    }
    chunks.push(buf)
  }

  const originalWriteHead = res.writeHead.bind(res)
  const originalWrite = res.write.bind(res)
  const originalEnd = res.end.bind(res)
  let headStatusCode: number | undefined
  let headContentType = ''
  let headEtag = ''

  res.writeHead = ((statusCode: number, ...args: unknown[]) => {
    headStatusCode = statusCode
    const maybeHeaders = typeof args[0] === 'string' ? args[1] : args[0]
    if (Array.isArray(maybeHeaders)) {
      for (let i = 0; i + 1 < maybeHeaders.length; i += 2) {
        const name = String(maybeHeaders[i]).toLowerCase()
        const value = String(maybeHeaders[i + 1])
        if (name === 'content-type') headContentType = value
        else if (name === 'etag') headEtag = value
      }
    } else if (maybeHeaders && typeof maybeHeaders === 'object') {
      for (const [key, value] of Object.entries(
        maybeHeaders as Record<string, unknown>,
      )) {
        const name = key.toLowerCase()
        const str = Array.isArray(value) ? String(value[0]) : String(value)
        if (name === 'content-type') headContentType = str
        else if (name === 'etag') headEtag = str
      }
    }
    return (originalWriteHead as (...a: unknown[]) => typeof res)(
      statusCode,
      ...args,
    )
  }) as typeof res.writeHead

  res.write = ((chunk: unknown, ...args: unknown[]) => {
    const encoding =
      typeof args[0] === 'string' ? (args[0] as BufferEncoding) : undefined
    captureChunk(chunk, encoding)
    return (originalWrite as (...a: unknown[]) => boolean)(chunk, ...args)
  }) as typeof res.write

  res.end = ((chunk?: unknown, ...args: unknown[]) => {
    if (typeof chunk !== 'function') {
      const encoding =
        typeof args[0] === 'string' ? (args[0] as BufferEncoding) : undefined
      captureChunk(chunk, encoding)
    }
    const result = (originalEnd as (...a: unknown[]) => typeof res)(
      chunk,
      ...args,
    )

    const finalStatus = headStatusCode ?? res.statusCode
    if (!overflowed && finalStatus === 200 && chunks.length > 0) {
      const contentTypeHeader = res.getHeader('content-type')
      const contentType =
        headContentType ||
        (Array.isArray(contentTypeHeader)
          ? (contentTypeHeader[0] ?? '')
          : typeof contentTypeHeader === 'string'
            ? contentTypeHeader
            : '')
      if (contentType.startsWith('image/')) {
        const body = Buffer.concat(chunks)
        const etagHeader = res.getHeader('etag')
        const etag =
          headEtag ||
          (typeof etagHeader === 'string' && etagHeader
            ? etagHeader
            : computeEtag(body))
        void writeCachedIpx(cacheDir, key, { body, contentType, etag })
      }
    }

    return result
  }) as typeof res.end
})
