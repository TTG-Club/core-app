<script setup lang="ts">
  import type {
    SystemSubmission,
    SystemSubmissionRequest,
    SystemSubmissionStatus,
  } from '~vttg-systems/model';

  import { Role } from '~/shared/types';
  import { ConfirmDialog } from '~initiative/ui-kit';
  import { UiPagination } from '~ui/pagination';
  import { UiResult } from '~ui/result';
  import { useVttgModulesToast } from '~vttg-modules/composables';
  import { getVttgModulesErrorMessage } from '~vttg-modules/model';
  import {
    approveSystemSubmission,
    createSystemSubmission,
    fetchSystemSubmissions,
    refreshSystemManifest,
    rejectSystemSubmission,
    resubmitSystemSubmission,
    SYSTEM_ADD_ICON,
    SYSTEM_ADD_LABEL,
    SYSTEM_APPROVED_TOAST,
    SYSTEM_DETAIL_EMPTY_TEXT,
    SYSTEM_DETAIL_EMPTY_TITLE,
    SYSTEM_EMPTY_DESCRIPTION,
    SYSTEM_EMPTY_TITLE,
    SYSTEM_REFRESHED_TOAST,
    SYSTEM_REJECTED_TOAST,
    SYSTEM_RESUBMITTED_TOAST,
    SYSTEM_RETRY_LABEL,
    SYSTEM_ROW_ICON,
    SYSTEM_STATUS_FILTER_PLACEHOLDER,
    SYSTEM_SUBMISSION_STATUS_ITEMS,
    SYSTEM_SUBMISSION_STATUSES,
    SYSTEM_SUBMISSIONS_PAGE_SIZE,
    SYSTEM_SUBMISSIONS_SKELETON_COUNT,
    SYSTEM_SUBMITTED_TOAST,
    SYSTEM_WITHDRAW_CONFIRM_DESCRIPTION,
    SYSTEM_WITHDRAW_CONFIRM_TITLE,
    SYSTEM_WITHDRAW_ICON,
    SYSTEM_WITHDRAW_LABEL,
    SYSTEM_WITHDRAWN_TOAST,
    VTTG_SYSTEMS_DESCRIPTION,
    VTTG_SYSTEMS_GUIDE_ICON,
    VTTG_SYSTEMS_GUIDE_LABEL,
    VTTG_SYSTEMS_GUIDE_STEPS,
    VTTG_SYSTEMS_SUBMISSIONS_ASYNC_KEY,
    VTTG_SYSTEMS_TITLE,
    withdrawSystemSubmission,
  } from '~vttg-systems/model';
  import {
    VttgSystemDetailPane,
    VttgSystemFormModal,
    VttgSystemRejectModal,
    VttgSystemRow,
  } from '~vttg-systems/ui';
  import { VttgGuideSteps } from '~vttg/ui';

  // Пока системы добавляет только администрация: и подача, и решение по
  // заявке живут на одной странице админ-панели.
  definePageMeta({
    auth: { roles: [Role.ADMIN] },
  });

  useSeoMeta({ title: VTTG_SYSTEMS_TITLE });

  const { isSplitActive } = useLayoutWidth();
  const requestFetch = useRequestFetch();
  const { user } = useUser();
  const { showError, showSuccess } = useVttgModulesToast();

  /** Выбранные в фильтре статусы; пустой выбор — все заявки. */
  const selectedStatuses = ref<Array<SystemSubmissionStatus>>([]);

  const currentPage = ref(1);
  const selectedSubmissionId = ref<string | null>(null);
  const editedSubmission = ref<SystemSubmission | null>(null);
  const rejectedSubmission = ref<SystemSubmission | null>(null);
  const withdrawnSubmissionId = ref<string | null>(null);
  const isFormOpen = ref(false);
  const isRejectOpen = ref(false);
  const isWithdrawOpen = ref(false);
  const isBusy = ref(false);

  /** Выбранные статусы в порядке жизненного цикла. */
  const statusFilter = computed<Array<SystemSubmissionStatus>>(() =>
    SYSTEM_SUBMISSION_STATUSES.filter((status) =>
      selectedStatuses.value.includes(status),
    ),
  );

  const {
    data: submissionsPage,
    status: submissionsStatus,
    error: submissionsError,
    refresh: refreshSubmissions,
  } = await useAsyncData(
    VTTG_SYSTEMS_SUBMISSIONS_ASYNC_KEY,
    () =>
      fetchSystemSubmissions(
        statusFilter.value,
        currentPage.value - 1,
        SYSTEM_SUBMISSIONS_PAGE_SIZE,
        requestFetch,
      ),
    { watch: [statusFilter, currentPage] },
  );

  const submissions = computed(() => submissionsPage.value?.content ?? []);

  const totalSubmissions = computed(
    () => submissionsPage.value?.totalElements ?? 0,
  );

  // Заглушки нужны только пока списка ещё нет: при смене страницы, фильтра и
  // после действия прежний список остаётся на месте, и карточка не мигает.
  const isLoading = computed(
    () => submissionsStatus.value === 'pending' && !submissionsPage.value,
  );

  const isEmpty = computed(() => submissions.value.length === 0);

  const isPaginationVisible = computed(
    () => totalSubmissions.value > SYSTEM_SUBMISSIONS_PAGE_SIZE,
  );

  const errorMessage = computed(() =>
    getVttgModulesErrorMessage(submissionsError.value),
  );

  /** Заявка, чья карточка открыта; ушла из списка — карточка закрывается. */
  const selectedSubmission = computed(
    () =>
      submissions.value.find(
        (submission) => submission.id === selectedSubmissionId.value,
      ) ?? null,
  );

  /** Заявку подал текущий администратор — ему доступны действия автора. */
  const isOwnSelected = computed(
    () =>
      !!user.value?.id && selectedSubmission.value?.authorId === user.value.id,
  );

  // В обычном режиме карточка выезжает панелью, в широком стоит справа.
  const isDrawerOpen = computed({
    get: () => !isSplitActive.value && selectedSubmission.value !== null,
    set: (open: boolean) => {
      if (!open) {
        selectedSubmissionId.value = null;
      }
    },
  });

  // Другие статусы — другой список: со второй страницы прошлого фильтра
  // начинать незачем.
  watch(statusFilter, () => {
    currentPage.value = 1;
  });

  /**
   * Выполняет действие над заявкой: блокирует кнопки, показывает итог и
   * перечитывает список.
   * @param action Запрос к реестру.
   * @param successTitle Текст уведомления об успехе.
   */
  async function runAction(
    action: () => Promise<unknown>,
    successTitle: string,
  ): Promise<boolean> {
    isBusy.value = true;

    try {
      await action();
      showSuccess(successTitle);
      await refreshSubmissions();

      return true;
    } catch (error) {
      showError(error);

      return false;
    } finally {
      isBusy.value = false;
    }
  }

  /** Перечитывает список после ошибки. */
  function retry(): void {
    void refreshSubmissions();
  }

  /**
   * Открывает карточку заявки.
   * @param submissionId Идентификатор заявки.
   */
  function selectSubmission(submissionId: string): void {
    selectedSubmissionId.value = submissionId;
  }

  /** Закрывает карточку заявки. */
  function closeDetail(): void {
    selectedSubmissionId.value = null;
  }

  /** Открывает пустую форму новой заявки. */
  function openCreate(): void {
    editedSubmission.value = null;
    isFormOpen.value = true;
  }

  /**
   * Открывает форму правки заявки.
   * @param submission Заявка для правки.
   */
  function openEdit(submission: SystemSubmission): void {
    editedSubmission.value = submission;
    isFormOpen.value = true;
  }

  /**
   * Подаёт новую заявку или отправляет исправленную. Новая заявка сразу
   * открывается — её остаётся одобрить.
   * @param request Данные формы.
   */
  async function saveSubmission(
    request: SystemSubmissionRequest,
  ): Promise<void> {
    const edited = editedSubmission.value;

    let savedId: string | null = null;

    const isSaved = await runAction(
      async () => {
        const saved = edited
          ? await resubmitSystemSubmission(edited.id, request)
          : await createSystemSubmission(request);

        savedId = saved.id;
      },
      edited ? SYSTEM_RESUBMITTED_TOAST : SYSTEM_SUBMITTED_TOAST,
    );

    if (isSaved) {
      isFormOpen.value = false;
      selectedSubmissionId.value = savedId;
    }
  }

  /**
   * Одобряет заявку — система появляется в каталоге VTTG.
   * @param submissionId Идентификатор заявки.
   */
  async function approve(submissionId: string): Promise<void> {
    await runAction(
      () => approveSystemSubmission(submissionId),
      SYSTEM_APPROVED_TOAST,
    );
  }

  /**
   * Открывает окно с причиной отклонения.
   * @param submission Заявка, которую отклоняют.
   */
  function askToReject(submission: SystemSubmission): void {
    rejectedSubmission.value = submission;
    isRejectOpen.value = true;
  }

  /**
   * Отклоняет заявку или снимает систему из каталога.
   * @param comment Причина для автора заявки.
   */
  async function reject(comment: string): Promise<void> {
    const submission = rejectedSubmission.value;

    if (!submission) {
      return;
    }

    const isRejected = await runAction(
      () => rejectSystemSubmission(submission.id, comment),
      SYSTEM_REJECTED_TOAST,
    );

    if (isRejected) {
      isRejectOpen.value = false;
    }
  }

  /**
   * Перечитывает манифест: новая версия без повторного одобрения.
   * @param submissionId Идентификатор заявки.
   */
  async function refreshManifest(submissionId: string): Promise<void> {
    await runAction(
      () => refreshSystemManifest(submissionId),
      SYSTEM_REFRESHED_TOAST,
    );
  }

  /**
   * Открывает подтверждение отзыва заявки.
   * @param submissionId Идентификатор заявки.
   */
  function askToWithdraw(submissionId: string): void {
    withdrawnSubmissionId.value = submissionId;
    isWithdrawOpen.value = true;
  }

  /** Отзывает заявку; одобренная система пропадает из каталога. */
  async function withdraw(): Promise<void> {
    const submissionId = withdrawnSubmissionId.value;

    if (!submissionId) {
      return;
    }

    const isWithdrawn = await runAction(
      () => withdrawSystemSubmission(submissionId),
      SYSTEM_WITHDRAWN_TOAST,
    );

    if (isWithdrawn) {
      isWithdrawOpen.value = false;
    }
  }
