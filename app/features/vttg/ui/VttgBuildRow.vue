<script setup lang="ts">
  import type { VttgBuildRow, VttgBuildRowSize } from '../model';

  import { useVttgDownloadStats } from '../composables';
  import {
    VTTG_BUILD_ROW_DIMMED_CLASS,
    VTTG_BUILD_ROW_SIZES,
    VTTG_BUILD_ROW_TONES,
    VTTG_BUILDS_TEXT,
    VTTG_DOWNLOAD_TEXT,
  } from '../model';

  const {
    row,
    isLoading = false,
    size = 'compact',
  } = defineProps<{
    row: VttgBuildRow;
    /** Сборки ещё грузятся — вместо версии и кнопок скелетон. */
    isLoading?: boolean;
    size?: VttgBuildRowSize;
  }>();

  const { markDownload } = useVttgDownloadStats();

  const sizeClasses = computed(() => VTTG_BUILD_ROW_SIZES[size]);

  const toneClass = computed(() =>
    row.isDetected
      ? VTTG_BUILD_ROW_TONES.detected
      : VTTG_BUILD_ROW_TONES.regular,
  );

  const rootClass = computed(() => [
    sizeClasses.value.root,
    toneClass.value,
    { [VTTG_BUILD_ROW_DIMMED_CLASS]: row.isDimmed },
  ]);
</script>

<template>
  <li
    class="flex flex-wrap items-center border bg-default/40"
    :class="rootClass"
  >
    <UIcon
      :name="row.icon"
      class="shrink-0 text-muted"
      :class="sizeClasses.icon"
      aria-hidden="true"
    />

    <div class="min-w-0 flex-1">
      <p
        class="flex flex-wrap items-center gap-x-2 gap-y-1 text-highlighted"
        :class="sizeClasses.name"
      >
        <span class="truncate">{{ row.name }}</span>

        <UBadge
          v-if="row.isDetected"
          :label="VTTG_DOWNLOAD_TEXT.detectedBadge"
          color="primary"
          variant="subtle"
          size="sm"
        />
      </p>

      <USkeleton
        v-if="isLoading"
        class="mt-1 h-3 w-32 bg-elevated"
      />

      <p
        v-else-if="row.summary"
        class="text-muted"
        :class="sizeClasses.summary"
      >
        {{ row.summary }}
      </p>
    </div>

    <!-- Без `shrink-0`: на узком экране пара кнопок форматов должна
         переноситься внутри блока, а не вылезать за край строки. -->
    <div class="flex flex-wrap items-center justify-end gap-1.5">
      <USkeleton
        v-if="isLoading"
        class="rounded-md bg-elevated"
        :class="sizeClasses.skeleton"
      />

      <UBadge
        v-else-if="row.isComingSoon"
        color="neutral"
        variant="subtle"
        size="sm"
      >
        {{ VTTG_BUILDS_TEXT.comingSoon }}
      </UBadge>

      <template v-else>
        <!-- Обычный @click, а не .left.exact.prevent: ссылка должна сработать
             (файл качается по ней), а Ctrl/Shift+клик тоже скачивают — их считаем. -->
        <UButton
          v-for="action in row.actions"
          :key="action.fileName"
          :to="action.downloadUrl"
          download
          icon="tabler:download"
          :size="sizeClasses.button"
          color="primary"
          variant="soft"
          @click="markDownload(action)"
        >
          {{ action.label }}

          <span
            v-if="action.size"
            class="opacity-70"
          >
            {{ action.size }}
          </span>
        </UButton>
      </template>
    </div>
  </li>
</template>
