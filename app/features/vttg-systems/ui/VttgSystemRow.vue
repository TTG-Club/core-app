<script setup lang="ts">
  import type { SystemSubmission } from '../model';

  import {
    getSystemSubmitterLabel,
    getSystemVersionLabel,
    SYSTEM_DATE_FORMAT,
    SYSTEM_ROW_CLASS,
    SYSTEM_ROW_ICON,
    SYSTEM_ROW_OPENED_CLASS,
  } from '../model';
  import VttgSystemStatusBadge from './VttgSystemStatusBadge.vue';

  /**
   * Строка списка заявок: что за система, кто подал и в каком она статусе.
   * Подробности и действия — в карточке, которую строка открывает.
   */
  const { submission, isOpened = false } = defineProps<{
    submission: SystemSubmission;
    /** Карточка этой заявки сейчас открыта. */
    isOpened?: boolean;
  }>();

  const emit = defineEmits<{
    select: [submissionId: string];
  }>();

  const { format } = useDayjs();

  const versionLabel = computed(() => getSystemVersionLabel(submission));

  const submitterLabel = computed(() => getSystemSubmitterLabel(submission));

  const submittedAt = computed(() =>
    format(submission.createdAt, SYSTEM_DATE_FORMAT),
  );

  const rowClass = computed(() =>
    isOpened ? SYSTEM_ROW_OPENED_CLASS : SYSTEM_ROW_CLASS,
  );

  /** Просит открыть карточку заявки. */
  function select(): void {
    emit('select', submission.id);
  }
</script>

<template>
  <button
    type="button"
    class="flex w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition select-none"
    :class="rowClass"
    @click.left.exact.prevent="select"
  >
    <UIcon
      :name="SYSTEM_ROW_ICON"
      class="size-6 shrink-0 text-primary"
    />

    <span class="flex min-w-0 flex-1 flex-col">
      <span class="truncate text-sm font-medium text-highlighted">
        {{ submission.system.name }}
      </span>

      <span class="flex min-w-0 flex-wrap gap-x-3 text-xs text-muted">
        <span class="truncate font-mono">{{ versionLabel }}</span>

        <span class="truncate">{{ submitterLabel }}</span>
      </span>
    </span>

    <span
      class="hidden shrink-0 text-xs whitespace-nowrap text-dimmed sm:inline"
    >
      {{ submittedAt }}
    </span>

    <VttgSystemStatusBadge
      :status="submission.status"
      class="shrink-0"
    />
  </button>
</template>
