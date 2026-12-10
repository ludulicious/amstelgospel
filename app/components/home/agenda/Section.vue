<script setup lang="ts">
import type { HomeSection } from '~/utils/homeSections'
const props = defineProps<{
  section: HomeSection<'@amstelgospel/agenda'>
  heading: 'h1' | 'h2'
}>()
const data = computed(() => props.section.data)
</script>
<template>
  <section
    :data-marpos-instance="section.id"
    :data-marpos-block-id="section.blockId"
    data-marpos-placement="section"
    class="agenda-section page-pad"
  >
    <div class="section-heading" data-reveal>
      <component :is="heading">{{ data.title }}</component>
      <NuxtLink :to="data.link.to" class="text-link"
        >{{ data.link.label }}<UIcon name="i-lucide-arrow-right"
      /></NuxtLink>
    </div>
    <EventList
      :limit="3"
      :public-label="data.publicLabel"
      :private-label="data.privateLabel"
      :empty-text="data.emptyText"
    />
  </section>
</template>
