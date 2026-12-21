export function useEffectiveTime() {
  const route = useRoute()

  const previewTime = computed(() =>
    import.meta.dev ? parseEffectiveAt(route.query.effectiveAt) : undefined,
  )

  const clock = useState('effective-clock', () => Date.now())

  const effectiveTime = computed(() => previewTime.value ?? clock.value)
  const effectiveDate = computed(() =>
    amsterdamDateFromTime(effectiveTime.value),
  )

  function refreshClock() {
    clock.value = Date.now()
  }

  onMounted(() => {
    refreshClock()
    document.addEventListener('visibilitychange', refreshClock)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', refreshClock)
  })

  return {
    previewTime,
    clock,
    effectiveTime,
    effectiveDate,
    refreshClock,
  }
}
