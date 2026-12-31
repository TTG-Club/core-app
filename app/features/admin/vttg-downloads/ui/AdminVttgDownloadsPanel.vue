<script setup lang="ts">
  import type { AdminVttgDownloadsResponse } from '../model';

  import {
    AdminDashboardPanel,
    AdminStatFigures,
    AdminStatTile,
  } from '~admin/dashboard/ui';
  import { formatCounter } from '~admin/online/model';

  import {
    ADMIN_VTTG_DOWNLOADS_EMPTY_TEXT,
    ADMIN_VTTG_DOWNLOADS_ERROR_TEXT,
    ADMIN_VTTG_DOWNLOADS_FILES_TITLE,
    ADMIN_VTTG_DOWNLOADS_HINT,
    ADMIN_VTTG_DOWNLOADS_PERIOD_HINT,
    ADMIN_VTTG_DOWNLOADS_TITLE,
    ADMIN_VTTG_DOWNLOADS_TOTAL_LABEL,
    ADMIN_VTTG_DOWNLOADS_VERSIONS_TITLE,
    createVttgDownloadFileRows,
    createVttgDownloadPeriodTiles,
    createVttgDownloadVersionRows,
    findVttgDownloads,
  } from '../model';

  const props = defineProps<{
    downloads: AdminVttgDownloadsResponse | null;
    isPending: boolean;
    hasError: boolean;
  }>();

  const appDownloads = computed(() => findVttgDownloads(props.downloads));

  const totalValue = computed(() => formatCounter(appDownloads.value?.total));

  const periodTiles = computed(() =>
    createVttgDownloadPeriodTiles(appDownloads.value),
  );

  const fileRows = computed(() =>
    createVttgDownloadFileRows(appDownloads.value),
  );

  const versionRows = computed(() =>
    createVttgDownloadVersionRows(appDownloads.value),
  );

  const breakdowns = computed(() => [
    { title: ADMIN_VTTG_DOWNLOADS_FILES_TITLE, rows: fileRows.value },
    { title: ADMIN_VTTG_DOWNLOADS_VERSIONS_TITLE, rows: versionRows.value },
  ]);

  // Пустые списки показываем подписью, только когда ответ пришёл: до этого там
  // скелетон, после ошибки — текст ошибки.
  const isEmpty = computed(
    () =>
      !props.isPending
      && !props.hasError
      && !fileRows.value.length
      && !versionRows.value.length,
  );

  const hasBreakdowns = computed(
    () => !props.isPending && !props.hasError && !isEmpty.value,
  );
</script>

<template>
  <AdminDashboardPanel
    :title="ADMIN_VTTG_DOWNLOADS_TITLE"
    :hint="ADMIN_VTTG_DOWNLOADS_HINT"
  >
    <template #meta>
      <USkeleton
        v-if="isPending"
        class="h-4 w-24"
      />

      <span v-else>
        {{ ADMIN_VTTG_DOWNLOADS_TOTAL_LABEL }}
        <span class="font-semibold text-highlighted tabular-nums">
          {{ totalValue }}
        </span>
      </span>
    </template>

    <div class="flex h-full flex-col">
      <!-- Плитки делят ряд поровну, сколько бы периодов ни вернул сервис -->
      <div class="grid auto-cols-fr grid-flow-col divide-x divide-default">
        <AdminStatTile
          v-for="periodTile in periodTiles"
          :key="periodTile.days"
          :label="periodTile.label"
          :value="periodTile.value"
          :value-hint="ADMIN_VTTG_DOWNLOADS_PERIOD_HINT"
          :is-pending="isPending"
        >
          <AdminStatFigures
            :figures="periodTile.figures"
            :is-pending="isPending"
          />
        </AdminStatTile>
      </div>

      <p
        v-if="hasError"
        class="border-t border-default px-4 py-3 text-xs text-error"
        role="status"
      >
        {{ ADMIN_VTTG_DOWNLOADS_ERROR_TEXT }}
      </p>

      <p
        v-else-if="isEmpty"
        class="border-t border-default px-4 py-3 text-xs text-muted"
      >
        {{ ADMIN_VTTG_DOWNLOADS_EMPTY_TEXT }}
      </p>

      <div
        v-else-if="hasBreakdowns"
        class="grid flex-1 border-t border-default sm:grid-cols-2 sm:divide-x sm:divide-default"
      >
        <section
          v-for="breakdown in breakdowns"
          :key="breakdown.title"
          class="min-w-0 px-4 py-3"
        >
          <h3 class="mb-1.5 text-xs text-muted">
            {{ breakdown.title }}
          </h3>

          <ul class="space-y-1 text-sm">
            <li
              v-for="row in breakdown.rows"
              :key="row.key"
              class="flex items-baseline justify-between gap-3"
            >
              <span class="truncate text-toned">{{ row.label }}</span>

              <span class="shrink-0 font-medium text-highlighted tabular-nums">
                {{ row.value }}
              </span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </AdminDashboardPanel>
</template>
