<script setup lang="ts">
  import type { PlayerBastion } from '~bastion-game/model';

  import { StatusCodes } from 'http-status-codes';

  import { Role } from '~/shared/types';
  import {
    BastionActionsBar,
    BastionDefenseWalls,
    BastionGuests,
    BastionJournal,
    BastionLastTurn,
    BastionOverview,
    BastionPendingEvents,
  } from '~bastion-game/activity';
  import { useClientLoading } from '~bastion-game/composables';
  import { MemberFacilitiesCard } from '~bastion-game/facilities';
  import {
    activatePlayerBastion,
    BASTION_DETAIL_LABELS,
    BASTION_EDIT_LABELS,
    BASTION_GAME_LABELS,
    fetchBastionActivity,
    fetchPlayerBastion,
    getBastionDataKey,
    getBastionErrorMessage,
    getBastionPlanRoute,
    getGameRoute,
    MY_BASTIONS_ROUTE,
    PLAN_LABELS,
  } from '~bastion-game/model';
  import { UiResult } from '~ui/result';

  // Бастионы пока открыты только админам
  definePageMeta({
    auth: { roles: [Role.ADMIN] },
  });

  const route = useRoute();

  const bastionId = computed(() =>
    typeof route.params.bastionId === 'string' ? route.params.bastionId : '',
  );

  const {
    data: bastion,
    status,
    error,
  } = useAsyncData(
    () => getBastionDataKey('bastion', bastionId.value),
    () => fetchPlayerBastion(bastionId.value),
    { server: false, lazy: true },
  );

  /** Журнал бастиона: приказы, ходы и движения казны. */
  const { data: activity, refresh: refreshActivity } = useAsyncData(
    () => getBastionDataKey('activity', bastionId.value),
    () => fetchBastionActivity(bastionId.value),
    { server: false, lazy: true },
  );

  useSeoMeta({
    title: () => bastion.value?.name ?? BASTION_DETAIL_LABELS.seoTitle,
    robots: 'noindex',
  });

  /** Назад — в игру, если бастион в ней, иначе к своим бастионам. */
  const backRoute = computed(() =>
    bastion.value?.gameId
      ? getGameRoute(bastion.value.gameId)
      : MY_BASTIONS_ROUTE,
  );

  const backLabel = computed(() =>
    bastion.value?.gameId
      ? BASTION_DETAIL_LABELS.back
      : BASTION_DETAIL_LABELS.backToMine,
  );

  const planRoute = computed(() => getBastionPlanRoute(bastionId.value));

  const toast = useToast();
  const isActivating = ref(false);

  /** Режим редактирования: стройка, новые и разрушение сооружений, стены. */
  const isEditing = ref(false);

  /** Редактировать есть что: бастион не в архиве, и открывший может строить. */
  const canToggleEditing = computed(
    () =>
      !!bastion.value
      && bastion.value.status !== 'ARCHIVED'
      && (bastion.value.canEdit
        || bastion.value.members.some(
          (member) => member.canGiveOrders || member.canEditFacilities,
        )),
  );

  const editButtonLabel = computed(() =>
    isEditing.value ? BASTION_EDIT_LABELS.done : BASTION_EDIT_LABELS.edit,
  );

  const editButtonIcon = computed(() =>
    isEditing.value ? 'tabler:check' : 'tabler:pencil',
  );

  const editButtonVariant = computed(() =>
    isEditing.value ? 'solid' : 'subtle',
  );

  const editButtonColor = computed(() =>
    isEditing.value ? 'primary' : 'neutral',
  );

  /** Заголовок над персонажами нужен, когда их несколько или нет ни одного. */
  const isMembersTitleShown = computed(
    () => bastion.value?.members.length !== 1,
  );

  /** Журнал появляется с запуском бастиона: до этого писать в него нечего. */
  const isJournalShown = computed(
    () => !!bastion.value && bastion.value.status !== 'SETUP',
  );

  const layoutClass = computed(() =>
    isJournalShown.value ? 'xl:grid-cols-[minmax(0,1fr)_22rem]' : '',
  );

  const isLoading = useClientLoading(status);

  /** Название бастиона, а пока оно грузится — заглушка. */
  const pageTitle = computed(() =>
    isLoading.value ? undefined : bastion.value?.name,
  );

  /** Тот, кто ведёт бастион, может запустить его, пока тот в закладке. */
  const canActivate = computed(
    () => !!bastion.value?.canManage && bastion.value.status === 'SETUP',
  );

  /** Запускает бастион: закладка закончена, начинаются ходы. */
  async function activate(): Promise<void> {
    isActivating.value = true;

    try {
      bastion.value = await activatePlayerBastion(bastionId.value);
      await refreshActivity();
      toast.add({ title: BASTION_DETAIL_LABELS.activated, color: 'success' });
    } catch (activationError) {
      toast.add({
        title: BASTION_DETAIL_LABELS.activateError,
        description: getBastionErrorMessage(
          activationError,
          BASTION_DETAIL_LABELS.activateError,
        ),
        color: 'error',
      });
    } finally {
      isActivating.value = false;
    }
  }

  /**
   * Подменяет бастион ответом сервера после правки: в нём новая версия, и
   * следующая правка не упрётся в 409.
   *
   * @param updated Бастион после сохранения.
   */
  async function handleUpdated(updated: PlayerBastion): Promise<void> {
    bastion.value = updated;
    await refreshActivity();
  }

  /** Что случилось: чужой бастион, бастиона нет или сбой. */
  const errorTitle = computed(() => {
    switch (error.value?.statusCode) {
      case StatusCodes.FORBIDDEN:
        return BASTION_DETAIL_LABELS.forbidden;
      case StatusCodes.NOT_FOUND:
        return BASTION_DETAIL_LABELS.notFound;
      default:
        return BASTION_DETAIL_LABELS.loadError;
    }
  });

  /** Текст сервера под заголовком, если он добавляет подробности. */
  const errorDetails = computed(() => {
    const message = getBastionErrorMessage(error.value, errorTitle.value);

    return message === errorTitle.value ? undefined : message;
  });
