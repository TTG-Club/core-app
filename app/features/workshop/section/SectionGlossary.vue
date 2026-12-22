<script setup lang="ts">
  import type { WorkshopCounters } from '~ui/card';

  import { CardWorkshop } from '~ui/card';

  defineProps<{
    counters?: WorkshopCounters;
  }>();
</script>

<template>
  <CardWorkshop
    title="Глоссарий"
    section="glossary"
    :counters
  />
</template>
