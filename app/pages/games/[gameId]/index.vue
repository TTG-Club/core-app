<script setup lang="ts">
  import type { CreateGameReportRequest } from '~find-game/model';

  import { omit } from 'es-toolkit';
  import { StatusCodes } from 'http-status-codes';

  import { ACTION_LABELS } from '~/shared/consts';
  import { GAME_BASTIONS_TAB_VALUE } from '~bastion-game/model';
  import { GameBastionsPanel } from '~bastion-game/panel';
  import {
    useFindGameToast,
    useGameDetail,
    useGameReviewTargets,
    useParticipantNames,
    useReceivedGameInvitation,
  } from '~find-game/composables';
  import { GameApplyModal } from '~find-game/form';
  import {
    GameActions,
    GameInactivityAlert,
    GameInviteCard,
    GameOverview,
    GameReviewModal,
    GameSummaryCard,
  } from '~find-game/game';
  import {
    GameInvitationsPanel,
    GameJoinLinkCard,
    JoinByLinkAlert,
    ReceivedInvitationAlert,
  } from '~find-game/invitations';
  import {
    APPLY_LABEL,
    APPLY_OWN_STATUS_LABEL,
    APPLY_PROFILE_REQUIRED_ACTION,
    APPLY_PROFILE_REQUIRED_DESCRIPTION,
    APPLY_PROFILE_REQUIRED_TITLE,
    APPLY_SENT_TOAST,
    APPLY_WITHDRAWN_TOAST,
    FIND_GAME_NOT_FOUND_MESSAGE,
    FIND_GAME_PROFILE_ROUTE,
    FIND_GAME_UNKNOWN_ERROR_MESSAGE,
    GAME_CANCELLED_TOAST,
    GAME_CLOSED_TOAST,
    GAME_COPY_CREATED_TOAST,
    GAME_COPY_NO_CONTACT_ERROR,
    GAME_DELETED_TOAST,
    GAME_DETAIL_TABS,
    GAME_GUEST_NOTICE_DESCRIPTION,
    GAME_GUEST_NOTICE_TITLE,
    GAME_KEPT_ACTIVE_TOAST,
    GAME_LEFT_TOAST,
    GAME_RAISE_ERROR_TITLE,
    GAME_RAISE_LIMIT_HINT,
    GAME_RAISED_TOAST,
    GAME_RECRUITMENT_CLOSED_TOAST,
    GAME_RECRUITMENT_OPENED_TOAST,
    GAME_REPORT_SENT_TOAST,
    GAME_SIGN_IN_LABEL,
    GAMES_NAVIGATION_LABEL,
    GAMES_ROUTE,
    getFindGameErrorMessage,
    getFindGameStatus,
    getGameSeoDescription,
    getNearestPaidSession,
    getNearestSessionStart,
    getSessionPriceLabel,
    INVITATION_TOKEN_QUERY_KEY,
    INVITE_CODE_QUERY_KEY,
    JOIN_BY_LINK_FAILED_TITLE,
    JOIN_BY_LINK_JOINED_TOAST,
    JOIN_CODE_QUERY_KEY,
    joinGameByLink,
    RECEIVED_INVITATION_ACCEPT_LABEL,
    RECEIVED_INVITATION_ACCEPT_TITLE,
    RECEIVED_INVITATION_ACCEPTED_TOAST,
    RECEIVED_INVITATION_DECLINED_TOAST,
    REGISTRATION_REJECTED_REASON_TITLE,
    reportGame,
    REVIEW_OPEN_MASTER_LABEL,
    REVIEW_OPEN_PLAYERS_LABEL,
    REVIEW_OPEN_QUERY_KEY,
    REVIEW_OPEN_QUERY_VALUE,
    SESSION_REGISTRATION_STATUS_COLORS,
    SESSION_REGISTRATION_STATUS_LABELS,
  } from '~find-game/model';
  import {
    GameFinancePanel,
    GameParticipantCards,
    GameRegistrationsPanel,
  } from '~find-game/registrations';
  import { GameSessions } from '~find-game/sessions';
  import { getGameDescriptionText } from '~find-game/ui';
  import { useIsSubscriber } from '~profile/activation/composables';
  import { UiResult } from '~ui/result';
  import { AuthModal } from '~user/auth-modal';

  const route = useRoute();
  const { showError, showSubscriptionLimit, showSuccess } = useFindGameToast();
  const { isAdmin } = useUserRoles();
  const isSubscriber = useIsSubscriber();

  const { watchParticipantNames } = useParticipantNames();

  const gameId = computed(() =>
    typeof route.params.gameId === 'string' ? route.params.gameId : '',
  );

  /**
   * Код приглашения живёт ровно в адресе страницы: он не сохраняется ни в
   * localStorage, ни в аналитике — иначе приватная игра утекла бы вместе с
   * устройством или счётчиком.
   */
  const inviteCode = computed(() => {
    const raw = route.query[INVITE_CODE_QUERY_KEY];

    return typeof raw === 'string' && raw ? raw : null;
  });

  /**
   * Токен приглашения из письма мастера. Как и код приватной игры, живёт
   * только в адресе страницы: по нему отвечают на приглашение без входа.
   */
  const invitationToken = computed(() => {
    const raw = route.query[INVITATION_TOKEN_QUERY_KEY];

    return typeof raw === 'string' && raw ? raw : null;
  });

  /**
   * Код ссылки быстрого входа. Как и код приватной игры, живёт только в
   * адресе страницы и убирается оттуда, как только по нему вошли.
   */
  const joinCode = computed(() => {
    const raw = route.query[JOIN_CODE_QUERY_KEY];

    return typeof raw === 'string' && raw ? raw : null;
  });

  const {
    abilities,
    addSession,
    addSessionSeries,
    applyToGame,
    canApplyWithCurrentProfile,
    changeAttendance,
    cancel,
    cancelSession,
    close,
    closeRecruitment,
    completeSession,
    duplicateSession,
    duplicateGame,
    game,
    gameError,
    gameStatus,
    areSessionsLoading,
    isApplicationProfileLoading,
    isGameLoading,
    keepActive,
    openRecruitment,
    ownParticipationBySession,
    ownRegistration,
    raise,
    refreshAll,
    refreshOwnParticipations,
    remove,
    sessions,
    shouldShowProfileRequirement,
    startSession,
    updateSession,
    withdrawFromGame,
  } = useGameDetail(gameId, inviteCode);

  const isBusy = ref(false);

  const {
    invitation: receivedInvitation,
    isPending: isInvitationPending,
    accept: acceptInvitation,
    decline: declineInvitation,
  } = useReceivedGameInvitation(gameId, invitationToken);

  // Позванному лично приватная игра открыта и без кода, но расписание и
  // заявки сервис читает по коду. Код приходит с приглашением и ставится в
  // адрес один раз: после этого условие `!inviteCode` ложно, и повтора нет.
  watch(receivedInvitation, (invitation) => {
    if (!invitation?.inviteCode || inviteCode.value) {
      return;
    }

    void navigateTo(
      {
        query: {
          ...route.query,
          [INVITE_CODE_QUERY_KEY]: invitation.inviteCode,
        },
      },
      { replace: true },
    );
  });

  const isAuthOpen = ref(false);

  /** Открывает вход на сайт поверх страницы: после входа она остаётся той же. */
  function openSignIn(): void {
    isAuthOpen.value = true;
  }

  /** Гостю по ссылке быстрого входа сначала нужно войти. */
  const shouldShowJoinAlert = computed(
    () => Boolean(joinCode.value) && abilities.value.needsSignIn,
  );

  const isJoiningByLink = ref(false);

  /**
   * Вводит вошедшего в состав по ссылке быстрого входа. Форма заявки не
   * открывается: ссылку раздал сам мастер. Код уходит из адреса при любом
   * исходе, поэтому обновление страницы повторно не входит.
   * @param code Код из ссылки.
   */
  async function joinByLink(code: string): Promise<void> {
    isJoiningByLink.value = true;

    try {
      if (!abilities.value.isMaster) {
        await joinGameByLink(gameId.value, code);
        showSuccess(JOIN_BY_LINK_JOINED_TOAST);
        await handleRegistrationsChanged();
      }
    } catch (error) {
      showError(error, JOIN_BY_LINK_FAILED_TITLE);
    } finally {
      isJoiningByLink.value = false;

      void navigateTo(
        { query: omit(route.query, [JOIN_CODE_QUERY_KEY]) },
        { replace: true },
      );
    }
  }

  // Входим, как только известны игра и пользователь: гостя ждём до входа.
  // Только в браузере — при отрисовке на сервере вход не выполняется.
  watch(
    [joinCode, game, () => abilities.value.needsSignIn],
    ([code, currentGame, needsSignIn]) => {
      if (
        import.meta.server
        || !code
        || !currentGame
        || needsSignIn
        || isJoiningByLink.value
      ) {
        return;
      }

      void joinByLink(code);
    },
    { immediate: true },
  );

  /** Приглашение показывается приглашённому, а не мастеру своей игры. */
  const shownInvitation = computed(() =>
    abilities.value.isMaster ? null : receivedInvitation.value,
  );

  /**
   * Подать заявку мимо приглашения нельзя: место для игрока уже держит
   * приглашение, и вторая заявка заняла бы ещё одно.
   */
  const canApplyDirectly = computed(
    () => abilities.value.canApply && !isInvitationPending.value,
  );

  /**
   * Оценки за игру. Гостю оценивать некого, поэтому список целей грузится
   * только вошедшему: игроку — мастер, мастеру — сыгравшие игроки.
   */
  const reviewGameId = computed(() =>
    abilities.value.needsSignIn ? null : (game.value?.id ?? null),
  );

  const {
    targets: reviewTargets,
    hasTargets: hasReviewTargets,
    hasUnreviewed: hasUnreviewedTargets,
    isMasterReview,
    refresh: refreshReviewTargets,
  } = useGameReviewTargets(reviewGameId);

  const isReviewOpen = ref(false);

  const reviewButtonLabel = computed(() =>
    isMasterReview.value ? REVIEW_OPEN_MASTER_LABEL : REVIEW_OPEN_PLAYERS_LABEL,
  );

  // Кнопка зовёт, пока кто-то не оценён, и уходит в тень, когда оценки
  // поставлены: поправить их можно, но это уже не главное действие.
  const reviewButtonVariant = computed(() =>
    hasUnreviewedTargets.value ? 'solid' : 'outline',
  );

  /** Пришли из напоминания об оценке: окно открывается само. */
  const isReviewRequested = computed(
    () => route.query[REVIEW_OPEN_QUERY_KEY] === REVIEW_OPEN_QUERY_VALUE,
  );

  // Окно открывается один раз: параметр тут же убирается из адреса, поэтому
  // повторного срабатывания после закрытия окна нет.
  watch(
    [isReviewRequested, hasReviewTargets],
    ([requested, hasTargets]) => {
      if (!requested || !hasTargets) {
        return;
      }

      isReviewOpen.value = true;

      void navigateTo(
        { query: omit(route.query, [REVIEW_OPEN_QUERY_KEY]) },
        { replace: true },
      );
    },
    { immediate: true },
  );

  /** Открывает окно оценки за игру. */
  function openReview(): void {
    isReviewOpen.value = true;
  }

  const isNotFound = computed(
    () => getFindGameStatus(gameError.value) === StatusCodes.NOT_FOUND,
  );

  const isError = computed(() => gameStatus.value === 'error');

  /**
   * Срок автоотмены брошенной игры. Сервис отдаёт его только мастеру, но
   * вопрос уместен лишь у открытой игры — у закрытой отменять уже нечего.
   */
  const autoCancelAt = computed(() =>
    abilities.value.isMaster && game.value?.status === 'OPEN'
      ? game.value.autoCancelAt
      : null,
  );

  /**
   * Строка столбцов страницы: вопрос об актуальности и приглашение мастера
   * занимают первую во всю ширину, чтобы и на телефоне их увидели раньше
   * сводки.
   */
  const columnRowClass = computed(() =>
    autoCancelAt.value || shownInvitation.value || shouldShowJoinAlert.value
      ? 'lg:row-start-2'
      : 'lg:row-start-1',
  );

  const detailTabs = computed(() => {
    const showFinance =
      abilities.value.canReviewRegistrations && game.value?.costType === 'PAID';

    // Бастионы игры видят её участники: мастер и игроки с одобренной заявкой —
    // остальным core-api всё равно ответит 403. Пока бастионы открыты только
    // админам.
    const showBastions =
      isAdmin.value
      && (abilities.value.isMaster || abilities.value.isApprovedPlayer);

    return GAME_DETAIL_TABS.filter(
      (tab) =>
        (tab.value !== 'finance' || showFinance)
        && (tab.value !== GAME_BASTIONS_TAB_VALUE || showBastions),
    );
  });

  /**
   * Ближайшая встреча для сводки. Своё поле игры сервис заполняет только в
   * выдаче каталога, поэтому здесь дата считается по загруженному расписанию,
   * а поле игры остаётся запасным путём — оно всё, что есть у гостя.
   */
  const nextSessionAt = computed(
    () => getNearestSessionStart(sessions.value, Date.now()) ?? null,
  );

  /** Цена ближайшей платной встречи: пробная бесплатная её не подменяет. */
  const nextPaidSessionPrice = computed(() => {
    const session = getNearestPaidSession(sessions.value, Date.now());

    return session ? getSessionPriceLabel(session) : null;
  });

  useSeoMeta({
    title: () => game.value?.title ?? GAMES_NAVIGATION_LABEL,
    // Цена за сессию идёт в описание, чтобы она была видна в превью ссылки.
    description: () =>
      game.value
        ? getGameSeoDescription(
            game.value,
            getGameDescriptionText(game.value.description),
          )
        : '',
  });

  // Мастера подписываем именем из core-api: сервис поиска игр имён не хранит,
  // а сырой UUID пользователю ничего не говорит.
  watchParticipantNames(() => (game.value ? [game.value.masterId] : []));

  /**
   * Выполняет действие мастера или модератора с уведомлением о результате.
   * @param successTitle Заголовок уведомления об успехе.
   * @param action Само действие.
   */
  async function runAction(
    successTitle: string,
    action: () => Promise<void>,
  ): Promise<boolean> {
    isBusy.value = true;

    try {
      await action();

      showSuccess(successTitle);

      return true;
    } catch (error) {
      showError(error);

      return false;
    } finally {
      isBusy.value = false;
    }
  }

  /** Завершает игру. */
  function handleClose(): void {
    runAction(GAME_CLOSED_TOAST, close);
  }

  /** Отмечает игру несостоявшейся. */
  function handleCancel(): void {
    runAction(GAME_CANCELLED_TOAST, cancel);
  }

  /** Поднимает игру в каталоге. */
  async function handleRaise(): Promise<void> {
    isBusy.value = true;

    try {
      await raise();

      showSuccess(GAME_RAISED_TOAST);
    } catch (error) {
      // Отказ 429 — суточная норма поднятий кончилась. Без подписки её можно
      // расширить, поэтому уведомление ведёт к оформлению.
      const isRaiseLimit =
        getFindGameStatus(error) === StatusCodes.TOO_MANY_REQUESTS;

      if (isRaiseLimit && !isSubscriber.value) {
        showSubscriptionLimit(
          error,
          GAME_RAISE_ERROR_TITLE,
          GAME_RAISE_LIMIT_HINT,
        );
      } else {
        showError(error);
      }
    } finally {
      isBusy.value = false;
    }
  }

  /** Передаёт жалобу и сообщает об успешной постановке в очередь. */
  function handleReport(request: CreateGameReportRequest): void {
    const reportedGame = game.value;

    if (!reportedGame) {
      return;
    }

    runAction(GAME_REPORT_SENT_TOAST, () =>
      reportGame(reportedGame.id, request),
    );
  }

  /** Подтверждает, что игра ещё актуальна: автоотмена снимается. */
  function handleKeepActive(): void {
    runAction(GAME_KEPT_ACTIVE_TOAST, keepActive);
  }

  /** Закрывает набор: объявление уходит из поиска, игра у своих остаётся. */
  function handleCloseRecruitment(): void {
    runAction(GAME_RECRUITMENT_CLOSED_TOAST, closeRecruitment);
  }

  /** Открывает набор снова. */
  function handleOpenRecruitment(): void {
    runAction(GAME_RECRUITMENT_OPENED_TOAST, openRecruitment);
  }

  /**
   * Блокирует игру мягким удалением и возвращает в каталог: страницы больше нет.
   * @param reason Причина для административного аудита.
   */
  async function handleRemove(reason: string): Promise<void> {
    const removed = await runAction(GAME_DELETED_TOAST, () => remove(reason));

    if (removed) {
      await navigateTo(GAMES_ROUTE);
    }
  }

  /**
   * Создаёт сессию и обновляет участие: принятый в игру попадает в новую
   * встречу сразу, без отдельной заявки.
   * @param request Параметры сессии.
   */
  async function handleCreateSession(
    ...args: Parameters<typeof addSession>
  ): Promise<void> {
    await addSession(...args);
    await refreshOwnParticipations();
  }

  /**
   * Заводит серию встреч и обновляет участие: принятый в игру попадает во все
   * созданные встречи сразу.
   * @param args Расписание серии.
   */
  async function handleCreateSeries(
    ...args: Parameters<typeof addSessionSeries>
  ): Promise<void> {
    await addSessionSeries(...args);
    await refreshOwnParticipations();
  }

  /**
   * Копирует сессию и обновляет участие.
   * @param args Сессия-источник и параметры копии.
   */
  async function handleCopySession(
    ...args: Parameters<typeof duplicateSession>
  ): Promise<void> {
    await duplicateSession(...args);
    await refreshOwnParticipations();
  }

  /** Создаёт пустую копию игры и открывает её страницу. */
  async function handleDuplicateGame(): Promise<void> {
    if (game.value && !game.value.masterChatUrl) {
      showError(GAME_COPY_NO_CONTACT_ERROR);

      return;
    }

    isBusy.value = true;

    try {
      const copiedGameId = await duplicateGame();

      if (!copiedGameId) {
        return;
      }

      showSuccess(GAME_COPY_CREATED_TOAST);
      await navigateTo(`${GAMES_ROUTE}/${copiedGameId}`);
    } catch (error) {
      showError(error);
    } finally {
      isBusy.value = false;
    }
  }

  /**
   * Перечитывает всё после решения мастера: меняются и занятые места игры, и
   * состав незакрытых сессий.
   */
  async function handleRegistrationsChanged(): Promise<void> {
    await refreshAll();
    await refreshOwnParticipations();
  }

  const isApplyOpen = ref(false);

  /** Открывает окно заявки в игру. */
  function openApply(): void {
    if (!canApplyWithCurrentProfile.value) {
      return;
    }

    isApplyOpen.value = true;
  }

  /**
   * Подаёт заявку в игру.
   * @param request Как игрок представил персонажа.
   */
  async function handleApply(
    ...args: Parameters<typeof applyToGame>
  ): Promise<void> {
    const applied = await runAction(APPLY_SENT_TOAST, () =>
      applyToGame(...args),
    );

    if (applied) {
      isApplyOpen.value = false;
    }
  }

  const isAcceptInvitationOpen = ref(false);

  /** Открывает окно принятия приглашения: мастеру нужны персонаж и контакты. */
  function openAcceptInvitation(): void {
    isAcceptInvitationOpen.value = true;
  }

  /**
   * Принимает приглашение: игрок сразу входит в состав, поэтому
   * перечитываются и игра, и участие в сессиях.
   * @param request Как игрок представил персонажа.
   */
  async function handleAcceptInvitation(
    ...args: Parameters<typeof acceptInvitation>
  ): Promise<void> {
    const accepted = await runAction(
      RECEIVED_INVITATION_ACCEPTED_TOAST,
      async () => {
        await acceptInvitation(...args);
        await handleRegistrationsChanged();
      },
    );

    if (accepted) {
      isAcceptInvitationOpen.value = false;
    }
  }

  /** Отказывается от приглашения: место в игре освобождается. */
  function handleDeclineInvitation(): void {
    runAction(RECEIVED_INVITATION_DECLINED_TOAST, async () => {
      await declineInvitation();
      await refreshAll();
    });
  }

  /** Отзывает собственную заявку; принятый игрок этим же выходит из игры. */
  function handleWithdraw(): void {
    runAction(
      abilities.value.isApprovedPlayer
        ? GAME_LEFT_TOAST
        : APPLY_WITHDRAWN_TOAST,
      withdrawFromGame,
    );
  }
