<script setup lang="ts">
  import { useVttgBuildGroups } from '../composables';
  import { VTTG_BUILDS_TEXT } from '../model';
  import VttgBuildRow from './VttgBuildRow.vue';

  const { groups, isLoading, error, refresh } = useVttgBuildGroups();
</script>

<template>
  <div class="space-y-4">
    <div
      v-if="error"
      class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-default px-3 py-2"
    >
      <p class="text-xs text-muted">{{ VTTG_BUILDS_TEXT.loadError }}</p>

      <UButton
        icon="tabler:refresh"
        size="xs"
        color="neutral"
        variant="soft"
        :loading="isLoading"
        @click.left.exact.prevent="refresh()"
      >
        {{ VTTG_BUILDS_TEXT.retry }}
      </UButton>
    </div>

    <template v-else>
      <div
        v-for="group in groups"
        :key="group.id"
        class="space-y-2"
      >
        <div>
          <p class="text-xs font-medium tracking-wide text-dimmed uppercase">
            {{ group.label }}
          </p>

          <p class="text-xs text-muted">
            {{ group.hint }}
          </p>
        </div>

        <ul class="space-y-1.5">
          <VttgBuildRow
            v-for="row in group.rows"
            :key="row.id"
            :row
            :is-loading
          />
        </ul>
      </div>
    </template>
  </div>
</template>
