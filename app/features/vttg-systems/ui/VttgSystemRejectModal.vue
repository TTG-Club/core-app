<script setup lang="ts">
  import type { SystemSubmission } from '../model';

  import { UiModalActions } from '~ui/modal-actions';

  import {
    isSystemInCatalog,
    SYSTEM_CANCEL_LABEL,
    SYSTEM_COMMENT_MAX_LENGTH,
    SYSTEM_REJECT_COMMENT_LABEL,
    SYSTEM_REJECT_COMMENT_PLACEHOLDER,
    SYSTEM_REJECT_ICON,
    SYSTEM_REJECT_LABEL,
    SYSTEM_REJECT_TITLE,
    SYSTEM_TAKE_DOWN_LABEL,
    SYSTEM_TAKE_DOWN_TITLE,
    SYSTEM_TEXTAREA_ROWS,
  } from '../model';

  /**
   * Отклонение заявки или снятие системы из каталога. Причина обязательна —
   * этого требует сервис, а автор заявки увидит её у себя.
   */
  const isOpen = defineModel<boolean>('open', { required: true });

  const { submission, loading = false } = defineProps<{
    submission: SystemSubmission | null;
    loading?: boolean;
  }>();

  const emit = defineEmits<{
    submit: [comment: string];
  }>();

  const comment = ref('');

  const isTakeDown = computed(() =>
    submission ? isSystemInCatalog(submission.status) : false,
  );

  const title = computed(() =>
    isTakeDown.value ? SYSTEM_TAKE_DOWN_TITLE : SYSTEM_REJECT_TITLE,
  );

  const systemName = computed(() => submission?.system.name);

  const submitLabel = computed(() =>
    isTakeDown.value ? SYSTEM_TAKE_DOWN_LABEL : SYSTEM_REJECT_LABEL,
  );

  const isValid = computed(() => comment.value.trim().length > 0);

  // Причина пишется под конкретную заявку — с прошлого раза её не тянем.
  watch(isOpen, (open) => {
    if (open) {
      comment.value = '';
    }
  });

  /** Закрывает окно без решения. */
  function cancel(): void {
    isOpen.value = false;
  }

  /** Отдаёт причину странице — запрос живёт там. */
  function submit(): void {
    if (isValid.value) {
      emit('submit', comment.value.trim());
    }
  }
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title
    :description="systemName"
  >
    <template #body>
      <UFormField
        :label="SYSTEM_REJECT_COMMENT_LABEL"
        required
      >
        <UTextarea
          v-model="comment"
          :maxlength="SYSTEM_COMMENT_MAX_LENGTH"
          :placeholder="SYSTEM_REJECT_COMMENT_PLACEHOLDER"
          :rows="SYSTEM_TEXTAREA_ROWS"
          autoresize
          class="w-full"
        />
      </UFormField>
    </template>

    <template #footer>
      <UiModalActions
        :cancel-label="SYSTEM_CANCEL_LABEL"
        :submit-label
        :submit-icon="SYSTEM_REJECT_ICON"
        submit-color="error"
        :loading
        :disabled="!isValid"
        @cancel="cancel"
        @submit="submit"
      />
    </template>
  </UModal>
</template>
