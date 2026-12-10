<script setup lang="ts">
const homepage = ref<HTMLElement | null>(null)
const motionPaused = ref(false)
let revealObserver: IntersectionObserver | undefined

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('is-revealed')
        revealObserver?.unobserve(entry.target)
      }
    },
    { threshold: 0.12 },
  )
  homepage.value?.querySelectorAll('[data-reveal]').forEach((element) => {
    // SSR already displays these elements. Replaying an entrance on hydration
    // would make visible content disappear and then fade back in.
    const bounds = element.getBoundingClientRect()
    if (bounds.top >= window.innerHeight || bounds.bottom <= 0) {
      revealObserver?.observe(element)
    }
  })
})
onBeforeUnmount(() => revealObserver?.disconnect())

const { data: home } = await useAsyncData('home', () =>
  queryCollection('home').first(),
)
const route = useRoute()
const previewTime = computed(() => {
  const value = import.meta.dev ? route.query.effectiveAt : undefined
  const time = typeof value === 'string' ? Date.parse(value) : NaN
  return Number.isFinite(time) ? time : undefined
})
const clock = useState('home-section-clock', () => Date.now())
const sections = computed(() =>
  visibleHomeSections(
    home.value?.sections ?? [],
    previewTime.value ?? clock.value,
  ),
)
let timer: ReturnType<typeof setTimeout> | undefined
function refreshClock() {
  clearTimeout(timer)
  clock.value = Date.now()
  if (previewTime.value !== undefined) return
  const next = nextHomeTransition(home.value?.sections ?? [], clock.value)
  if (Number.isFinite(next)) {
    timer = setTimeout(
      refreshClock,
      Math.min(next - clock.value, 2_147_483_647),
    )
  }
}
onMounted(() => {
  refreshClock()
  document.addEventListener('visibilitychange', refreshClock)
  watch([previewTime, () => home.value?.sections], refreshClock)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  document.removeEventListener('visibilitychange', refreshClock)
})
const firstHeading = computed(() =>
  sections.value.find((section) => section.blockId !== '@amstelgospel/strip'),
)
const feature = computed(() =>
  sections.value.find(
    (section) =>
      section.blockId === '@amstelgospel/concert' ||
      section.blockId === '@amstelgospel/press',
  ),
)
const hero = computed(() =>
  home.value?.sections.find(
    (section) => section.blockId === '@amstelgospel/hero',
  ),
)
useSeoMeta({
  title: () => feature.value?.data.title ?? home.value?.title,
  description: () => feature.value?.data.description ?? home.value?.description,
  ogTitle: () => feature.value?.data.title ?? home.value?.title,
  ogDescription: () =>
    feature.value?.data.description ?? home.value?.description,
  ogImage: () => feature.value?.data.image?.src || hero.value?.data.src,
  twitterCard: 'summary_large_image',
})
</script>
<template>
  <div
    v-if="home"
    ref="homepage"
    class="homepage"
    :class="{ 'motion-paused': motionPaused }"
  >
    <template v-for="section in sections" :key="section.id">
      <HomeConcertSection
        v-if="section.blockId === '@amstelgospel/concert'"
        :section="section"
        :heading="section.id === firstHeading?.id ? 'h1' : 'h2'"
        :motion="home.motion"
        :show-motion-toggle="section.id === feature?.id"
        v-model:paused="motionPaused"
      />
      <HomePressSection
        v-else-if="section.blockId === '@amstelgospel/press'"
        :section="section"
        :motion="home.motion"
        :show-motion-toggle="section.id === feature?.id"
        v-model:paused="motionPaused"
        :heading="section.id === firstHeading?.id ? 'h1' : 'h2'"
      />
      <HomeHeroSection
        v-else-if="section.blockId === '@amstelgospel/hero'"
        :section="section"
        :heading="section.id === firstHeading?.id ? 'h1' : 'h2'"
        :has-concert="!!feature"
      />
      <HomeStripSection
        v-else-if="section.blockId === '@amstelgospel/strip'"
        :section="section"
      />
      <HomeAboutSection
        v-else-if="section.blockId === '@amstelgospel/about'"
        :section="section"
        :heading="section.id === firstHeading?.id ? 'h1' : 'h2'"
      />
      <HomeAgendaSection
        v-else-if="section.blockId === '@amstelgospel/agenda'"
        :section="section"
        :heading="section.id === firstHeading?.id ? 'h1' : 'h2'"
      />
      <HomeJoinSection
        v-else-if="section.blockId === '@amstelgospel/join'"
        :section="section"
        :heading="section.id === firstHeading?.id ? 'h1' : 'h2'"
      />
    </template>
    <div v-if="!feature && sections.length" class="page-pad">
      <button
        class="motion-toggle motion-toggle-inline"
        type="button"
        :aria-pressed="motionPaused"
        @click="motionPaused = !motionPaused"
      >
        <span aria-hidden="true">{{ motionPaused ? '▶' : 'Ⅱ' }}</span>
        {{ motionPaused ? home.motion.play : home.motion.pause }}
      </button>
    </div>
  </div>
</template>
