<script setup lang="ts">
  import type { AdminOnlinePreferenceSummary } from '../model';

  import {
    ADMIN_DASHBOARD_HINT_ICON,
    ADMIN_DASHBOARD_TOOLTIP_UI,
  } from '~admin/dashboard/model';

  import {
    ADMIN_ONLINE_PREFERENCE_USAGE_CLASSES,
    ADMIN_ONLINE_PREFERENCE_WIDE_BLOCK_CLASS,
    ADMIN_ONLINE_PREFERENCE_WIDE_LIST_CLASS,
    ADMIN_ONLINE_STATS_TOTAL_LABEL,
  } from '../model';

  const props = defineProps<{
    isPending: boolean;
    preferenceSummary: AdminOnlinePreferenceSummary;
  }>();

  const optionRows = computed(() =>
    props.preferenceSummary.rows.map((optionRow) => ({
      ...optionRow,
      // Пока ждём ответ, скелетон стоит только на месте доли.
      count: props.isPending ? null : optionRow.count,
      className: ADMIN_ONLINE_PREFERENCE_USAGE_CLASSES[optionRow.usage],
    })),
  );

  const blockClass = computed(() =>
    props.preferenceSummary.isWide
      ? ADMIN_ONLINE_PREFERENCE_WIDE_BLOCK_CLASS
      : undefined,
  );

  const listClass = computed(() =>
    props.preferenceSummary.isWide
      ? ADMIN_ONLINE_PREFERENCE_WIDE_LIST_CLASS
      : undefined,
  );
</script>

<template>
  <div
    class="min-w-0 px-4 py-3 text-xs"
    :class="blockClass"
  >
    <div class="mb-2 flex items-center justify-between gap-3">
      <span class="flex items-center gap-1 font-semibold text-highlighted">
        {{ preferenceSummary.title }}

        <UTooltip
          v-if="preferenceSummary.hint"
          :text="preferenceSummary.hint"
          :ui="ADMIN_DASHBOARD_TOOLTIP_UI"
        >
          <UIcon
            :name="ADMIN_DASHBOARD_HINT_ICON"
            class="size-3.5 text-dimmed"
          />
        </UTooltip>
      </span>

      <span class="text-muted tabular-nums">
        {{ ADMIN_ONLINE_STATS_TOTAL_LABEL }}
        <USkeleton
          v-if="isPending"
          class="inline-block h-3 w-6 align-middle"
        />

        <template v-else>{{ preferenceSummary.total }}</template>
      </span>
    </div>

    <dl :class="listClass">
      <!-- Ширина процентов постоянная: числа стоят ровно друг под другом -->
      <div
        v-for="optionRow in optionRows"
        :key="optionRow.label"
        class="grid break-inside-avoid grid-cols-[minmax(0,1fr)_auto_2.25rem] gap-x-2 py-0.5"
        :class="optionRow.className"
      >
        <dt class="truncate">{{ optionRow.label }}</dt>

        <dd class="text-right font-normal tabular-nums">
          {{ optionRow.count }}
        </dd>

        <dd class="text-right tabular-nums">
          <USkeleton
            v-if="isPending"
            class="ml-auto h-3 w-7"
          />

          <template v-else>{{ optionRow.share }}</template>
        </dd>
      </div>
    </dl>
  </div>
</template>
