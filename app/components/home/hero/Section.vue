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
      <p class="eyebrow">
        <span class="live-dot" /><span data-marpos-field="eyebrow">{{
          data.eyebrow
        }}</span>
      </p>
      <component :is="heading">
        <span
          v-for="(line, i) in data.headline"
          :key="i"
          :data-marpos-field="`headline.${i}`"
          :class="{ 'hero-highlight': i === 2 }"
          >{{ line }}</span
        >
      </component>
      <p class="hero-intro" data-marpos-field="intro">{{ data.intro }}</p>
      <div class="hero-actions">
        <NuxtLink class="button button-gold" :to="data.primary.to"
          ><span data-marpos-field="primary.label">{{
            data.primary.label
          }}</span
          ><UIcon name="i-lucide-arrow-up-right" /></NuxtLink
        ><NuxtLink class="text-link" :to="data.secondary.to"
          ><span data-marpos-field="secondary.label">{{
            data.secondary.label
          }}</span
          ><UIcon name="i-lucide-arrow-right"
        /></NuxtLink>
      </div>
    </div>
    <div class="hero-photo-wrap" data-reveal>
      <div class="hero-photo">
        <PlacementPhoto
          data-marpos-field="src"
          :photo="data"
          default-display="Vul het kader"
          :loading="hasConcert ? 'lazy' : 'eager'"
          :fetchpriority="hasConcert ? 'auto' : 'high'"
        />
      </div>
    </div>
  </section>
</template>