</script>

<template>
  <div>
    <NuxtLayout
      name="section"
      :title="VTTG_SYSTEMS_TITLE"
    >
      <template #controls>
        <div class="flex flex-col gap-3">
          <p class="hidden text-xs leading-normal text-secondary lg:block">
            {{ VTTG_SYSTEMS_DESCRIPTION }}
          </p>

          <div class="flex flex-wrap gap-2">
            <UButton
              size="md"
              :icon="SYSTEM_ADD_ICON"
              @click.left.exact.prevent="openCreate"
            >
              {{ SYSTEM_ADD_LABEL }}
            </UButton>

            <!-- Инструкция выезжает панелью и не сдвигает список заявок -->
            <USlideover
              :title="VTTG_SYSTEMS_GUIDE_LABEL"
              :ui="{ content: 'w-full max-w-2xl' }"
            >
              <UButton
                size="md"
                color="neutral"
                variant="subtle"
                :icon="VTTG_SYSTEMS_GUIDE_ICON"
                :label="VTTG_SYSTEMS_GUIDE_LABEL"
              />

              <template #body>
                <VttgGuideSteps :steps="VTTG_SYSTEMS_GUIDE_STEPS" />
              </template>
            </USlideover>
          </div>

          <USelectMenu
            v-model="selectedStatuses"
            multiple
            value-key="value"
            :items="SYSTEM_SUBMISSION_STATUS_ITEMS"
            :search-input="false"
            :placeholder="SYSTEM_STATUS_FILTER_PLACEHOLDER"
            size="md"
            class="w-full"
          />
        </div>
      </template>

      <template #default>
        <div
          v-if="isLoading"
          class="flex flex-col gap-2"
        >
          <USkeleton
            v-for="index in SYSTEM_SUBMISSIONS_SKELETON_COUNT"
            :key="index"
            class="h-16 w-full rounded-xl"
          />
        </div>

        <UiResult
          v-else-if="submissionsError"
          status="error"
          :title="VTTG_SYSTEMS_TITLE"
          :sub-title="errorMessage"
        >
          <template #extra>
            <UButton
              size="md"
              @click.left.exact.prevent="retry"
            >
              {{ SYSTEM_RETRY_LABEL }}
            </UButton>
          </template>
        </UiResult>

        <UiResult
          v-else-if="isEmpty"
          status="info"
          :title="SYSTEM_EMPTY_TITLE"
          :sub-title="SYSTEM_EMPTY_DESCRIPTION"
        />

        <div
          v-else
          class="flex flex-col gap-2"
        >
          <VttgSystemRow
            v-for="submission in submissions"
            :key="submission.id"
            :submission
            :is-opened="submission.id === selectedSubmissionId"
            @select="selectSubmission"
          />

          <UiPagination
            v-if="isPaginationVisible"
            v-model:page="currentPage"
            class="pt-2"
            :total="totalSubmissions"
            :items-per-page="SYSTEM_SUBMISSIONS_PAGE_SIZE"
          />
        </div>
      </template>

      <template #detail>
        <VttgSystemDetailPane
          v-if="selectedSubmission"
          :submission="selectedSubmission"
          :busy="isBusy"
          :is-own="isOwnSelected"
          @close="closeDetail"
          @approve="approve"
          @reject="askToReject"
          @edit="openEdit"
          @refresh="refreshManifest"
          @withdraw="askToWithdraw"
        />

        <div
          v-else
          class="flex h-full w-full flex-col items-center justify-center p-6 text-center select-none"
        >
          <div class="flex max-w-xs flex-col items-center gap-3">
            <UIcon
              :name="SYSTEM_ROW_ICON"
              class="size-10 text-muted"
            />

            <h3 class="text-lg font-semibold text-highlighted">
              {{ SYSTEM_DETAIL_EMPTY_TITLE }}
            </h3>

            <p class="text-sm text-secondary">
              {{ SYSTEM_DETAIL_EMPTY_TEXT }}
            </p>
          </div>
        </div>
      </template>
    </NuxtLayout>

    <!-- Карточка заявки в обычном режиме: выезжающая панель -->
    <USlideover
      v-model:open="isDrawerOpen"
      :close="false"
      :ui="{ content: 'w-full max-w-2xl' }"
    >
      <template #content>
        <VttgSystemDetailPane
          v-if="selectedSubmission"
          :submission="selectedSubmission"
          :busy="isBusy"
          :is-own="isOwnSelected"
          @close="closeDetail"
          @approve="approve"
          @reject="askToReject"
          @edit="openEdit"
          @refresh="refreshManifest"
          @withdraw="askToWithdraw"
        />
      </template>
    </USlideover>

    <VttgSystemFormModal
      v-model:open="isFormOpen"
      :submission="editedSubmission"
      :loading="isBusy"
      @submit="saveSubmission"
    />

    <VttgSystemRejectModal
      v-model:open="isRejectOpen"
      :submission="rejectedSubmission"
      :loading="isBusy"
      @submit="reject"
    />

    <ConfirmDialog
      v-model:open="isWithdrawOpen"
      :title="SYSTEM_WITHDRAW_CONFIRM_TITLE"
      :description="SYSTEM_WITHDRAW_CONFIRM_DESCRIPTION"
      :confirm-label="SYSTEM_WITHDRAW_LABEL"
      confirm-color="error"
      :confirm-icon="SYSTEM_WITHDRAW_ICON"
      :loading="isBusy"
      @confirm="withdraw"
    />
  </div>
</template>
