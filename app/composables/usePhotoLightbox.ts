import type { MaybeRefOrGetter, Ref } from 'vue'
import type { LightboxPhoto } from '~/utils/lightbox'

interface RegisteredPhoto {
  id: number
  el: () => HTMLElement | null
  photo: () => LightboxPhoto | null
}

let nextPhotoId = 1
const registry = new Map<number, RegisteredPhoto>()

function sortByDomOrder(entries: RegisteredPhoto[]): RegisteredPhoto[] {
  return [...entries].sort((a, b) => {
    const elA = a.el()
    const elB = b.el()
    if (!elA || !elB || elA === elB) return a.id - b.id
    const position = elA.compareDocumentPosition(elB)
    if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1
    if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1
    return a.id - b.id
  })
}

export function usePhotoLightbox() {
  const isOpen = useState<boolean>('photo-lightbox-open', () => false)
  const items = useState<LightboxPhoto[]>('photo-lightbox-items', () => [])
  const currentIndex = useState<number>('photo-lightbox-index', () => 0)

  const current = computed(() => items.value[currentIndex.value])
  const hasMultiple = computed(() => items.value.length > 1)

  function openPhotos(photos: LightboxPhoto[], startIndex = 0) {
    const valid = photos.filter((photo) => Boolean(photo.src))
    if (!valid.length) return
    items.value = valid
    currentIndex.value = Math.min(Math.max(startIndex, 0), valid.length - 1)
    isOpen.value = true
  }

  function openRegistered(id: number, fallback?: LightboxPhoto) {
    const ordered = sortByDomOrder([...registry.values()])
    const resolved: Array<{ id: number; photo: LightboxPhoto }> = []
    for (const entry of ordered) {
      const element = entry.el()
      if (!element || !element.isConnected) continue
      const photo = entry.photo()
      if (!photo?.src) continue
      resolved.push({ id: entry.id, photo })
    }
    const index = resolved.findIndex((entry) => entry.id === id)
    if (index >= 0) {
      openPhotos(
        resolved.map((entry) => entry.photo),
        index,
      )
      return
    }
    if (fallback?.src) {
      openPhotos([fallback], 0)
    }
  }

  function step(direction: number) {
    if (items.value.length <= 1) return
    currentIndex.value = stepLightboxIndex(
      currentIndex.value,
      direction,
      items.value.length,
    )
  }

  function close() {
    isOpen.value = false
  }

  return {
    isOpen,
    items,
    currentIndex,
    current,
    hasMultiple,
    openPhotos,
    openRegistered,
    step,
    close,
  }
}

export function useRegisterPagePhoto(
  element: Ref<HTMLElement | null>,
  photo: MaybeRefOrGetter<LightboxPhoto | null>,
  enabled: MaybeRefOrGetter<boolean> = true,
) {
  const id = nextPhotoId++
  const { openRegistered } = usePhotoLightbox()

  function syncRegistration() {
    if (import.meta.server) return
    const currentPhoto = toValue(photo)
    if (toValue(enabled) && currentPhoto?.src) {
      registry.set(id, {
        id,
        el: () => element.value,
        photo: () => toValue(photo),
      })
    } else {
      registry.delete(id)
    }
  }

  onMounted(syncRegistration)
  watch(
    [element, () => toValue(photo), () => toValue(enabled)],
    syncRegistration,
  )
  onBeforeUnmount(() => {
    registry.delete(id)
  })

  function open() {
    if (!toValue(enabled)) return
    const currentPhoto = toValue(photo)
    if (!currentPhoto?.src) return
    syncRegistration()
    openRegistered(id, currentPhoto)
  }

  return { open }
}
