<script setup lang="ts">
import type { HomeSection } from '~/utils/homeSections'
const props = defineProps<{
  section: HomeSection<'@amstelgospel/about'>
  heading: 'h1' | 'h2'
}>()
const data = computed(() => props.section.data)
</script>
<template>
  <section
    :data-marpos-instance="section.id"
    :data-marpos-block-id="section.blockId"
    data-marpos-placement="section"
    class="intro-section page-pad"
  >
    <div class="intro-photo" data-reveal>
      <PlacementPhoto
        :photo="data.image"
        default-display="Vul het kader"
        loading="lazy"
      />
    </div>
    <div class="intro-copy" data-reveal>
      <p class="eyebrow">{{ data.eyebrow }}</p>
      <component :is="heading">{{ data.title }}</component>
      <p>{{ data.text }}</p>
      <NuxtLink class="text-link" :to="data.link.to"
        >{{ data.link.label }}<UIcon name="i-lucide-arrow-up-right"
      /></NuxtLink>
    </div>
  </section>
</template>
