<script setup lang="ts">
  import type { SystemSubmission } from '../model';

  import { UiDetailPane } from '~ui/detail-pane';
  import { UserAvatar } from '~ui/user-avatar';
  import { formatManifest } from '~vttg-modules/model';

  import {
    canApproveSystemSubmission,
    canRejectSystemSubmission,
    getSystemCatalogDescription,
    getSystemCompatibilityLabel,
    getSystemManifestAuthorLabel,
    getSystemSubmissionLinks,
    getSystemSubmitterLabel,
    getSystemVersionLabel,
    isSystemInCatalog,
    isSystemSubmissionClosed,
    isSystemSubmissionEditable,
    SYSTEM_APPROVE_ICON,
    SYSTEM_APPROVE_LABEL,
    SYSTEM_COMMENT_LABEL,
    SYSTEM_DATE_FORMAT,
    SYSTEM_EDIT_ICON,
    SYSTEM_EDIT_LABEL,
    SYSTEM_MANIFEST_LABEL,
    SYSTEM_REFRESH_MANIFEST_ICON,
    SYSTEM_REFRESH_MANIFEST_LABEL,
    SYSTEM_REJECT_ICON,
    SYSTEM_REJECT_LABEL,
    SYSTEM_SYNCED_PREFIX,
    SYSTEM_TAKE_DOWN_LABEL,
    SYSTEM_WITHDRAW_ICON,
    SYSTEM_WITHDRAW_LABEL,
  } from '../model';
  import VttgSystemStatusBadge from './VttgSystemStatusBadge.vue';

  /**
   * Карточка заявки на систему: всё, что нужно для решения, само решение и
   * действия автора заявки. Одна и та же стоит справа в широком режиме и в
   * выезжающей панели в обычном.
   */
  const {
    submission,
    busy = false,
    isOwn = false,
  } = defineProps<{
    submission: SystemSubmission;
    /** Идёт запрос по заявке — кнопки ждут. */
    busy?: boolean;
    /**
     * Заявку подал текущий пользователь: правка, перечитывание манифеста и
     * отзыв сервис разрешает только автору заявки.
     */
    isOwn?: boolean;
  }>();

  const emit = defineEmits<{
    close: [];
    approve: [submissionId: string];
    reject: [submission: SystemSubmission];
    edit: [submission: SystemSubmission];
    refresh: [submissionId: string];
    withdraw: [submissionId: string];
  }>();

  const { format } = useDayjs();

  const versionLabel = computed(() => getSystemVersionLabel(submission));

  const submitterLabel = computed(() => getSystemSubmitterLabel(submission));

  const description = computed(() => getSystemCatalogDescription(submission));

  const compatibilityLabel = computed(() =>
    getSystemCompatibilityLabel(submission.system.compatibility),
  );

  const manifestAuthorLabel = computed(() =>
    getSystemManifestAuthorLabel(submission),
  );

  const links = computed(() => getSystemSubmissionLinks(submission));

  const syncedAt = computed(
    () =>
      `${SYSTEM_SYNCED_PREFIX} ${format(submission.system.syncedAt, SYSTEM_DATE_FORMAT)}`,
  );

  const decisionComment = computed(
    () => submission.moderation?.comment ?? null,
  );

  const manifestText = computed(() =>
    formatManifest(submission.system.manifest),
  );

  const canApprove = computed(() =>
    canApproveSystemSubmission(submission.status),
  );

  const canReject = computed(() =>
    canRejectSystemSubmission(submission.status),
  );

  const canEdit = computed(
    () => isOwn && isSystemSubmissionEditable(submission.status),
  );

  const isActiveOwn = computed(
    () => isOwn && !isSystemSubmissionClosed(submission.status),
  );

  const hasActions = computed(
    () =>
      canApprove.value || canReject.value || canEdit.value || isActiveOwn.value,
  );

  const rejectLabel = computed(() =>
    isSystemInCatalog(submission.status)
      ? SYSTEM_TAKE_DOWN_LABEL
      : SYSTEM_REJECT_LABEL,
  );

  /** Закрывает карточку. */
  function close(): void {
    emit('close');
  }

  /** Просит одобрить заявку. */
  function approve(): void {
    emit('approve', submission.id);
  }

  /** Просит отклонить заявку или снять систему из каталога. */
  function reject(): void {
    emit('reject', submission);
  }

  /** Просит открыть правку заявки. */
  function edit(): void {
    emit('edit', submission);
  }

  /** Просит перечитать манифест. */
  function refresh(): void {
    emit('refresh', submission.id);
  }

  /** Просит отозвать заявку. */
  function withdraw(): void {
    emit('withdraw', submission.id);
  }
