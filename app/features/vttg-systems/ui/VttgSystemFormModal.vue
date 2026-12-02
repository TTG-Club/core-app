<script setup lang="ts">
  import type { SystemSubmission, SystemSubmissionRequest } from '../model';

  import { UiModalActions } from '~ui/modal-actions';

  import {
    createSystemSubmissionForm,
    SYSTEM_CANCEL_LABEL,
    SYSTEM_DESCRIPTION_MAX_LENGTH,
    SYSTEM_FORM_CREATE_TITLE,
    SYSTEM_FORM_DESCRIPTION_HINT,
    SYSTEM_FORM_DESCRIPTION_LABEL,
    SYSTEM_FORM_EDIT_HINT,
    SYSTEM_FORM_EDIT_TITLE,
    SYSTEM_FORM_LINKS_LOCKED_HINT,
    SYSTEM_FORM_MANIFEST_HINT,
    SYSTEM_FORM_MANIFEST_LABEL,
    SYSTEM_FORM_MANIFEST_PLACEHOLDER,
    SYSTEM_FORM_RESUBMIT_LABEL,
    SYSTEM_FORM_SUBMIT_ICON,
    SYSTEM_FORM_SUBMIT_LABEL,
    SYSTEM_MANIFEST_URL_MAX_LENGTH,
    SYSTEM_TEXTAREA_ROWS,
    systemSubmissionRequestSchema,
  } from '../model';

  /**
   * Подача и правка заявки на систему. Одно окно на оба случая: поля одни и
   * те же, а правка — та же подача, только заявка уходит на рассмотрение
   * заново.
   */
  const isOpen = defineModel<boolean>('open', { required: true });

  const { submission = null, loading = false } = defineProps<{
    /** Заявка для правки; `null` — новая заявка. */
    submission?: SystemSubmission | null;
    loading?: boolean;
  }>();

  const emit = defineEmits<{
    submit: [request: SystemSubmissionRequest];
  }>();

  const form = ref<SystemSubmissionRequest>(createSystemSubmissionForm(null));

  const isEdit = computed(() => submission !== null);

  const title = computed(() =>
    isEdit.value ? SYSTEM_FORM_EDIT_TITLE : SYSTEM_FORM_CREATE_TITLE,
  );

  const description = computed(() =>
    isEdit.value ? SYSTEM_FORM_EDIT_HINT : undefined,
  );

  // Ссылка системы, которая уже одобрялась, фиксирована: сервис отклонит её
  // смену, поэтому поле закрыто, а подсказка ведёт к новой заявке.
  const areLinksLocked = computed(() => submission?.linksLocked ?? false);

  const manifestHelp = computed(() =>
    areLinksLocked.value
      ? SYSTEM_FORM_LINKS_LOCKED_HINT
      : SYSTEM_FORM_MANIFEST_HINT,
  );

  const submitLabel = computed(() =>
    isEdit.value ? SYSTEM_FORM_RESUBMIT_LABEL : SYSTEM_FORM_SUBMIT_LABEL,
  );

  const isValid = computed(
    () => systemSubmissionRequestSchema.safeParse(form.value).success,
  );

  // Форма заполняется при каждом открытии: у правки — данными заявки, у
  // новой заявки — пустыми полями, чтобы не тянуть черновик прошлой правки.
  watch(isOpen, (open) => {
    if (open) {
      form.value = createSystemSubmissionForm(submission);
    }
  });

  /** Закрывает окно без отправки. */
  function cancel(): void {
    isOpen.value = false;
  }

  /** Отдаёт заявку странице — запрос и уведомления живут там. */
  function submit(): void {
    if (isValid.value) {
      emit('submit', form.value);
    }
  }
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title
    :description
  >
    <template #body>
      <div class="flex flex-col gap-4">
        <UFormField
          :label="SYSTEM_FORM_MANIFEST_LABEL"
          :help="manifestHelp"
          required
        >
          <UInput
            v-model="form.manifestUrl"
            type="url"
            :disabled="areLinksLocked"
            :maxlength="SYSTEM_MANIFEST_URL_MAX_LENGTH"
            :placeholder="SYSTEM_FORM_MANIFEST_PLACEHOLDER"
            class="w-full"
          />
        </UFormField>

        <UFormField
          :label="SYSTEM_FORM_DESCRIPTION_LABEL"
          :help="SYSTEM_FORM_DESCRIPTION_HINT"
        >
          <UTextarea
            v-model="form.description"
            :maxlength="SYSTEM_DESCRIPTION_MAX_LENGTH"
            :rows="SYSTEM_TEXTAREA_ROWS"
            autoresize
            class="w-full"
          />
        </UFormField>
      </div>
    </template>

    <template #footer>
      <UiModalActions
        :cancel-label="SYSTEM_CANCEL_LABEL"
        :submit-label
        :submit-icon="SYSTEM_FORM_SUBMIT_ICON"
        :loading
        :disabled="!isValid"
        @cancel="cancel"
        @submit="submit"
      />
    </template>
  </UModal>
</template>
