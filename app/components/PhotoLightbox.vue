<script setup lang="ts">
const { copy } = await useInterfaceCopy()
const route = useRoute()
const { isOpen, items, currentIndex, current, hasMultiple, step, close } =
  usePhotoLightbox()

watch(
  () => route.fullPath,
  () => close(),
)

const modalTitle = computed(
  () => current.value?.title || current.value?.alt || copy.photosTitle,
)

const modalDescription = computed(() => {
  if (!current.value) return copy.footerEyebrow
  if (current.value.description) return current.value.description
  if (
    current.value.title &&
    current.value.alt &&
    current.value.alt !== current.value.title
  ) {
    return current.value.alt
  }
  return copy.footerEyebrow
})

function handleKeydown(event: KeyboardEvent) {
  if (!isOpen.value || !hasMultiple.value) return
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    step(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    step(1)
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('orientationchange', resetSwipe)
  window.addEventListener('resize', resetSwipe)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('orientationchange', resetSwipe)
  window.removeEventListener('resize', resetSwipe)
})

let touchStartX = 0
let touchStartY = 0
let touchStartTime = 0
let swipeActive = false
let swipeLocked: 'horizontal' | 'vertical' | null = null
const dragOffset = ref(0)
const isDragging = ref(false)
const isImageLoading = ref(false)
const stageEl = ref<HTMLElement | null>(null)

function syncImageLoaded() {
  const img = stageEl.value?.querySelector('img')
  if (img?.complete && img.naturalWidth > 0) {
    isImageLoading.value = false
  }
}

watch(
  [isOpen, () => current.value?.src],
  async ([open, src]) => {
    isImageLoading.value = Boolean(open && src)
    if (!open || !src) return
    await nextTick()
    syncImageLoaded()
  },
  { immediate: true },
)

function onImageDone() {
  isImageLoading.value = false
}

function onTouchStart(event: TouchEvent) {
  if (!hasMultiple.value || event.touches.length !== 1) {
    resetSwipe()
    return
  }
  const touch = event.touches[0]
  if (!touch) return
  touchStartX = touch.clientX
  touchStartY = touch.clientY
  touchStartTime = Date.now()
  swipeActive = true
  swipeLocked = null
  dragOffset.value = 0
  isDragging.value = false
}

function onTouchMove(event: TouchEvent) {
  if (!swipeActive || event.touches.length !== 1) {
    resetSwipe()
    return
  }
  const touch = event.touches[0]
  if (!touch) return
  const dx = touch.clientX - touchStartX
  const dy = touch.clientY - touchStartY

  if (swipeLocked === null) {
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
    swipeLocked = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'horizontal' : 'vertical'
  }

  if (swipeLocked === 'horizontal') {
    isDragging.value = true
    dragOffset.value = Math.max(-140, Math.min(140, dx))
  }
}

function onTouchEnd(event: TouchEvent) {
  if (!swipeActive) return
  const touch = event.changedTouches[0]
  if (touch && swipeLocked !== 'vertical') {
    const dx = touch.clientX - touchStartX
    const dy = touch.clientY - touchStartY
    const direction = resolveSwipeDirection(dx, dy, Date.now() - touchStartTime)
    if (direction !== 0) {
      step(direction)
    }
  }
  resetSwipe()
}

function resetSwipe() {
  swipeActive = false
  swipeLocked = null
  isDragging.value = false
  dragOffset.value = 0
}
</script>

<template>
  <UModal
    v-if="isOpen"
    v-model:open="isOpen"
    :title="modalTitle"
    :description="modalDescription"
    :ui="{
      content: 'lightbox-modal-content max-w-5xl h-[calc(100dvh-2rem)]',
      header: 'lightbox-modal-header shrink-0',
      title: 'gallery-modal-title',
      description: 'lightbox-modal-description',
      close: 'lightbox-modal-close',
      body: 'lightbox-modal-body flex-1 min-h-0 overflow-hidden flex flex-col',
    }"
  >
    <template #body>
      <div
        class="lightbox"
        :class="{ 'lightbox-swipeable': hasMultiple }"
        @touchstart.passive="onTouchStart"
        @touchmove.passive="onTouchMove"
        @touchend="onTouchEnd"
        @touchcancel="resetSwipe"
      >
        <div
          ref="stageEl"
          class="lightbox-stage"
          :class="{ 'is-dragging': isDragging }"
          :style="
            dragOffset
              ? { transform: `translateX(${dragOffset}px)` }
              : undefined
          "
        >
          <span
            v-if="isImageLoading"
            class="lightbox-loader"
            role="status"
            aria-label="Foto laden"
          />
          <NuxtImg
            v-if="current"
            :key="current.src"
            v-bind="galleryLightboxImage"
            :src="current.src"
            :alt="current.alt"
            :class="{ 'is-loading': isImageLoading }"
            draggable="false"
            @load="onImageDone"
            @error="onImageDone"
          />
        </div>
        <div v-if="hasMultiple" class="lightbox-controls">
          <UButton
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="outline"
            class="lightbox-nav-prev"
            :aria-label="copy.previousPhotoLabel"
            @click="step(-1)"
          />
          <span class="lightbox-counter"
            >{{ currentIndex + 1 }} / {{ items.length }}</span
          >
          <UButton
            icon="i-lucide-arrow-right"
            color="neutral"
            variant="outline"
            class="lightbox-nav-next"
            :aria-label="copy.nextPhotoLabel"
            @click="step(1)"
          />
        </div>
      </div>
    </template>
  </UModal>
</template>
