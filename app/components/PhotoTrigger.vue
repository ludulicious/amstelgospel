<script setup lang="ts">
import type { LightboxPhoto } from '~/utils/lightbox'

const props = withDefaults(
  defineProps<{
    photo: LightboxPhoto
    enabled?: boolean
  }>(),
  { enabled: true },
)

const { copy } = await useInterfaceCopy()
const triggerEl = ref<HTMLElement | null>(null)
const { open } = useRegisterPagePhoto(
  triggerEl,
  () => props.photo,
  () => props.enabled,
)

const image = useImage()
if (
  import.meta.server &&
  import.meta.prerender &&
  props.enabled &&
  props.photo.src
) {
  image.getSizes(props.photo.src, {
    sizes: galleryLightboxImage.sizes,
    densities: galleryLightboxImage.densities,
    modifiers: {
      format: galleryLightboxImage.format,
      quality: 80,
      fit: galleryLightboxImage.fit,
    },
  })
}

const ariaLabel = computed(() =>
  formatCopy(copy.enlargePhotoLabel, {
    alt: props.photo.title || props.photo.alt || copy.photosTitle,
  }),
)
</script>

<template>
  <button
    ref="triggerEl"
    type="button"
    class="photo-trigger"
    :aria-label="ariaLabel"
    @click="open"
  >
    <slot />
    <span class="photo-trigger-badge" aria-hidden="true">
      <UIcon name="i-lucide-expand" />
    </span>
  </button>
</template>