</script>

<template>
  <NuxtLayout
    name="detail"
    :title="pageTitle"
  >
    <template #actions>
      <UButton
        :to="backRoute"
        icon="tabler:arrow-left"
        color="neutral"
        variant="ghost"
      >
        {{ backLabel }}
      </UButton>
    </template>

    <div class="flex flex-col gap-4">
      <template v-if="isLoading">
        <USkeleton class="h-32" />

        <USkeleton class="h-72" />
      </template>

      <UiResult
        v-else-if="status === 'error' || !bastion"
        status="error"
        :title="errorTitle"
        :sub-title="errorDetails"
      />

      <template v-else>
        <BastionOverview
          :bastion
          :activity="activity ?? undefined"
          @updated="handleUpdated"
        >
          <template #actions>
            <BastionActionsBar
              :bastion
              :activity="activity ?? undefined"
              @updated="handleUpdated"
            />

            <UButton
              v-if="canActivate"
              icon="tabler:player-play"
              :loading="isActivating"
              @click.left.exact.prevent="activate"
            >
              {{ BASTION_DETAIL_LABELS.activate }}
            </UButton>

            <UButton
              :to="planRoute"
              icon="tabler:map-2"
              variant="subtle"
              class="sm:ml-auto"
            >
              {{ PLAN_LABELS.open }}
            </UButton>

            <UTooltip
              v-if="canToggleEditing"
              :text="BASTION_EDIT_LABELS.hint"
            >
              <UButton
                :icon="editButtonIcon"
                :variant="editButtonVariant"
                :color="editButtonColor"
                @click.left.exact.prevent="isEditing = !isEditing"
              >
                {{ editButtonLabel }}
              </UButton>
            </UTooltip>
          </template>
        </BastionOverview>

        <p
          v-if="canActivate"
          class="text-sm text-muted"
        >
          {{ BASTION_DETAIL_LABELS.activateHint }}
        </p>

        <div
          class="grid gap-4"
          :class="layoutClass"
        >
          <div class="flex min-w-0 flex-col gap-4">
            <BastionLastTurn
              :bastion
              :activity="activity ?? undefined"
              @updated="handleUpdated"
            />

            <BastionPendingEvents
              :bastion
              :activity="activity ?? undefined"
              @updated="handleUpdated"
            />

            <h2
              v-if="isMembersTitleShown"
              class="text-base font-semibold text-highlighted"
            >
              {{ BASTION_DETAIL_LABELS.members }}
            </h2>

            <p
              v-if="!bastion.members.length"
              class="text-sm text-muted"
            >
              {{ BASTION_GAME_LABELS.noMembers }}
            </p>

            <MemberFacilitiesCard
              v-for="member in bastion.members"
              :key="member.id"
              :bastion
              :member
              :activity="activity ?? undefined"
              :editing="isEditing"
              @updated="handleUpdated"
            />
          </div>

          <aside
            v-if="isJournalShown"
            class="flex min-w-0 flex-col gap-4 xl:sticky xl:top-4 xl:self-start"
          >
            <BastionGuests
              :bastion
              @updated="handleUpdated"
            />

            <BastionDefenseWalls
              :bastion
              :editing="isEditing"
              @updated="handleUpdated"
            />

            <BastionJournal
              :bastion
              :activity="activity ?? undefined"
              @updated="handleUpdated"
            />
          </aside>
        </div>
      </template>
    </div>
  </NuxtLayout>
</template>
