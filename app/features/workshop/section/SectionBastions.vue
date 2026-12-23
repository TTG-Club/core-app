<script setup lang="ts">
  import type { WorkshopCounters } from '~ui/card';

  import { BASTION_SECTION, BASTION_WORKSHOP_LABELS } from '~bastions/model';
  import { CardWorkshop } from '~ui/card';

  defineProps<{
    counters?: WorkshopCounters;
  }>();
</script>

<template>
  <CardWorkshop
    :title="BASTION_WORKSHOP_LABELS.section"
    :section="BASTION_SECTION"
    :counters
  />
</template>
