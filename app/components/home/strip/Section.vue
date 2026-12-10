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
        <span v-for="item in data.items" :key="item"
          ><span aria-hidden="true">✳</span>{{ item }}</span
        >
      </div>
    </div>
  </div>
</template>
