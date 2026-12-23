<script setup lang="ts">
import type { HomeSection } from '~/utils/homeSections'
const props = defineProps<{
  section: HomeSection<'@amstelgospel/concert'>
  heading: 'h1' | 'h2'
  motion: { play: string; pause: string }
  showMotionToggle: boolean
}>()
const data = computed(() => props.section.data)
const motionPaused = defineModel<boolean>('paused', { required: true })
const aftermovieOpen = ref(false)
const { copy } = await useInterfaceCopy()
const { data: aftermovie } = await useAsyncData('home-aftermovie', () =>
  queryCollection('videos').where('youtubeId', '=', '8BetgX2Dhu8').first(),
)
const eventPath = computed(
  () => props.section.data.link.to.split(/[?#]/)[0] || '',
)
const { data: concertEvent } = await useAsyncData(
  () => 'home-concert-event:' + eventPath.value,
  () =>
    eventPath.value.startsWith('/agenda/')
      ? queryCollection('events').path(eventPath.value).first()
      : Promise.resolve(null),
)
const hasConcertTickets = computed(
  () =>
    !!concertEvent.value?.ticketUrl && concertEvent.value.access === 'public',
)
</script>
<template>
  <section
    :data-marpos-instance="section.id"
    :data-marpos-block-id="section.blockId"
    data-marpos-placement="section"
    class="concert-feature page-pad"
  >
    <div class="concert-sparkles" aria-hidden="true">
      <span
        v-for="star in 32"
        :key="star"
        class="concert-sparkle"
        :style="{
          '--star-x': `${(star * 29) % 98}%`,
          '--star-y': `${(star * 17) % 92}%`,
          '--star-size': `${star % 4 === 0 ? 26 : star % 3 === 0 ? 12 : 4}px`,
          '--star-delay': `${star * -0.7}s`,
        }"
      />
    </div>
    <div class="concert-copy" data-reveal>
      <p class="eyebrow" data-marpos-field="eyebrow">{{ data.eyebrow }}</p>
      <component :is="heading" data-marpos-field="title" :aria-label="data.title">
        <span
          v-for="(word, index) in data.title.split(' ')"
          :key="index"
          class="entrance-word"
          aria-hidden="true"
          :style="{ '--word-delay': `${index * 110}ms` }"
          >{{ word }}</span
        >
      </component>
      <div data-marpos-field="content">
        <MDC :value="data.content" class="concert-content" />
      </div>
      <div class="concert-actions">
        <a
          v-if="hasConcertTickets"
          :href="concertEvent?.ticketUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="button button-gold"
          >{{ copy.ticketLink }}<UIcon name="i-lucide-arrow-up-right"
        /></a>
      </div>
    </div>
    <div class="concert-photo">
      <component
        :is="aftermovie ? 'button' : 'div'"
        :type="aftermovie ? 'button' : undefined"
        :aria-label="aftermovie ? 'Bekijk de aftermovie van 2025' : undefined"
        data-marpos-field="image.src"
        class="concert-photo-viewport"
        :class="{ 'concert-photo-play': aftermovie }"
        @click="aftermovie && (aftermovieOpen = true)"
      >
        <PlacementPhoto
          data-marpos-field="image.src"
          :photo="data.image"
          :lightbox="!aftermovie"
          default-display="Vul het kader"
          fetchpriority="high"
        />
        <span v-if="aftermovie" class="concert-play-icon" aria-hidden="true">
          <UIcon name="i-lucide-play" />
        </span>
      </component>
      <p v-if="aftermovie" class="concert-photo-caption">
        Proef de sfeer van onze kerstconcerten in 2025
      </p>
    </div>
    <button
      v-if="showMotionToggle"
      class="motion-toggle"
      type="button"
      :aria-pressed="motionPaused"
      @click="motionPaused = !motionPaused"
    >
      <span aria-hidden="true">{{ motionPaused ? '▶' : 'Ⅱ' }}</span>
      {{ motionPaused ? motion.play : motion.pause }}
    </button>
  </section>
  <UModal
    v-model:open="aftermovieOpen"
    title="Aftermovie 2025"
    :description="copy.youtubeNotice"
    :ui="{ content: 'max-w-5xl' }"
  >
    <template #body>
      <iframe
        v-if="aftermovieOpen && aftermovie"
        :src="`https://www.youtube-nocookie.com/embed/${aftermovie.youtubeId}?autoplay=1&rel=0`"
        title="Amstel Gospel Choir — aftermovie 2025"
        class="aftermovie-video"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowfullscreen
        referrerpolicy="strict-origin-when-cross-origin"
      />
    </template>
  </UModal>
</template>