</script>

<template>
  <NuxtLayout
    name="detail"
    :title="game?.title"
  >
    <template #actions>
      <GameActions
        v-if="game"
        :abilities="abilities"
        :game-id="game.id"
        :busy="isBusy"
        @close="handleClose"
        @duplicate="handleDuplicateGame"
        @close-recruitment="handleCloseRecruitment"
        @open-recruitment="handleOpenRecruitment"
        @cancel="handleCancel"
        @raise="handleRaise"
        @report="handleReport"
        @remove="handleRemove"
      />

      <UTooltip :text="ACTION_LABELS.close">
        <UButton
          :to="GAMES_ROUTE"
          color="neutral"
          variant="ghost"
          icon="tabler:x"
          :aria-label="ACTION_LABELS.close"
        />
      </UTooltip>
    </template>

    <template #default>
      <div
        v-if="isGameLoading"
        class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start"
      >
        <div class="flex flex-col gap-4 lg:col-start-2 lg:row-start-1">
          <USkeleton class="aspect-video w-full rounded-xl" />

          <USkeleton class="h-56 w-full rounded-xl" />
        </div>

        <div class="flex flex-col gap-4 lg:col-start-1 lg:row-start-1">
          <USkeleton class="h-48 w-full rounded-xl" />

          <USkeleton class="h-64 w-full rounded-xl" />
        </div>
      </div>

      <UiResult
        v-else-if="isNotFound"
        status="404"
        :title="FIND_GAME_NOT_FOUND_MESSAGE"
      >
        <template #extra>
          <UButton
            :to="GAMES_ROUTE"
            :label="GAMES_NAVIGATION_LABEL"
          />
        </template>
      </UiResult>

      <UiResult
        v-else-if="isError || !game"
        status="error"
        :title="FIND_GAME_UNKNOWN_ERROR_MESSAGE"
        :sub-title="getFindGameErrorMessage(gameError)"
      >
        <template #extra>
          <UButton
            icon="tabler:refresh"
            :label="GAMES_NAVIGATION_LABEL"
            @click.left.exact.prevent="refreshAll()"
          />
        </template>
      </UiResult>

      <!--
        Страница объявления в два столбца: слева читают — описание, требования
        и расписание, справа решают — обложка, условия, мастер и кнопка
        заявки. На телефоне сводка идёт первой: сначала «что за игра и во
        сколько», потом длинный текст.
      -->
      <div
        v-else
        class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start"
      >
        <div
          v-if="autoCancelAt || shownInvitation || shouldShowJoinAlert"
          class="flex flex-col gap-4 lg:col-span-2"
        >
          <GameInactivityAlert
            v-if="autoCancelAt"
            :auto-cancel-at="autoCancelAt"
            :busy="isBusy"
            @keep-active="handleKeepActive"
          />

          <ReceivedInvitationAlert
            v-if="shownInvitation"
            :invitation="shownInvitation"
            :is-signed-in="!abilities.needsSignIn"
            :busy="isBusy"
            @accept="openAcceptInvitation"
            @decline="handleDeclineInvitation"
            @sign-in="openSignIn"
          />

          <JoinByLinkAlert
            v-if="shouldShowJoinAlert"
            @sign-in="openSignIn"
          />
        </div>

        <div
          class="flex flex-col gap-4 lg:col-start-2"
          :class="columnRowClass"
        >
          <GameSummaryCard
            :game="game"
            :next-session-at="nextSessionAt"
            :next-paid-session-price="nextPaidSessionPrice"
          >
            <template #actions>
              <div
                v-if="!abilities.needsSignIn"
                class="flex flex-col gap-2 border-t border-default pt-4"
              >
                <UButton
                  v-if="hasReviewTargets"
                  block
                  icon="tabler:thumb-up"
                  :variant="reviewButtonVariant"
                  :label="reviewButtonLabel"
                  @click.left.exact.prevent="openReview"
                />

                <UButton
                  v-if="canApplyDirectly"
                  block
                  icon="tabler:send"
                  :loading="isApplicationProfileLoading"
                  :disabled="isBusy || !canApplyWithCurrentProfile"
                  :label="APPLY_LABEL"
                  @click.left.exact.prevent="openApply"
                />

                <UAlert
                  v-if="shouldShowProfileRequirement"
                  color="warning"
                  variant="subtle"
                  icon="tabler:user-exclamation"
                  :title="APPLY_PROFILE_REQUIRED_TITLE"
                  :description="APPLY_PROFILE_REQUIRED_DESCRIPTION"
                >
                  <template #actions>
                    <UButton
                      :to="FIND_GAME_PROFILE_ROUTE"
                      color="warning"
                      variant="soft"
                      size="sm"
                      icon="tabler:user-edit"
                      :label="APPLY_PROFILE_REQUIRED_ACTION"
                    />
                  </template>
                </UAlert>

                <div
                  v-if="ownRegistration"
                  class="flex items-center justify-between gap-2 text-sm"
                >
                  <span class="text-muted">{{ APPLY_OWN_STATUS_LABEL }}</span>

                  <UBadge
                    :color="
                      SESSION_REGISTRATION_STATUS_COLORS[ownRegistration.status]
                    "
                    variant="subtle"
                    size="sm"
                    :label="
                      SESSION_REGISTRATION_STATUS_LABELS[ownRegistration.status]
                    "
                  />
                </div>

                <!-- Отказ без объяснений выглядит молчанием, поэтому названную
                  мастером причину игрок видит рядом со статусом заявки -->
                <UAlert
                  v-if="ownRegistration?.rejectionReason"
                  color="error"
                  variant="subtle"
                  icon="tabler:message-off"
                  :title="REGISTRATION_REJECTED_REASON_TITLE"
                  :description="ownRegistration.rejectionReason"
                />
              </div>
            </template>
          </GameSummaryCard>

          <GameInviteCard
            v-if="game.inviteCode"
            :game-id="game.id"
            :invite-code="game.inviteCode"
          />

          <GameJoinLinkCard
            v-if="abilities.isMaster && game.status === 'OPEN'"
            :game-id="game.id"
            :invite-code="game.inviteCode"
            :recruitment-closed="game.recruitmentClosed"
          />
        </div>

        <div
          class="flex flex-col gap-4 lg:col-start-1"
          :class="columnRowClass"
        >
          <GameOverview :game="game" />

          <!-- Гостю расписание не отдаётся сервисом, поэтому на его месте
            стоит приглашение войти: иначе непонятно, есть ли встречи вообще -->
          <div
            v-if="abilities.needsSignIn"
            class="rounded-xl border border-default bg-elevated p-4 sm:p-5"
          >
            <UiResult
              status="info"
              :title="GAME_GUEST_NOTICE_TITLE"
              :sub-title="GAME_GUEST_NOTICE_DESCRIPTION"
            >
              <template #extra>
                <UButton
                  icon="tabler:login"
                  :label="GAME_SIGN_IN_LABEL"
                  @click.left.exact.prevent="openSignIn"
                />
              </template>
            </UiResult>
          </div>

          <template v-else>
            <UTabs
              :key="game.id"
              :items="detailTabs"
              :default-value="detailTabs[0]?.value"
              variant="link"
              :unmount-on-hide="false"
              :ui="{ list: 'justify-start', content: 'pt-5' }"
            >
              <template #participants>
                <div
                  v-if="abilities.canReviewRegistrations"
                  class="flex flex-col gap-4"
                >
                  <GameInvitationsPanel
                    :game="game"
                    @changed="handleRegistrationsChanged"
                  />

                  <GameRegistrationsPanel
                    :game="game"
                    @changed="handleRegistrationsChanged"
                  />
                </div>

                <GameParticipantCards
                  v-else
                  :game-id="game.id"
                  :game="game"
                  :own-registration="ownRegistration"
                  :change-attendance="changeAttendance"
                  :busy="isBusy"
                  @withdraw="handleWithdraw"
                />
              </template>

              <template #sessions>
                <GameSessions
                  :game="game"
                  :sessions="sessions"
                  :abilities="abilities"
                  :participation-by-session="ownParticipationBySession"
                  :create-session="handleCreateSession"
                  :create-session-series="handleCreateSeries"
                  :copy-session="handleCopySession"
                  :change-attendance="changeAttendance"
                  :complete-session="completeSession"
                  :cancel-session="cancelSession"
                  :start-session="startSession"
                  :update-session="updateSession"
                  :loading="areSessionsLoading"
                  @refresh="handleRegistrationsChanged"
                />
              </template>

              <template #finance>
                <GameFinancePanel :game="game" />
              </template>

              <template #bastions>
                <GameBastionsPanel :game-id="game.id" />
              </template>
            </UTabs>

            <GameApplyModal
              v-model:open="isApplyOpen"
              :game="game"
              :loading="isBusy"
              @submit="handleApply"
            />

            <GameApplyModal
              v-model:open="isAcceptInvitationOpen"
              :game="game"
              :loading="isBusy"
              :title="RECEIVED_INVITATION_ACCEPT_TITLE"
              :submit-label="RECEIVED_INVITATION_ACCEPT_LABEL"
              @submit="handleAcceptInvitation"
            />

            <GameReviewModal
              v-model:open="isReviewOpen"
              :game="game"
              :targets="reviewTargets"
              @saved="refreshReviewTargets"
            />
          </template>
        </div>
      </div>

      <AuthModal v-model="isAuthOpen" />
    </template>
  </NuxtLayout>
</template>
