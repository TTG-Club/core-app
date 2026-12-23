<script setup lang="ts">
  import type { WorkshopCounters } from './types';

  import { WORKSHOP_COUNTER_PLACEHOLDER } from './constants';

  defineProps<{
    title: string;
    section: string;
    /** Не передан — счётчики ещё не загружены или запрос не удался. */
    counters?: WorkshopCounters;
  }>();
</script>

<template>
  <UCard variant="subtle">
    <template #header>
      <div class="flex items-center justify-between gap-2">
        <h2 class="truncate text-base text-highlighted">
          {{ title }}
        </h2>

        <UButton
          size="sm"
          icon="tabler:plus"
          @click.left.exact.prevent="navigateTo(`/workshop/${section}/create`)"
        >
          Создать
        </UButton>
      </div>
    </template>

    <div class="flex flex-wrap items-center gap-3 text-sm">
      <div class="flex items-center gap-1">
        <span class="opacity-70">Создано:</span>

        <ULink :to="`/workshop/${section}`">
          {{ counters?.created ?? WORKSHOP_COUNTER_PLACEHOLDER }}
        </ULink>
      </div>

      <span class="opacity-40">•</span>

      <div class="flex items-center gap-1">
        <span class="opacity-70">На модерации:</span>

        <ULink :to="`/workshop/${section}`">
          {{ counters?.moderation ?? WORKSHOP_COUNTER_PLACEHOLDER }}
        </ULink>
      </div>

      <span class="opacity-40">•</span>

      <div class="flex items-center gap-1">
        <span class="opacity-70">Черновики:</span>

        <ULink :to="`/workshop/${section}`">
          {{ counters?.draft ?? WORKSHOP_COUNTER_PLACEHOLDER }}
        </ULink>
      </div>
    </div>
  </UCard>
</template>