</script>

<template>
  <UiDetailPane
    :title="submission.system.name"
    :date-time="submission.createdAt"
    :date-time-format="SYSTEM_DATE_FORMAT"
    no-comments
    @close="close"
  >
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
        <VttgSystemStatusBadge :status="submission.status" />

        <span class="font-mono text-sm text-muted">{{ versionLabel }}</span>
      </div>

      <div
        v-if="hasActions"
        class="flex flex-wrap gap-2"
      >
        <UButton
          v-if="canApprove"
          :icon="SYSTEM_APPROVE_ICON"
          size="md"
          color="success"
          :disabled="busy"
          @click.left.exact.prevent="approve"
        >
          {{ SYSTEM_APPROVE_LABEL }}
        </UButton>

        <UButton
          v-if="canEdit"
          :icon="SYSTEM_EDIT_ICON"
          size="md"
          variant="soft"
          :disabled="busy"
          @click.left.exact.prevent="edit"
        >
          {{ SYSTEM_EDIT_LABEL }}
        </UButton>

        <UButton
          v-if="isActiveOwn"
          :icon="SYSTEM_REFRESH_MANIFEST_ICON"
          size="md"
          variant="soft"
          color="neutral"
          :disabled="busy"
          @click.left.exact.prevent="refresh"
        >
          {{ SYSTEM_REFRESH_MANIFEST_LABEL }}
        </UButton>

        <UButton
          v-if="canReject"
          :icon="SYSTEM_REJECT_ICON"
          size="md"
          color="error"
          variant="soft"
          :disabled="busy"
          @click.left.exact.prevent="reject"
        >
          {{ rejectLabel }}
        </UButton>

        <UButton
          v-if="isActiveOwn"
          :icon="SYSTEM_WITHDRAW_ICON"
          size="md"
          variant="ghost"
          color="error"
          :disabled="busy"
          @click.left.exact.prevent="withdraw"
        >
          {{ SYSTEM_WITHDRAW_LABEL }}
        </UButton>
      </div>

      <UAlert
        v-if="decisionComment"
        :title="SYSTEM_COMMENT_LABEL"
        :description="decisionComment"
        color="neutral"
        variant="subtle"
      />

      <p class="text-sm leading-6 whitespace-pre-line text-default">
        {{ description }}
      </p>

      <div class="flex flex-col gap-1 text-sm text-muted">
        <span>{{ compatibilityLabel }}</span>

        <span v-if="manifestAuthorLabel">{{ manifestAuthorLabel }}</span>
      </div>

      <div class="flex flex-wrap gap-x-4 gap-y-1">
        <ULink
          v-for="link in links"
          :key="link.label"
          :to="link.to"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 text-sm"
        >
          <UIcon :name="link.icon" />

          {{ link.label }}
        </ULink>
      </div>

      <div class="flex items-center gap-2 text-sm text-muted">
        <UserAvatar
          :user-id="submission.authorId"
          :name="submission.authorName"
          size="xs"
        />

        <span class="truncate">{{ submitterLabel }}</span>
      </div>

      <figure
        class="flex min-w-0 flex-col overflow-hidden rounded-md border border-default bg-elevated/50"
      >
        <figcaption
          class="flex flex-wrap items-center justify-between gap-x-3 border-b border-default px-3 py-2 text-xs text-muted"
        >
          <span class="font-mono">{{ SYSTEM_MANIFEST_LABEL }}</span>

          <span>{{ syncedAt }}</span>
        </figcaption>

        <pre
          class="overflow-x-auto px-3 py-2 font-mono text-xs leading-5 text-highlighted"
        ><code>{{ manifestText }}</code></pre>
      </figure>
    </div>
  </UiDetailPane>
</template>
