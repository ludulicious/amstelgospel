<script setup lang="ts">
import type { HomeSection } from '~/utils/homeSections'
const props = defineProps<{ section: HomeSection<'@amstelgospel/strip'> }>()
const data = computed(() => props.section.data)
</script>
<template>
  <div
    :data-marpos-instance="section.id"
    :data-marpos-block-id="section.blockId"
    data-marpos-placement="section"
    class="music-strip"
    :aria-label="data.label"
  >
    <div class="music-track">
      <div
        v-for="copy in 2"
        :key="copy"
        class="music-track-group"
        :aria-hidden="copy === 2 ? true : undefined"
      >
        <span v-for="(item, index) in data.items" :key="index"
          ><span aria-hidden="true">✳</span
          ><span :data-marpos-field="`items.${index}`">{{ item }}</span></span
        >
      </div>
    </div>
  </div>
</template>
