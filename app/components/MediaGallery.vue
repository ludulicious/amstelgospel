<script setup lang="ts">
const { copy } = await useInterfaceCopy()
const { openPhotos } = usePhotoLightbox()
const { data: data } = await useAsyncData('photos', () =>
  queryCollection('photos')
    .where('visible', '=', true)
    .order('order', 'ASC')
    .order('id', 'ASC')
    .all(),
)
// Register modal-only variants while rendering the gallery so static exports
// contain them even though the modal is initially closed.
const image = useImage()
if (import.meta.server) {
  for (const photo of data.value || []) {
    image.getSizes(photo.image.src, {
      sizes: galleryLightboxImage.sizes,
      densities: galleryLightboxImage.densities,
      modifiers: {
        format: galleryLightboxImage.format,
        quality: 80,
        fit: galleryLightboxImage.fit,
      },
    })
  }
}
const category = ref('')
const categories = computed(() => [
  { key: '', title: copy.photosAllLabel },
  ...Array.from(
    new Set((data.value || []).flatMap((photo) => photo.categories || [])),
  ).map((title) => ({ key: title, title })),
])
const photos = computed(() =>
  (data.value || []).filter(
    (p) => !category.value || p.categories?.includes(category.value),
  ),
)
function show(index: number) {
  openPhotos(
    photos.value.map((photo) => ({
      src: photo.image.src,
      alt: photo.image.alt,
      title: photo.title,
      description: photo.credit || undefined,
    })),
    index,
  )
}
</script>
<template>
  <section class="gallery-section">
    <div class="section-heading">
      <h2>{{ copy.photosTitle }}</h2>
      <span>{{ formatCopy(copy.photoCount, { count: photos.length }) }}</span>
    </div>
    <div class="filter-buttons" :aria-label="copy.photosFilterLabel">
      <UButton
        v-for="item in categories"
        :key="item.key"
        :variant="category === item.key ? 'solid' : 'outline'"
        color="neutral"
        :aria-pressed="category === item.key"
        @click="category = item.key"
        >{{ item.title }}</UButton
      >
    </div>
    <div class="photo-grid">
      <button
        v-for="(photo, index) in photos"
        :key="photo.image.src"
        type="button"
        class="gallery-photo"
        :aria-label="
          formatCopy(copy.enlargePhotoLabel, { alt: photo.image.alt })
        "
        @click="show(index)"
      >
        <NuxtImg
          format="webp"
          fit="inside"
          sizes="xs:100vw sm:50vw md:33vw lg:33vw xl:33vw"
          densities="1x 2x"
          :src="photo.thumbnail?.src || photo.image.src"
          :alt="photo.thumbnail?.alt || photo.image.alt"
          loading="lazy"
          width="800"
        /><span>{{ photo.title }} <UIcon name="i-lucide-expand" /></span>
      </button>
    </div>
  </section>
</template>
