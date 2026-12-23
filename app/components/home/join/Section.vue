<script setup lang="ts">
import type { HomeSection } from '~/utils/homeSections'
const props = defineProps<{
  section: HomeSection<'@amstelgospel/join'>
  heading: 'h1' | 'h2'
}>()
const data = computed(() => props.section.data)
</script>
<template>
  <section
    :data-marpos-instance="section.id"
    :data-marpos-block-id="section.blockId"
    data-marpos-placement="section"
    class="join-banner page-pad"
  >
    <UIcon name="i-lucide-mic-vocal" class="join-mic" aria-hidden="true" />
    <div data-reveal>
      <component :is="heading" data-marpos-field="title">{{
        data.title
      }}</component>
      <p data-marpos-field="text">{{ data.text }}</p>
      <NuxtLink :to="data.link.to" class="button button-ink"
        ><span data-marpos-field="link.label">{{ data.link.label }}</span
        ><UIcon name="i-lucide-arrow-up-right"
      /></NuxtLink>
    </div>
    <span class="join-word" aria-hidden="true"
      ><template v-for="(word, index) in data.words" :key="index"
        ><br v-if="index" />{{ word }}</template
      ></span
    >
  </section>
</template>
