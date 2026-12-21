const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

export function toYouTubeEmbedUrl(src?: string): string | undefined {
  const value = src?.trim()
  if (!value) return undefined

  let url: URL
  try {
    url = new URL(value)
  } catch {
    return undefined
  }

  if (url.protocol !== 'https:') return undefined

  const host = url.hostname.toLowerCase()
  const segments = url.pathname.split('/').filter(Boolean)
  let id: string | undefined

  if (host === 'youtu.be') {
    id = segments[0]
  } else if (
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com' ||
    host === 'www.youtube-nocookie.com'
  ) {
    if (segments[0] === 'embed' && segments[1]) {
      id = segments[1]
    } else if (segments[0] === 'watch') {
      id = url.searchParams.get('v') ?? undefined
    } else if (segments[0] === 'shorts' && segments[1]) {
      id = segments[1]
    }
  }

  if (!id || !YOUTUBE_ID_PATTERN.test(id)) return undefined
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0`
}
