<script setup lang="ts">
const { copy } = await useInterfaceCopy()
definePageMeta({ key: (route) => route.path.replace(/\/+$/, '') || '/' })
const route = useRoute()
const contentPath = route.path.replace(/\/+$/, '') || '/'
const { data: event } = await useAsyncData(`event-${contentPath}`, () =>
  queryCollection('events').path(contentPath).first(),
)
if (!event.value)
  throw createError({
    statusCode: 404,
    statusMessage: 'Dit concert is er niet',
  })
const { data: site } = await useChoir()
const { effectiveDate } = useEffectiveTime()

const schedule = computed(() => groupedEventSchedule(event.value?.schedule))
const isPast = computed(() =>
  isEventPast(event.value?.schedule, effectiveDate.value),
)
const recap = computed(() => event.value?.recap)
const selectedRecapPhotos = computed(
  () =>
    recap.value?.photos?.filter((photo) => Boolean(photo?.src?.trim())) ?? [],
)
const { data: resolvedRecapPhotos } = await useAsyncData(
  () =>
    `event-recap-photos:${contentPath}:${JSON.stringify(selectedRecapPhotos.value.map((photo) => photo.src))}`,
  async () => {
    if (!selectedRecapPhotos.value.length) return []

    const library = await queryCollection('photos')
      .select('id', 'title', 'credit', 'image', 'thumbnail')
      .order('id', 'ASC')
      .all()

    return resolveLibraryPhotos(selectedRecapPhotos.value, library, {
      fullFirst: selectedRecapPhotos.value.length === 3,
    })
  },
)
const recapPhotos = computed(() => resolvedRecapPhotos.value ?? [])

const heading = computed(() =>
  isPast.value
    ? recap.value?.title?.trim() ||
      event.value?.tagline ||
      event.value?.title ||
      ''
    : event.value?.tagline || event.value?.title || '',
)
const accessLabel = computed(() =>
  event.value?.access === 'private'
    ? copy.eventPrivateLabel
    : copy.eventPublicLabel,
)
const placeSummary = computed(() =>
  eventPlaceLines(event.value?.location, event.value?.city).join(' · '),
)
const backLink = computed(() =>
  import.meta.dev && typeof route.query.effectiveAt === 'string'
    ? { path: '/agenda', query: { effectiveAt: route.query.effectiveAt } }
    : '/agenda',
)
const recapHeroPhoto = computed(() => {
  const firstRecapPhoto = recap.value?.photos?.find((photo) =>
    Boolean(photo?.src?.trim()),
  )
  if (event.value?.image?.src) return event.value.image
  if (firstRecapPhoto?.src) {
    return {
      src: firstRecapPhoto.src,
      alt: firstRecapPhoto.alt || event.value?.title || '',
      weergave: 'Hele foto' as const,
    }
  }
  return undefined
})
const activeVideoSrc = computed(() =>
  isPast.value
    ? recap.value?.video?.src?.trim() || ''
    : event.value?.video?.src?.trim() || '',
)
const activeYouTubeEmbed = computed(() =>
  toYouTubeEmbedUrl(activeVideoSrc.value),
)
const hasHeroMedia = computed(() =>
  Boolean(
    activeVideoSrc.value ||
    (isPast.value ? recapHeroPhoto.value?.src : event.value?.image?.src),
  ),
)

