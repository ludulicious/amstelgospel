export interface SelectedPhoto {
  src: string
  alt?: string
}

export interface LibraryPhotoEntry {
  title?: string
  credit?: string
  image: {
    src: string
    alt?: string
    originalSrc?: string
  }
  thumbnail?: {
    src: string
    alt?: string
  }
}

export interface ResolvedEventPhoto {
  displaySrc: string
  fullSrc: string
  alt: string
  title?: string
  credit?: string
}

export function resolveLibraryPhotos(
  selected: SelectedPhoto[] = [],
  library: LibraryPhotoEntry[] = [],
  options: { fullFirst?: boolean } = {},
): ResolvedEventPhoto[] {
  const valid = selected.filter((photo) => Boolean(photo?.src?.trim()))
  return valid.map((photo, index) => {
    const src = photo.src.trim()
    const entry =
      library.find((item) => item.image.src === src) ??
      library.find((item) => item.image.originalSrc === src)
    const fullSrc = entry?.image.src || src
    const useFull = Boolean(options.fullFirst && index === 0)
    const displaySrc =
      !useFull && entry?.thumbnail?.src ? entry.thumbnail.src : fullSrc
    const alt =
      photo.alt?.trim() ||
      entry?.image.alt?.trim() ||
      entry?.title?.trim() ||
      ''
    const title = photo.alt?.trim() || entry?.title?.trim() || undefined
    const credit = entry?.credit?.trim() || undefined

    return {
      displaySrc,
      fullSrc,
      alt,
      title,
      credit,
    }
  })
}
