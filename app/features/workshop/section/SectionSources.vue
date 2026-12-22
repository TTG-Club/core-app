<script setup lang="ts">
  import type { WorkshopCounters } from '~ui/card';

  import { CardWorkshop } from '~ui/card';

  defineProps<{
    counters?: WorkshopCounters;
  }>();

  const { canEditSources } = useUserRoles();
</script>

<template>
  <CardWorkshop
    v-if="canEditSources"
    title="Источники"
    section="sources"
    :counters
  />
</template>