useSeoMeta({
  title: () =>
    isPast.value
      ? recap.value?.title?.trim() || event.value?.title
      : event.value?.title,
  description: () =>
    isPast.value
      ? recap.value?.summary?.trim() || event.value?.description
      : event.value?.description,
  ogTitle: () =>
    isPast.value
      ? recap.value?.title?.trim() || event.value?.title
      : event.value?.title,
  ogImage: () =>
    (isPast.value ? recapHeroPhoto.value?.src : event.value?.image?.src) ||
    event.value?.image?.src,
})
</script>
<template>
  <article v-if="event" :class="{ 'event-page-past': isPast }">
    <header
      class="inner-hero event-hero page-pad"
      :class="{
        'event-hero-past': isPast,
        'inner-hero-image': hasHeroMedia,
      }"
    >
      <div>
        <NuxtLink
          v-if="route.query.from !== 'home'"
          :to="backLink"
          class="text-link back-link"
          ><UIcon name="i-lucide-arrow-left" />{{
            copy.eventBackLink
          }}</NuxtLink
        >
        <p v-if="isPast" class="eyebrow event-hero-eyebrow-past">
          <span class="event-recap-badge">{{ copy.eventRecapEyebrow }}</span>
          <span>{{ accessLabel }}</span>
        </p>
        <p v-else class="eyebrow">{{ accessLabel }}</p>
        <h1
          :data-marpos-field="
            isPast && recap?.title?.trim()
              ? 'recap.title'
              : event.tagline
                ? 'tagline'
                : 'title'
          "
        >
          {{ heading }}
        </h1>
        <p
          v-if="isPast && recap?.summary?.trim()"
          class="event-recap-summary"
          data-marpos-field="recap.summary"
        >
          {{ recap.summary }}
        </p>
        <div v-if="isPast" class="event-past-meta">
          <p v-if="placeSummary" class="event-meta-place">
            <UIcon name="i-lucide-map-pin" />
            <span>{{ placeSummary }}</span>
          </p>
          <ul class="event-schedule event-schedule-past">
            <li v-for="(slot, index) in schedule" :key="index">
              <UIcon name="i-lucide-calendar-days" />
              <time :datetime="slot.date"
                >{{ eventDateLabel(slot.date) }} · {{ slot.time }}</time
              >
            </li>
          </ul>
        </div>
        <template v-else>
          <p data-marpos-field="city">{{ event.city }}</p>
          <ul class="event-schedule">
            <li v-for="(slot, index) in schedule" :key="index">
              <time :datetime="slot.date"
                >{{ eventDateLabel(slot.date) }} · {{ slot.time }}</time
              >
            </li>
          </ul>
          <a
            v-if="event.ticketUrl && event.access === 'public'"
            :href="event.ticketUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="button button-gold event-ticket-button"
            >{{ copy.ticketLink }}<UIcon name="i-lucide-arrow-up-right"
          /></a>
        </template>
      </div>
      <iframe
        v-if="activeYouTubeEmbed"
        :src="activeYouTubeEmbed"
        :title="heading"
        class="event-video"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowfullscreen
        referrerpolicy="strict-origin-when-cross-origin"
      />
      <video
        v-else-if="activeVideoSrc"
        :src="activeVideoSrc"
        :aria-label="heading"
        class="event-video"
        controls
        playsinline
        preload="metadata"
      />
      <PlacementPhoto
        v-else-if="isPast && recapHeroPhoto?.src"
        :data-marpos-field="event.image?.src ? 'image.src' : 'recap.photos.0.src'"
        :photo="recapHeroPhoto"
        fetchpriority="high"
      />
      <PlacementPhoto
        v-else-if="event.image?.src"
        data-marpos-field="image.src"
        :photo="event.image"
        fetchpriority="high"
      />
    </header>
    <EventRecapSection
      v-if="isPast"
      :event="event"
      :schedule="schedule"
      :photos="recapPhotos"
      :copy="copy"
    />
    <div v-else class="page-content page-pad content-columns">
      <div data-marpos-placement="story" class="story-region">
        <ContentRenderer :value="event" class="prose-content" />
      </div>
      <aside class="practical-box">
        <h2>{{ copy.eventPracticalTitle }}</h2>
        <dl>
          <div>
            <dt>{{ copy.eventWhenLabel }}</dt>
            <dd>
              <ul class="event-schedule">
                <li v-for="(slot, index) in schedule" :key="index">
                  <time :datetime="slot.date"
                    >{{ eventDateLabel(slot.date) }} · {{ slot.time }}</time
                  >
                </li>
              </ul>
            </dd>
          </div>
          <div>
            <dt>{{ copy.eventWhereLabel }}</dt>
            <dd>
              <span data-marpos-field="location">{{ event.location }}</span
              ><br /><span data-marpos-field="city">{{ event.city }}</span>
            </dd>
          </div>
        </dl>
        <p class="notice" data-marpos-field="ticketStatus">
          {{ event.ticketStatus }}
        </p>
        <a
          v-if="event.ticketUrl && event.access === 'public'"
          :href="event.ticketUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="button button-ink"
          >{{ copy.ticketLink }}<UIcon name="i-lucide-arrow-up-right" /></a
        ><a
          v-else-if="event.access === 'public'"
          :href="`mailto:${site?.email}?subject=${encodeURIComponent(formatCopy(copy.questionSubject, { title: event.title }))}`"
          class="text-link"
          >{{ copy.questionLink }}<UIcon name="i-lucide-mail"
        /></a>
      </aside>
    </div>
  </article>
</template>
