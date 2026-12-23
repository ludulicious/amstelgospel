<script setup lang="ts">
import type { HomeSection } from '~/utils/homeSections'

const props = defineProps<{
  section: HomeSection<'@amstelgospel/press'>
  heading: 'h1' | 'h2'
  motion: { play: string; pause: string }
  showMotionToggle: boolean
}>()
const paused = defineModel<boolean>('paused', { required: true })
const data = computed(() => props.section.data)
const { copy } = await useInterfaceCopy()
const collage = computed(
  () => data.value.collage?.filter((photo) => photo.src).slice(0, 3) ?? [],
)

// Keep one editable Markdown field and break only at a paragraph boundary.
const copyParts = computed(() => {
  const content = data.value.content?.trim() ?? ''
  const split = collage.value.length ? content.search(/\r?\n[ \t]*\r?\n/) : -1
  return split < 0
    ? { intro: content, remainder: '' }
    : {
        intro: content.slice(0, split),
        remainder: content.slice(split).trimStart(),
      }
})

// Studio can keep the original URL in a placement after a library crop.
const { data: sources } = await useAsyncData(
  () =>
    `press-collage:${JSON.stringify(collage.value.map((photo) => photo.src))}`,
  async () => {
    const photos = collage.value
    if (!photos.length) return []

    const library = await queryCollection('photos')
      .select('id', 'title', 'credit', 'image', 'thumbnail')
      .order('id', 'ASC')
      .all()

    return photos.map(({ src }, index) => {
      const entry =
        library.find((photo) => photo.image.src === src) ??
        library.find((photo) => photo.image.originalSrc === src)
      const fullSrc = entry?.image.src || src
      const displaySrc =
        index > 0 && entry?.thumbnail?.src ? entry.thumbnail.src : fullSrc
      return {
        displaySrc,
        fullSrc,
        title: entry?.title,
        description: entry?.credit || undefined,
      }
    })
  },
)

const broadcastLink = computed(() => {
  const url = data.value.broadcastUrl?.trim()
  return url && /^https?:\/\//i.test(url) ? url : undefined
})
</script>

