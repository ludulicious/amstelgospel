<script setup lang="ts">
import type { Collections } from '@nuxt/content'
import type { EventSlot } from '~/utils/eventSchedule'
import type { ResolvedEventPhoto } from '~/utils/photoLibrary'

const props = defineProps<{
  event: Collections['events']
  schedule: EventSlot[]
  photos: ResolvedEventPhoto[]
  copy: Collections['site']['copy']
}>()

const route = useRoute()

const recap = computed(() => props.event.recap)
const reportMarkdown = computed(() => recap.value?.report?.trim() || '')
const hasEventBody = computed(() =>
  Boolean(props.event.body?.value && props.event.body.value.length > 0),
)
const hasStory = computed(() =>
  Boolean(reportMarkdown.value || hasEventBody.value),
)
const photosHeading = computed(
  () => recap.value?.photosTitle?.trim() || props.copy.eventRecapPhotosTitle,
)
const photosCaption = computed(() => recap.value?.photosCaption?.trim() || '')

const placeLines = computed(() =>
  eventPlaceLines(props.event.location, props.event.city),
)

const agendaLink = computed(() =>
  import.meta.dev && typeof route.query.effectiveAt === 'string'
    ? { path: '/agenda', query: { effectiveAt: route.query.effectiveAt } }
    : '/agenda',
)
</script>

<template>
  <section class="event-recap page-content page-pad">
    <div class="event-recap-body" :class="{ 'is-archive-only': !hasStory }">
      <div v-if="hasStory" class="event-recap-story">
        <p class="eyebrow event-recap-eyebrow">
          {{ copy.eventRecapReportEyebrow }}
        </p>
        <div
          v-if="reportMarkdown"
          data-marpos-field="recap.report"
          class="prose-content"
        >
          <MDC :value="reportMarkdown" />
        </div>
        <div v-else data-marpos-placement="story" class="story-region">
          <ContentRenderer :value="event" class="prose-content" />
        </div>
      </div>

      <aside class="event-archive-card">
        <p class="eyebrow">{{ copy.eventRecapEyebrow }}</p>
        <h2>{{ copy.eventArchiveTitle }}</h2>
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
          <div v-if="placeLines.length">
            <dt>{{ copy.eventWhereLabel }}</dt>
            <dd>
              <template v-for="(line, index) in placeLines" :key="index">
                <br v-if="index > 0" />
                {{ line }}
              </template>
            </dd>
          </div>
        </dl>
        <p class="notice">{{ copy.eventEndedNotice }}</p>
        <div class="event-archive-links">
          <NuxtLink :to="agendaLink" class="text-link">
            {{ copy.eventMoreEventsLink }}
            <UIcon name="i-lucide-arrow-right" />
          </NuxtLink>
          <NuxtLink to="/kijk-en-luister" class="text-link">
            {{ copy.eventMoreMediaLink }}
            <UIcon name="i-lucide-images" />
          </NuxtLink>
        </div>
      </aside>
    </div>

    <section
      v-if="photos.length"
      class="event-recap-gallery"
      :aria-label="photosHeading"
    >
      <div class="section-heading event-recap-gallery-heading">
        <div>
          <p class="eyebrow">{{ copy.eventRecapEyebrow }}</p>
          <h2 data-marpos-field="recap.photosTitle">{{ photosHeading }}</h2>
        </div>
        <span>{{ formatCopy(copy.photoCount, { count: photos.length }) }}</span>
      </div>
      <p
        v-if="photosCaption"
        class="event-recap-caption"
        data-marpos-field="recap.photosCaption"
      >
        {{ photosCaption }}
      </p>
      <div
        class="event-recap-photo-grid"
        :class="{
          'is-single': photos.length === 1,
          'is-pair': photos.length === 2,
          'is-trio': photos.length === 3,
        }"
      >
        <figure
          v-for="(photo, index) in photos"
          :key="`${photo.fullSrc}-${index}`"
          class="event-recap-photo-card"
        >
          <PhotoTrigger
            class="event-recap-photo-trigger"
            :data-marpos-field="`recap.photos.${index}.src`"
            :photo="{
              src: photo.fullSrc,
              alt: photo.alt,
              title: photo.title,
              description: photo.credit,
            }"
          >
            <NuxtImg
              :data-marpos-field="`recap.photos.${index}.src`"
              :src="photo.displaySrc"
              :alt="photo.alt"
              format="webp"
              fit="inside"
              width="960"
              :sizes="
                photos.length === 1
                  ? 'xs:100vw sm:100vw md:768px lg:900px xl:900px'
                  : photos.length === 3 && index === 0
                    ? 'xs:100vw sm:100vw md:66vw lg:66vw xl:900px'
                    : 'xs:100vw sm:50vw md:33vw lg:33vw xl:480px'
              "
              densities="1x 2x"
              loading="lazy"
              class="event-recap-photo-img"
            />
          </PhotoTrigger>
          <figcaption
            v-if="photo.title || photo.credit"
            class="event-recap-photo-meta"
          >
            <span v-if="photo.title" class="event-recap-photo-title">{{
              photo.title
            }}</span>
            <span v-if="photo.credit" class="event-recap-photo-credit">{{
              photo.credit
            }}</span>
          </figcaption>
        </figure>
      </div>
    </section>
  </section>
