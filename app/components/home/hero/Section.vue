<script setup lang="ts">
import type { HomeSection } from '~/utils/homeSections'
const props = defineProps<{
  section: HomeSection<'@amstelgospel/hero'>
  heading: 'h1' | 'h2'
  hasConcert: boolean
}>()
const data = computed(() => props.section.data)
</script>
<template>
  <section
    :data-marpos-instance="section.id"
    :data-marpos-block-id="section.blockId"
    data-marpos-placement="section"
    class="home-hero page-pad"
    :class="{ 'home-hero-solo': !hasConcert }"
  >
    <div class="hero-copy" data-reveal>
      <p class="eyebrow"><span class="live-dot" />{{ data.eyebrow }}</p>
      <component :is="heading">
        <span
          v-for="(line, i) in data.headline"
          :key="line"
          :class="{ 'hero-highlight': i === 2 }"
          >{{ line }}</span
        >
      </component>
      <p class="hero-intro">{{ data.intro }}</p>
      <div class="hero-actions">
        <NuxtLink class="button button-gold" :to="data.primary.to"
          >{{ data.primary.label
          }}<UIcon name="i-lucide-arrow-up-right" /></NuxtLink
        ><NuxtLink class="text-link" :to="data.secondary.to"
          >{{ data.secondary.label }}<UIcon name="i-lucide-arrow-right"
        /></NuxtLink>
      </div>
    </div>
    <div class="hero-photo-wrap" data-reveal>
      <div class="hero-photo">
        <PlacementPhoto
          :photo="data"
          default-display="Vul het kader"
          :loading="hasConcert ? 'lazy' : 'eager'"
          :fetchpriority="hasConcert ? 'auto' : 'high'"
        />
      </div>
    </div>
  </section>
</template>