<template>
  <article
    :data-marpos-instance="section.id"
    :data-marpos-block-id="section.blockId"
    data-marpos-placement="section"
    class="press-release"
  >
    <header class="press-masthead page-pad">
      <div class="concert-sparkles" aria-hidden="true">
        <span
          v-for="star in 24"
          :key="star"
          class="concert-sparkle"
          :style="{
            '--star-x': `${(star * 29) % 98}%`,
            '--star-y': `${(star * 17) % 92}%`,
            '--star-size': star % 4 === 0 ? '19px' : '5px',
            '--star-delay': `${star * -0.7}s`,
          }"
        />
      </div>
      <div class="press-feature" :class="{ 'has-photos': collage.length }">
        <div class="press-headline">
          <div class="press-lead">
            <component :is="heading" data-marpos-field="title">{{
              data.title
            }}</component>
            <div
              v-if="copyParts.intro"
              data-marpos-field="content"
              class="press-intro"
            >
              <MDC :value="copyParts.intro" />
            </div>
          </div>
          <div class="press-details">
            <div
              v-if="copyParts.remainder"
              data-marpos-field="content"
              class="press-intro"
            >
              <MDC :value="copyParts.remainder" />
            </div>
            <p v-if="data.broadcastAt" class="press-airtime">
              Uitzending bij 1Amstelveen op
              <span data-marpos-field="broadcastAt">{{ data.broadcastAt }}</span
              >.
            </p>
            <div class="press-actions">
              <div class="press-watch">
                <UButton
                  :to="broadcastLink"
                  :disabled="!broadcastLink"
                  :aria-describedby="
                    broadcastLink ? undefined : `watch-pending-${section.id}`
                  "
                  trailing-icon="i-lucide-arrow-up-right"
                  class="button button-gold"
                  >{{ copy.broadcastLinkLabel }}</UButton
                >
                <small
                  v-if="!broadcastLink"
                  :id="`watch-pending-${section.id}`"
                >
                  {{ copy.broadcastLinkPending }}
                </small>
              </div>
              <UButton
                v-if="data.infoLink?.to && data.infoLink.label"
                :to="data.infoLink.to"
                variant="link"
                trailing-icon="i-lucide-arrow-right"
                class="press-info"
                ><span data-marpos-field="infoLink.label">{{
                  data.infoLink.label
                }}</span></UButton
              >
            </div>
          </div>
        </div>
        <figure v-if="collage.length" class="press-collage">
          <div class="press-prints">
            <PhotoTrigger
              v-for="(photo, index) in collage"
              :key="index"
              class="press-print"
              :data-marpos-field="`collage.${index}.src`"
              :photo="{
                src: sources?.[index]?.fullSrc || photo.src,
                alt: photo.alt,
                title: sources?.[index]?.title,
                description: sources?.[index]?.description,
              }"
            >
              <NuxtImg
                :data-marpos-field="`collage.${index}.src`"
                :src="sources?.[index]?.displaySrc || photo.src"
                :alt="photo.alt"
                width="1080"
                fit="inside"
                :sizes="
                  index === 0
                    ? 'xs:83vw sm:82vw md:660px 960:44vw lg:44vw xl:660px'
                    : 'xs:44vw sm:44vw md:350px 960:24vw lg:24vw xl:360px'
                "
                format="webp"
                class="press-print-img"
              />
            </PhotoTrigger>
          </div>
          <figcaption
            v-if="data.collageCaption"
            data-marpos-field="collageCaption"
          >
            {{ data.collageCaption }}
          </figcaption>
        </figure>
      </div>
      <UButton
        v-if="showMotionToggle"
        variant="link"
        class="motion-toggle"
        :icon="paused ? 'i-lucide-play' : 'i-lucide-pause'"
        :aria-pressed="paused"
        @click="paused = !paused"
        >{{ paused ? motion.play : motion.pause }}</UButton
      >
    </header>

    <div v-if="data.closing || data.image?.src" class="press-story page-pad">
      <div class="prose-content">
        <PlacementPhoto
          v-if="data.image?.src"
          data-marpos-field="image.src"
          :photo="data.image"
          default-display="Hele foto"
        />
        <div v-if="data.closing" data-marpos-field="closing">
          <MDC :value="data.closing" />
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
.press-release {
  background: var(--color-paper);
  color: var(--color-ink);
}
.press-masthead {
  position: relative;
  isolation: isolate;
  overflow: clip;
  padding-block: clamp(2.5rem, 5vw, 5rem) 4.5rem;
  color: var(--color-paper);
  background: var(--color-choir-green);
  border-block-end: 3px solid var(--color-accent);
}
.press-masthead .concert-sparkles {
  z-index: -1;
}
.press-feature {
  display: grid;
  align-items: center;
  gap: clamp(1.75rem, 4vw, 4rem);
  max-width: 90rem;
  margin-inline: auto;
}
.press-headline :is(h1, h2) {
  max-width: 19ch;
  font-size: clamp(2.6rem, 5.4vw, 5.6rem);
  line-height: 1;
  text-wrap: balance;
}
.press-intro {
  max-width: 64ch;
  margin-block-start: var(--space-5);
  font-size: clamp(1rem, 1.3vw, 1.125rem);
}
.press-details .press-intro,
.press-intro :deep(p + p) {
  margin-block-start: 1em;
}
.press-airtime {
  margin-block-start: var(--space-3);
}
.press-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-4) var(--space-6);
  margin-block-start: var(--space-8);
}
.press-watch {
  display: grid;
  justify-items: start;
  gap: var(--space-2);
}
.press-watch small {
  color: var(--color-gold-light);
}
.press-watch .button:disabled {
  opacity: 0.8;
}
.press-watch .button:disabled::after {
  animation: none;
}
.press-info {
  min-height: 52px;
  color: var(--color-paper);
  text-decoration: underline;
  text-underline-offset: 0.25em;
}
.press-release .button {
  max-width: 100%;
  white-space: normal;
  text-decoration: none;
}
.press-collage {
  width: min(100%, 46rem);
  justify-self: center;
}
.press-prints {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  padding: 2% 2.5%;
}
.press-print {
  width: 100%;
  height: auto;
  border: clamp(3px, 0.4vw, 6px) solid var(--color-paper);
  box-shadow: 0 4px 12px rgb(0 0 0 / 24%);
}
.press-print:hover,
.press-print:focus-visible {
  z-index: 2;
}
.press-print-img {
  display: block;
  width: 100%;
  aspect-ratio: auto 4 / 3;
  height: auto;
}
.press-print:first-child {
  grid-column: 1 / -1;
  width: 94%;
  justify-self: center;
  transform: rotate(-3deg);
}
.press-print:first-child .press-print-img {
  aspect-ratio: auto 16 / 9;
}
.press-print:nth-child(2) {
  margin-block-start: -8%;
  transform: rotate(-4deg);
}
.press-print:nth-child(3) {
  margin-block-start: -5%;
  transform: rotate(4deg);
}
.press-print:nth-child(2):last-child {
  grid-column: 1 / -1;
  width: 54%;
  justify-self: end;
  transform: rotate(4deg);
}
.press-collage figcaption {
  margin-block-start: var(--space-4);
  text-align: center;
  color: var(--color-gold-light);
  font-size: 0.8rem;
}
.press-masthead .motion-toggle {
  background: transparent;
}
.press-story {
  padding-block: clamp(2rem, 5vw, 4rem);
}
.press-story .prose-content {
  margin-inline: auto;
}
.press-story img {
  margin-block: var(--space-6);
}
@media (width < 60rem) {
  .press-feature.has-photos .press-headline {
    display: contents;
  }
  .press-feature.has-photos .press-details {
    order: 1;
  }
  .press-feature.has-photos .press-details > :first-child {
    margin-block-start: 0;
  }
}
@media (min-width: 60rem) {
  .press-feature.has-photos {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr);
  }
}
</style>