</template>

<style scoped>
.event-recap {
  display: grid;
  gap: var(--space-16);
}
.event-recap-body {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 0.95fr);
  gap: var(--space-16);
  align-items: start;
}
.event-recap-body.is-archive-only {
  grid-template-columns: minmax(0, 40rem);
}
.event-recap-eyebrow {
  color: var(--color-choir-green);
  margin-bottom: var(--space-4);
}
.event-archive-card {
  padding: var(--space-10);
  background: #f2ebd0;
  border-top: 3px solid var(--color-accent);
}
.event-archive-card .eyebrow {
  color: var(--color-choir-green);
}
.event-archive-card h2 {
  font-size: 42px;
  margin: var(--space-2) 0 var(--space-6);
}
.event-archive-card dl > div {
  margin-bottom: var(--space-5);
}
.event-archive-links {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-1);
  margin-top: var(--space-5);
}
.event-recap-gallery {
  padding-top: var(--space-12);
  border-top: 1px solid var(--color-rule);
}
.event-recap-gallery-heading {
  align-items: flex-end;
  margin-bottom: var(--space-6);
}
.event-recap-gallery-heading .eyebrow {
  color: var(--color-choir-green);
  margin-bottom: var(--space-2);
}
.event-recap-caption {
  max-width: 60ch;
  margin-bottom: var(--space-8);
  color: var(--color-muted);
  font-size: 14px;
}
.event-recap-photo-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-8) var(--space-6);
}
.event-recap-photo-grid.is-single {
  grid-template-columns: minmax(0, 1fr);
  max-width: 52rem;
}
.event-recap-photo-grid.is-pair {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.event-recap-photo-grid.is-trio {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.event-recap-photo-grid.is-trio .event-recap-photo-card:first-child {
  grid-column: 1 / -1;
}
.event-recap-photo-grid.is-trio
  .event-recap-photo-card:first-child
  .event-recap-photo-img {
  aspect-ratio: 16 / 9;
}
.event-recap-photo-card {
  margin: 0;
  display: flex;
  flex-direction: column;
}
.event-recap-photo-trigger {
  width: 100%;
  overflow: clip;
  background: var(--color-ink);
}
.event-recap-photo-img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  transition: transform 320ms var(--ease-out);
}
.event-recap-photo-trigger:hover .event-recap-photo-img,
.event-recap-photo-trigger:focus-visible .event-recap-photo-img {
  transform: scale(1.02);
}
.event-recap-photo-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-1) var(--space-3);
  margin-top: var(--space-3);
  font-size: 13px;
  line-height: 1.4;
}
.event-recap-photo-title {
  font-weight: 600;
}
.event-recap-photo-credit {
  color: var(--color-muted);
}
@media (max-width: 1100px) {
  .event-recap-body {
    gap: var(--space-10);
  }
}
@media (max-width: 850px) {
  .event-recap-body {
    grid-template-columns: minmax(0, 1fr);
  }
  .event-archive-card {
    max-width: 640px;
  }
  .event-recap-photo-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 600px) {
  .event-recap {
    gap: var(--space-12);
  }
  .event-archive-card {
    padding: var(--space-6);
  }
  .event-archive-card h2 {
    font-size: clamp(32px, 9vw, 44px);
  }
  .event-recap-gallery {
    padding-top: var(--space-10);
  }
  .event-recap-photo-grid,
  .event-recap-photo-grid.is-pair,
  .event-recap-photo-grid.is-trio {
    grid-template-columns: minmax(0, 1fr);
  }
  .event-recap-photo-grid.is-trio
    .event-recap-photo-card:first-child
    .event-recap-photo-img {
    aspect-ratio: 4 / 3;
  }
}
@media (prefers-reduced-motion: reduce) {
  .event-recap-photo-img {
    transition: none;
  }
  .event-recap-photo-trigger:hover .event-recap-photo-img,
  .event-recap-photo-trigger:focus-visible .event-recap-photo-img {
    transform: none;
  }
}
</style>
