<script setup lang="ts">
  import type { SystemSubmissionStatus } from '../model';

  import {
    SYSTEM_SUBMISSION_STATUS_COLORS,
    SYSTEM_SUBMISSION_STATUS_LABELS,
  } from '../model';

  const { status } = defineProps<{
    status: SystemSubmissionStatus;
  }>();

  const label = computed(() => SYSTEM_SUBMISSION_STATUS_LABELS[status]);
  const color = computed(() => SYSTEM_SUBMISSION_STATUS_COLORS[status]);
</script>

<template>
  <UBadge
    :color
    variant="subtle"
    size="md"
  >
    {{ label }}
  </UBadge>
</template>
