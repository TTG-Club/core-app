<script setup lang="ts">
  import type { FormError, FormErrorEvent } from '@nuxt/ui';

  import type { CreateGameRequest, Game, GameFormState } from '../model';

  import { StatusCodes } from 'http-status-codes';

  import { useIsSubscriber } from '~profile/activation/composables';
  import { MarkupEditor } from '~ui/markup-editor';
  import { UploadImage } from '~ui/upload';
  import { VTTG_SUBSCRIPTION_LIMIT_ACTION } from '~vttg/model';
  import { VttgSubscriptionLimitHint } from '~vttg/ui';

  import {
    useCityDictionary,
    useFindGameToast,
    useGameGenres,
    useGameSystems,
  } from '../composables';
  import {
    CANCEL_LABEL,
    CONTACT_MESSENGER_LABELS,
    CONTACT_MESSENGERS,
    createGame,
    createGameRequestSchema,
    GAME_AGE_MAX,
    GAME_AGE_MIN,
    GAME_CITY_MAX_LENGTH,
    GAME_COST_TYPE_LABELS,
    GAME_COST_TYPES,
    GAME_CUSTOM_SYSTEM_CODE,
    GAME_CUSTOM_SYSTEM_MAX_LENGTH,
    GAME_DEFAULT_MAX_PLAYERS,
    GAME_DEFAULT_ONLINE_PLATFORM,
    GAME_DEFAULT_PLAYERS_TO_START,
    GAME_DEFAULT_SYSTEM,
    GAME_DURATION_TYPE_LABELS,
    GAME_DURATION_TYPES,
    GAME_EDIT_COST_LOCKED_HINT,
    GAME_EDIT_VISIBILITY_HINT,
    GAME_FIELD_AGE_HINT,
    GAME_FIELD_CITY_HINT,
    GAME_FIELD_CITY_LABEL,
    GAME_FIELD_CITY_PLACEHOLDER,
    GAME_FIELD_COMPLETE_PLAYER_PROFILE_HINT,
    GAME_FIELD_COMPLETE_PLAYER_PROFILE_LABEL,
    GAME_FIELD_CONTACT_MESSENGERS_HINT,
    GAME_FIELD_CONTACT_MESSENGERS_LABEL,
    GAME_FIELD_COST_HINT,
    GAME_FIELD_COST_LABEL,
    GAME_FIELD_CROSSPLAY_LABEL,
    GAME_FIELD_CUSTOM_GENRE_LABEL,
    GAME_FIELD_CUSTOM_GENRE_PLACEHOLDER,
    GAME_FIELD_CUSTOM_SYSTEM_LABEL,
    GAME_FIELD_CUSTOM_SYSTEM_PLACEHOLDER,
    GAME_FIELD_DESCRIPTION_LABEL,
    GAME_FIELD_DESCRIPTION_PLACEHOLDER,
    GAME_FIELD_DURATION_LABEL,
    GAME_FIELD_GAME_CHAT_HINT,
    GAME_FIELD_GAME_CHAT_LABEL,
    GAME_FIELD_GAME_CHAT_PLACEHOLDER,
    GAME_FIELD_GENRE_LABEL,
    GAME_FIELD_GENRE_PLACEHOLDER,
    GAME_FIELD_GENRE_SEARCH_PLACEHOLDER,
    GAME_FIELD_IMAGE_HINT,
    GAME_FIELD_IMAGE_LABEL,
    GAME_FIELD_MASTER_CHAT_HINT,
    GAME_FIELD_MASTER_CHAT_LABEL,
    GAME_FIELD_MASTER_CHAT_PLACEHOLDER,
    GAME_FIELD_MAX_AGE_LABEL,
    GAME_FIELD_MAX_PLAYERS_HINT,
    GAME_FIELD_MAX_PLAYERS_LABEL,
    GAME_FIELD_MAX_PLAYERS_LIMIT_HINT,
    GAME_FIELD_MIN_AGE_LABEL,
    GAME_FIELD_ONLINE_PLATFORM_LABEL,
    GAME_FIELD_PLAYERS_TO_START_LABEL,
    GAME_FIELD_PRICE_LABEL,
    GAME_FIELD_REQUIREMENTS_LABEL,
    GAME_FIELD_REQUIREMENTS_PLACEHOLDER,
    GAME_FIELD_STARTING_LEVEL_LABEL,
    GAME_FIELD_SYSTEM_LABEL,
    GAME_FIELD_SYSTEM_SEARCH_PLACEHOLDER,
    GAME_FIELD_TITLE_LABEL,
    GAME_FIELD_TITLE_PLACEHOLDER,
    GAME_FIELD_TYPE_LABEL,
    GAME_FIELD_VENUE_HINT,
    GAME_FIELD_VENUE_LABEL,
    GAME_FIELD_VENUE_PLACEHOLDER,
    GAME_FIELD_VIRTUAL_TABLE_HINT,
    GAME_FIELD_VIRTUAL_TABLE_LABEL,
    GAME_FIELD_VIRTUAL_TABLE_PLACEHOLDER,
    GAME_FIELD_VISIBILITY_HINT,
    GAME_FIELD_VISIBILITY_LABEL,
    GAME_FORM_AGE_ERROR,
    GAME_FORM_CREATED_TOAST,
    GAME_FORM_FORMAT_SECTION,
    GAME_FORM_LEAVE_LABEL,
    GAME_FORM_LEAVE_TITLE,
    GAME_FORM_LIMIT_HINT,
    GAME_FORM_MAIN_SECTION,
    GAME_FORM_PLAYERS_ERROR,
    GAME_FORM_PLAYERS_SECTION,
    GAME_FORM_REQUIRED_ERROR,
    GAME_FORM_SCHEDULE_SECTION,
    GAME_FORM_STAY_LABEL,
    GAME_FORM_SUBMIT_HINT_UPLOADING,
    GAME_FORM_SUBMIT_LABEL,
    GAME_FORM_UNSAVED_WARNING,
    GAME_FORM_UPDATED_TOAST,
    GAME_GENRE_MAX_LENGTH,
    GAME_IMAGE_MAX_SIZE,
    GAME_IMAGE_SECTION,
    GAME_LINKS_TITLE,
    GAME_ONLINE_PLATFORM_LABELS,
    GAME_ONLINE_PLATFORMS,
    GAME_PLAYERS_FREE_MAX,
    GAME_PLAYERS_MAX,
    GAME_PLAYERS_MIN,
    GAME_REQUIREMENTS_MAX_LENGTH,
    GAME_STARTING_LEVEL_MAX,
    GAME_STARTING_LEVEL_MIN,
    GAME_TITLE_MAX_LENGTH,
    GAME_TYPE_LABELS,
    GAME_TYPES,
    GAME_URL_MAX_LENGTH,
    GAME_VENUE_MAX_LENGTH,
    GAME_VISIBILITIES,
    GAME_VISIBILITY_LABELS,
    GAMES_ROUTE,
    getFindGameErrorMessage,
    getFindGameStatus,
    normalizeGenres,
    SESSION_CURRENCY_LABEL,
    SESSION_CURRENCY_OPTIONS,
    SESSION_CURRENCY_PLACEHOLDER,
    SESSION_DEFAULT_CURRENCY,
    SESSION_DEFAULT_PAYMENT_TYPE,
    SESSION_PAYMENT_TYPE_LABEL,
    SESSION_PAYMENT_TYPE_LABELS,
    SESSION_PAYMENT_TYPES,
    SESSION_PRICE_FORMAT,
    SESSION_PRICE_MIN,
    SESSION_PRICE_STEP,
    toGameScheduleRequest,
    updateGame,
  } from '../model';
  import { GameCover } from '../ui';
  import { GameScheduleField, GameSourcesField } from './ui';

  /**
   * Форма одна на создание и редактирование: поля и правила у них совпадают,
   * а расходятся только источник начальных значений и запрос при отправке.
   */
  const { game = null, hasSessions = false } = defineProps<{
    /** Редактируемая игра; `null` — создание новой. */
    game?: Game | null;
    /**
     * У игры уже есть сессии. Тогда платность заблокирована: у сессий
     * бесплатной игры нет платёжных полей, а у платной они обязательны,
     * и сервис такую правку отвергает.
     */
    hasSessions?: boolean;
  }>();

  const emit = defineEmits<{
    saved: [game: Game];
  }>();

  const { showError, showSuccess } = useFindGameToast();

  const { systemItems, isLoading: gameSystemsLoading } = useGameSystems();

  const isEdit = computed(() => !!game);

  /** Пустая форма новой игры с безопасными значениями по умолчанию. */
  function createEmptyForm(): GameFormState {
    return {
      title: '',
      system: GAME_DEFAULT_SYSTEM,
      isCustomSystem: false,
      customSystem: '',
      imageUrl: '',
      virtualTableUrl: '',
      onlinePlatform: GAME_DEFAULT_ONLINE_PLATFORM,
      masterChatUrl: '',
      gameChatUrl: '',
      genres: [],
      isCustomGenre: false,
      customGenre: '',
      description: '',
      requirements: '',
      allowedSources: [],
      type: 'ONLINE',
      city: '',
      venue: '',
      playersToStart: GAME_DEFAULT_PLAYERS_TO_START,
      maxPlayers: GAME_DEFAULT_MAX_PLAYERS,
      minAge: null,
      maxAge: null,
      startingLevel: GAME_STARTING_LEVEL_MIN,
      crossplayAllowed: false,
      requiresCompletePlayerProfile: false,
      contactMessengers: [],
      durationType: 'CAMPAIGN',
      schedule: null,
      costType: 'FREE',
      visibility: 'PUBLIC',
      priceAmount: null,
      priceCurrency: SESSION_DEFAULT_CURRENCY,
      paymentType: SESSION_DEFAULT_PAYMENT_TYPE,
    };
  }

  /**
   * Заполняет форму существующей игрой. Пустые поля сервиса приходят как
   * `null`, а форма держит их строками.
   * @param source Редактируемая игра.
   */
  function toFormState(source: Game): GameFormState {
    const isCustomSystem = source.system === GAME_CUSTOM_SYSTEM_CODE;

    return {
      title: source.title,
      // У своей системы в списке кода нет, поэтому там стоит система по
      // умолчанию — на случай, если галочку снимут.
      system: isCustomSystem ? GAME_DEFAULT_SYSTEM : source.system,
      isCustomSystem,
      customSystem: source.customSystem ?? '',
      imageUrl: source.imageUrl ?? '',
      virtualTableUrl: source.virtualTableUrl ?? '',
      onlinePlatform: source.onlinePlatform ?? GAME_DEFAULT_ONLINE_PLATFORM,
      masterChatUrl: source.masterChatUrl ?? '',
      // Чужой чат игры сервис не отдаёт, но форму открывает только мастер:
      // ему приходит и он.
      gameChatUrl: source.gameChatUrl ?? '',
      genres: [...source.genres],
      isCustomGenre: !!source.customGenre,
      customGenre: source.customGenre ?? '',
      description: source.description,
      requirements: source.requirements,
      allowedSources: [...source.allowedSources],
      type: source.type,
      city: source.city ?? '',
      venue: source.venue ?? '',
      playersToStart: source.playersToStart,
      maxPlayers: source.maxPlayers,
      minAge: source.minAge,
      maxAge: source.maxAge,
      startingLevel: source.startingLevel,
      crossplayAllowed: source.crossplayAllowed,
      requiresCompletePlayerProfile: source.requiresCompletePlayerProfile,
      // У игры, заведённой до выбора мессенджеров, список пуст: контакты в
      // заявке не нужны, пока мастер сам их не выберет.
      contactMessengers: [...source.contactMessengers],
      durationType: source.durationType,
      schedule: source.schedule,
      costType: source.costType,
      visibility: source.visibility,
      // У игры, заведённой до цены по умолчанию, её нет: мастер дозаполнит.
      priceAmount: source.priceAmount,
      priceCurrency: source.priceCurrency ?? SESSION_DEFAULT_CURRENCY,
      paymentType: source.paymentType ?? SESSION_DEFAULT_PAYMENT_TYPE,
    };
  }

  const initialForm = game ? toFormState(game) : createEmptyForm();
  const form = ref<GameFormState>(initialForm);
  const savedSignature = ref(JSON.stringify(initialForm));

  const isSaving = ref(false);
  const submitError = ref<string | null>(null);
  const isLimitReached = ref(false);

  // Лимиты без подписки: игр у мастера и игроков за столом. Подписчику
  // подсказку об оформлении не показываем — он уже на расширенном лимите.
  const isSubscriber = useIsSubscriber();

  const limitAlertActions = computed(() =>
    isSubscriber.value ? [] : [VTTG_SUBSCRIPTION_LIMIT_ACTION],
  );

  const isOverFreePlayers = computed(
    () => !isSubscriber.value && form.value.maxPlayers > GAME_PLAYERS_FREE_MAX,
  );

  // Пока файл жмётся и льётся в S3, публикацию держим закрытой: иначе игра
  // сохранится без «догоняющей» обложки.
  const isCoverUploading = ref(false);

  const {
    isRevealed: isLeaveDialogOpen,
    reveal: revealLeave,
    confirm: leaveForm,
    cancel: stayInForm,
  } = useConfirmDialog<void, void, void>();

  const isDirty = computed(
    () => JSON.stringify(form.value) !== savedSignature.value,
  );

  const formContainer = useTemplateRef<HTMLDivElement>('formContainer');

  /** Предупреждает об уходе до сохранения формы. */
  async function confirmLeave(): Promise<boolean> {
    if (!isDirty.value && !isCoverUploading.value) {
      return true;
    }

    if (isSaving.value) {
      return false;
    }

    const result = await revealLeave();

    return !result.isCanceled;
  }

  /** Закрытие диалога крестиком или Escape означает продолжение правки. */
  function handleLeaveDialogOpen(open: boolean): void {
    if (!open) {
      stayInForm();
    }
  }

  onBeforeRouteLeave(confirmLeave);
  onBeforeRouteUpdate(confirmLeave);

  useEventListener('beforeunload', (event: BeforeUnloadEvent) => {
    if (isDirty.value || isCoverUploading.value) {
      event.preventDefault();
      event.returnValue = '';
    }
  });

  /**
   * Проверяет тот же запрос, который будет отправлен сервису. Пустое поле
   * своего жанра запрос не выдаёт — пустой жанр в него просто не попадает, —
   * поэтому отмеченную галочку без названия проверяет сама форма.
   */
  function validateForm(): Array<FormError> {
    const result = createGameRequestSchema.safeParse(toRequest());

    const requestErrors = result.success
      ? []
      : result.error.issues.map((issue) => ({
          name: issue.path.join('.'),
          message:
            issue.code === 'too_small' && issue.minimum === 1
              ? GAME_FORM_REQUIRED_ERROR
              : issue.message,
        }));

    if (form.value.isCustomGenre && !form.value.customGenre.trim()) {
      return [
        ...requestErrors,
        { name: 'customGenre', message: GAME_FORM_REQUIRED_ERROR },
      ];
    }

    return requestErrors;
  }

  /** Раскрывает раздел и фокусирует первое поле с ошибкой, включая редактор. */
  async function handleValidationError(event: FormErrorEvent): Promise<void> {
    const firstError = event.errors[0];

    if (!firstError) {
      return;
    }

    await nextTick();

    const field = formContainer.value?.querySelector<HTMLElement>(
      `[data-game-field="${firstError.name}"]`,
    );

    const details = field?.closest('details');

    if (details) {
      details.open = true;
    }

    const control =
      field?.querySelector<HTMLElement>('[contenteditable="true"]')
      ?? field?.querySelector<HTMLElement>('input, textarea, button');

    control?.focus();
    field?.scrollIntoView({ block: 'center' });
  }

  // Мост undefined ↔ пустая строка: форма хранит адрес обложки строкой,
  // а UploadImage работает со `string | undefined`.
  const coverImage = computed<string | undefined>({
    get: () => form.value.imageUrl || undefined,
    set: (value) => {
      form.value.imageUrl = value ?? '';
    },
  });

  /**
   * Строит варианты выбора из перечисления и карты подписей: значения сервиса
   * пользователю не показываются.
   * @param values Значения перечисления.
   * @param labels Подписи значений.
   */
  function toSelectItems<Value extends string>(
    values: ReadonlyArray<Value>,
    labels: Record<Value, string>,
  ) {
    return values.map((value) => ({ value, label: labels[value] }));
  }

  const citySearch = ref('');

  const { cityNames, isLoading: areCitiesLoading } =
    useCityDictionary(citySearch);

  // Выбранный город остаётся в списке, даже когда подсказки уже про другое:
  // иначе выбор пропадал бы из поля при следующем наборе.
  const cityItems = computed(() => [
    ...new Set(
      form.value.city ? [form.value.city, ...cityNames.value] : cityNames.value,
    ),
  ]);

  /**
   * Ставит город, которого не нашлось в справочнике.
   * @param value Название города.
   */
  function addCity(value: string): void {
    form.value.city = value.trim().slice(0, GAME_CITY_MAX_LENGTH);
  }

  const { genres: genreItems, isLoading: areGenresLoading } = useGameGenres();

  /**
   * Отмеченные жанры. Набор приходит от поля целиком, поэтому лишнее
   * отсекается здесь: больше десяти жанров сервис не принимает.
   */
  const selectedGenres = computed({
    get: () => form.value.genres,
    set: (values: Array<string>) => {
      form.value.genres = normalizeGenres(values);
    },
  });

  const typeItems = toSelectItems(GAME_TYPES, GAME_TYPE_LABELS);

  const onlinePlatformItems = toSelectItems(
    GAME_ONLINE_PLATFORMS,
    GAME_ONLINE_PLATFORM_LABELS,
  );

  const durationItems = toSelectItems(
    GAME_DURATION_TYPES,
    GAME_DURATION_TYPE_LABELS,
  );

  const costItems = toSelectItems(GAME_COST_TYPES, GAME_COST_TYPE_LABELS);

  const contactMessengerItems = toSelectItems(
    CONTACT_MESSENGERS,
    CONTACT_MESSENGER_LABELS,
  );

  const paymentTypeItems = toSelectItems(
    SESSION_PAYMENT_TYPES,
    SESSION_PAYMENT_TYPE_LABELS,
  );

  // Цену за сессию спрашиваем только у платной игры: у бесплатной сервис
  // платёжные поля отвергает.
  const isPaid = computed(() => form.value.costType === 'PAID');

  const visibilityItems = toSelectItems(
    GAME_VISIBILITIES,
    GAME_VISIBILITY_LABELS,
  );

  // Город сервис принимает только у офлайн-игры, поэтому поле и появляется
  // только там — иначе форма отправила бы заведомо отвергаемый запрос.
  const isOffline = computed(() => form.value.type === 'OFFLINE');
  const isOnline = computed(() => form.value.type === 'ONLINE');

  // Сервис отвергает смену платности у игры с сессиями, поэтому выбор гаснет
  // заранее и объясняет почему.
  const isCostLocked = computed(() => isEdit.value && hasSessions);

  // У игры с сессиями выбор платности закрыт, и подсказка объясняет почему.
  const costHint = computed(() =>
    isCostLocked.value ? GAME_EDIT_COST_LOCKED_HINT : GAME_FIELD_COST_HINT,
  );

  // При правке видимость объясняется иначе: у опубликованной игры смена
  // видимости уже влияет на выданные ссылки-приглашения.
  const visibilityHint = computed(() =>
    isEdit.value ? GAME_EDIT_VISIBILITY_HINT : GAME_FIELD_VISIBILITY_HINT,
  );

  const playersError = computed(() =>
    form.value.playersToStart > form.value.maxPlayers
      ? GAME_FORM_PLAYERS_ERROR
      : null,
  );

  const ageError = computed(() => {
    const { minAge, maxAge } = form.value;

    return minAge !== null && maxAge !== null && minAge > maxAge
      ? GAME_FORM_AGE_ERROR
      : null;
  });

  /**
   * Почему кнопка публикации закрыта. Отключённая кнопка без объяснения
   * читается поломкой, поэтому причина стоит рядом с ней. Незаполненные поля
   * кнопку не гасят — о них говорит проверка схемой при отправке.
   */
  const submitHint = computed(() =>
    isCoverUploading.value ? GAME_FORM_SUBMIT_HINT_UPLOADING : null,
  );

  /** Собирает тело запроса: пустые необязательные поля не отправляются. */
  function toRequest(): CreateGameRequest {
    const state = form.value;

    const request: CreateGameRequest = {
      title: state.title.trim(),
      system: state.isCustomSystem ? GAME_CUSTOM_SYSTEM_CODE : state.system,
      description: state.description.trim(),
      requirements: state.requirements.trim(),
      type: state.type,
      playersToStart: state.playersToStart,
      maxPlayers: state.maxPlayers,
      startingLevel: state.startingLevel,
      crossplayAllowed: state.crossplayAllowed,
      requiresCompletePlayerProfile: state.requiresCompletePlayerProfile,
      // Отправляется всегда: пустой список снимает требование, а без поля
      // сервис оставил бы прежний выбор.
      contactMessengers: [...state.contactMessengers],
      durationType: state.durationType,
      // Отправляется всегда: без поля сервис оставил бы прежнее расписание.
      schedule: toGameScheduleRequest(state.schedule),
      costType: state.costType,
      visibility: state.visibility,
    };

    // Названия своей системы и своего жанра уходят, только пока отмечены их
    // галочки: снятая галочка оставляет вписанное в поле, но не в игре.
    if (state.isCustomSystem && state.customSystem.trim()) {
      request.customSystem = state.customSystem.trim();
    }

    if (state.isCustomGenre && state.customGenre.trim()) {
      request.customGenre = state.customGenre.trim();
    }

    if (state.imageUrl.trim()) {
      request.imageUrl = state.imageUrl.trim();
    }

    if (state.virtualTableUrl.trim()) {
      request.virtualTableUrl = state.virtualTableUrl.trim();
    }

    if (state.type === 'ONLINE') {
      request.onlinePlatform = state.onlinePlatform;
    }

    if (state.masterChatUrl.trim()) {
      request.masterChatUrl = state.masterChatUrl.trim();
    }

    if (state.gameChatUrl.trim()) {
      request.gameChatUrl = state.gameChatUrl.trim();
    }

    if (state.genres.length) {
      request.genres = state.genres;
    }

    if (state.allowedSources.length) {
      request.allowedSources = state.allowedSources;
    }

    if (isOffline.value && state.city.trim()) {
      request.city = state.city.trim();
    }

    // Место встречи уходит только у офлайна: сервис отвечает 400 на адрес
    // стола в онлайн-игре.
    if (isOffline.value && state.venue.trim()) {
      request.venue = state.venue.trim();
    }

    if (state.minAge !== null) {
      request.minAge = state.minAge;
    }

    if (state.maxAge !== null) {
      request.maxAge = state.maxAge;
    }

    // Цена уходит только у платной игры; пустую сумму ловит проверка схемой.
    if (isPaid.value) {
      if (state.priceAmount !== null) {
        request.priceAmount = state.priceAmount;
      }

      request.priceCurrency = state.priceCurrency.toUpperCase();
      request.paymentType = state.paymentType;
    }

    return request;
  }

  /** Публикует новую игру или сохраняет правки существующей. */
  async function submit(): Promise<void> {
    if (isSaving.value || isCoverUploading.value) {
      return;
    }

    isSaving.value = true;
    submitError.value = null;
    isLimitReached.value = false;

    try {
      const request = toRequest();

      const saved = game
        ? await updateGame(game.id, request)
        : await createGame(request);

      showSuccess(
        isEdit.value ? GAME_FORM_UPDATED_TOAST : GAME_FORM_CREATED_TOAST,
      );

      savedSignature.value = JSON.stringify(form.value);
      emit('saved', saved);
    } catch (error) {
      // Лимит незавершённых игр сервис отдаёт отдельным 409 — у него своя
      // подсказка, иначе мастеру непонятно, что делать дальше. При правке
      // такого отказа не бывает: лимит проверяется только при создании.
      isLimitReached.value =
        !isEdit.value && getFindGameStatus(error) === StatusCodes.CONFLICT;

      submitError.value = getFindGameErrorMessage(error);

      showError(submitError.value);
    } finally {
      isSaving.value = false;
    }
  }
</script>

<!--
  Форма разложена по блокам: слева заполняют содержание игры — о чём она,
  на каких условиях и с кем, — справа собирают её витрину: обложку, ссылки на
  стол и разговоры, а под ними кнопку публикации. На телефоне блоки идут одной
  колонкой в том же порядке, действия — последними.
-->
<template>
  <div ref="formContainer">
    <UForm
      :state="form"
      :validate="validateForm"
      class="flex flex-col gap-4"
      @submit="submit"
      @error="handleValidationError"
    >
      <UAlert
        v-if="isLimitReached"
        color="warning"
        variant="subtle"
        icon="tabler:alert-triangle"
        :title="submitError ?? ''"
        :description="GAME_FORM_LIMIT_HINT"
        :actions="limitAlertActions"
      />

      <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div class="flex flex-col gap-4 lg:col-start-1 lg:row-start-1">
          <section
            class="flex flex-col gap-4 rounded-xl border border-default bg-elevated p-4 sm:p-5"
          >
            <h2 class="text-lg font-semibold text-highlighted">
              {{ GAME_FORM_MAIN_SECTION }}
            </h2>

            <UFormField
              name="title"
              data-game-field="title"
              :label="GAME_FIELD_TITLE_LABEL"
              required
            >
              <UInput
                v-model="form.title"
                :maxlength="GAME_TITLE_MAX_LENGTH"
                :placeholder="GAME_FIELD_TITLE_PLACEHOLDER"
                class="w-full"
              />
            </UFormField>

            <!-- Своей системы и своего жанра в списках нет: их отмечают
            галочкой под полем, и ниже появляется строка для названия. Галочки
            стоят вне UFormField, чтобы не делить с полем его id -->
            <div class="grid gap-4 sm:grid-cols-2 sm:items-start">
              <div class="flex flex-col gap-3">
                <UFormField
                  :label="GAME_FIELD_SYSTEM_LABEL"
                  required
                >
                  <USelectMenu
                    v-model="form.system"
                    value-key="value"
                    :items="systemItems"
                    :loading="gameSystemsLoading"
                    :disabled="form.isCustomSystem"
                    :search-input="{
                      placeholder: GAME_FIELD_SYSTEM_SEARCH_PLACEHOLDER,
                    }"
                    class="w-full"
                  />
                </UFormField>

                <UCheckbox
                  v-model="form.isCustomSystem"
                  :label="GAME_FIELD_CUSTOM_SYSTEM_LABEL"
                />

                <UFormField
                  v-if="form.isCustomSystem"
                  name="customSystem"
                  data-game-field="customSystem"
                >
                  <UInput
                    v-model="form.customSystem"
                    :maxlength="GAME_CUSTOM_SYSTEM_MAX_LENGTH"
                    :placeholder="GAME_FIELD_CUSTOM_SYSTEM_PLACEHOLDER"
                    class="w-full"
                  />
                </UFormField>
              </div>

              <div class="flex flex-col gap-3">
                <UFormField :label="GAME_FIELD_GENRE_LABEL">
                  <USelectMenu
                    v-model="selectedGenres"
                    multiple
                    :items="genreItems"
                    :loading="areGenresLoading"
                    :placeholder="GAME_FIELD_GENRE_PLACEHOLDER"
                    :search-input="{
                      placeholder: GAME_FIELD_GENRE_SEARCH_PLACEHOLDER,
                    }"
                    class="w-full"
                  />
                </UFormField>

                <UCheckbox
                  v-model="form.isCustomGenre"
                  :label="GAME_FIELD_CUSTOM_GENRE_LABEL"
                />

                <UFormField
                  v-if="form.isCustomGenre"
                  name="customGenre"
                  data-game-field="customGenre"
                >
                  <UInput
                    v-model="form.customGenre"
                    :maxlength="GAME_GENRE_MAX_LENGTH"
                    :placeholder="GAME_FIELD_CUSTOM_GENRE_PLACEHOLDER"
                    class="w-full"
                  />
                </UFormField>
              </div>
            </div>

            <UFormField
              name="description"
              data-game-field="description"
              :label="GAME_FIELD_DESCRIPTION_LABEL"
              required
            >
              <MarkupEditor
                v-model="form.description"
                :placeholder="GAME_FIELD_DESCRIPTION_PLACEHOLDER"
              />
            </UFormField>

            <UFormField
              name="requirements"
              data-game-field="requirements"
              :label="GAME_FIELD_REQUIREMENTS_LABEL"
              required
            >
              <UTextarea
                v-model="form.requirements"
                :rows="3"
                :maxlength="GAME_REQUIREMENTS_MAX_LENGTH"
                :placeholder="GAME_FIELD_REQUIREMENTS_PLACEHOLDER"
                class="w-full"
              />
            </UFormField>

            <GameSourcesField v-model="form.allowedSources" />
          </section>

          <section
            class="flex flex-col gap-4 rounded-xl border border-default bg-elevated p-4 sm:p-5"
          >
            <h2 class="text-lg font-semibold text-highlighted">
              {{ GAME_FORM_FORMAT_SECTION }}
            </h2>

            <div class="grid gap-4 sm:grid-cols-2">
              <UFormField
                :label="GAME_FIELD_TYPE_LABEL"
                required
              >
                <USelect
                  v-model="form.type"
                  :items="typeItems"
                  class="w-full"
                />
              </UFormField>

              <UFormField
                v-if="isOnline"
                name="onlinePlatform"
                :label="GAME_FIELD_ONLINE_PLATFORM_LABEL"
                required
              >
                <USelect
                  v-model="form.onlinePlatform"
                  :items="onlinePlatformItems"
                  class="w-full"
                />
              </UFormField>

              <UFormField
                :label="GAME_FIELD_DURATION_LABEL"
                required
              >
                <USelect
                  v-model="form.durationType"
                  :items="durationItems"
                  class="w-full"
                />
              </UFormField>

              <!-- Город выбирается из справочника: иначе фильтр каталога
              рассыпается на «Санкт-Петербург», «СПб» и «спб». Своего города в
              списке может не оказаться — тогда его вписывают руками -->
              <UFormField
                v-if="isOffline"
                :label="GAME_FIELD_CITY_LABEL"
                :help="GAME_FIELD_CITY_HINT"
              >
                <USelectMenu
                  v-model="form.city"
                  v-model:search-term="citySearch"
                  :items="cityItems"
                  :loading="areCitiesLoading"
                  ignore-filter
                  create-item
                  :placeholder="GAME_FIELD_CITY_PLACEHOLDER"
                  class="w-full"
                  @create="addCity"
                />
              </UFormField>

              <!-- Города игроку мало: по нему видно, доедет ли он вообще, а по
              месту — как добираться -->
              <UFormField
                v-if="isOffline"
                :label="GAME_FIELD_VENUE_LABEL"
                :help="GAME_FIELD_VENUE_HINT"
              >
                <UInput
                  v-model="form.venue"
                  :maxlength="GAME_VENUE_MAX_LENGTH"
                  :placeholder="GAME_FIELD_VENUE_PLACEHOLDER"
                  class="w-full"
                />
              </UFormField>

              <UFormField
                :label="GAME_FIELD_COST_LABEL"
                :help="costHint"
                required
              >
                <USelect
                  v-model="form.costType"
                  :items="costItems"
                  :disabled="isCostLocked"
                  class="w-full"
                />
              </UFormField>

              <template v-if="isPaid">
                <UFormField
                  name="priceAmount"
                  data-game-field="priceAmount"
                  :label="GAME_FIELD_PRICE_LABEL"
                  required
                >
                  <UInputNumber
                    v-model="form.priceAmount"
                    :min="SESSION_PRICE_MIN"
                    :step="SESSION_PRICE_STEP"
                    :format-options="SESSION_PRICE_FORMAT"
                    class="w-full"
                  />
                </UFormField>

                <UFormField
                  name="priceCurrency"
                  data-game-field="priceCurrency"
                  :label="SESSION_CURRENCY_LABEL"
                  required
                >
                  <USelectMenu
                    v-model="form.priceCurrency"
                    value-key="value"
                    :items="SESSION_CURRENCY_OPTIONS"
                    :placeholder="SESSION_CURRENCY_PLACEHOLDER"
                    class="w-full"
                  />
                </UFormField>

                <UFormField
                  name="paymentType"
                  data-game-field="paymentType"
                  :label="SESSION_PAYMENT_TYPE_LABEL"
                  required
                >
                  <USelect
                    v-model="form.paymentType"
                    :items="paymentTypeItems"
                    class="w-full"
                  />
                </UFormField>
              </template>

              <UFormField
                :label="GAME_FIELD_VISIBILITY_LABEL"
                :help="visibilityHint"
                required
              >
                <USelect
                  v-model="form.visibility"
                  :items="visibilityItems"
                  class="w-full"
                />
              </UFormField>
            </div>
          </section>

          <section
            class="flex flex-col gap-4 rounded-xl border border-default bg-elevated p-4 sm:p-5"
          >
            <h2 class="text-lg font-semibold text-highlighted">
              {{ GAME_FORM_SCHEDULE_SECTION }}
            </h2>

            <GameScheduleField v-model="form.schedule" />
          </section>

          <section
            class="flex flex-col gap-4 rounded-xl border border-default bg-elevated p-4 sm:p-5"
          >
            <h2 class="text-lg font-semibold text-highlighted">
              {{ GAME_FORM_PLAYERS_SECTION }}
            </h2>

            <div class="grid gap-4 sm:grid-cols-2">
              <UFormField
                name="playersToStart"
                data-game-field="playersToStart"
                :label="GAME_FIELD_PLAYERS_TO_START_LABEL"
                :error="playersError ?? undefined"
                required
              >
                <UInputNumber
                  v-model="form.playersToStart"
                  :min="GAME_PLAYERS_MIN"
                  :max="GAME_PLAYERS_MAX"
                  class="w-full"
                />
              </UFormField>

              <UFormField
                name="maxPlayers"
                data-game-field="maxPlayers"
                :label="GAME_FIELD_MAX_PLAYERS_LABEL"
                :help="GAME_FIELD_MAX_PLAYERS_HINT"
                required
              >
                <UInputNumber
                  v-model="form.maxPlayers"
                  :min="GAME_PLAYERS_MIN"
                  :max="GAME_PLAYERS_MAX"
                  class="w-full"
                />

                <template
                  v-if="isOverFreePlayers"
                  #help
                >
                  <VttgSubscriptionLimitHint
                    :text="GAME_FIELD_MAX_PLAYERS_LIMIT_HINT"
                  />
                </template>
              </UFormField>
            </div>

            <div class="grid gap-4 sm:grid-cols-3">
              <UFormField
                name="minAge"
                data-game-field="minAge"
                :label="GAME_FIELD_MIN_AGE_LABEL"
                :help="GAME_FIELD_AGE_HINT"
                :error="ageError ?? undefined"
              >
                <UInputNumber
                  v-model="form.minAge"
                  :min="GAME_AGE_MIN"
                  :max="GAME_AGE_MAX"
                  class="w-full"
                />
              </UFormField>

              <UFormField
                name="maxAge"
                data-game-field="maxAge"
                :label="GAME_FIELD_MAX_AGE_LABEL"
              >
                <UInputNumber
                  v-model="form.maxAge"
                  :min="GAME_AGE_MIN"
                  :max="GAME_AGE_MAX"
                  class="w-full"
                />
              </UFormField>

              <UFormField
                name="startingLevel"
                data-game-field="startingLevel"
                :label="GAME_FIELD_STARTING_LEVEL_LABEL"
                required
              >
                <UInputNumber
                  v-model="form.startingLevel"
                  :min="GAME_STARTING_LEVEL_MIN"
                  :max="GAME_STARTING_LEVEL_MAX"
                  class="w-full"
                />
              </UFormField>
            </div>

            <UCheckbox
              v-model="form.crossplayAllowed"
              :label="GAME_FIELD_CROSSPLAY_LABEL"
            />

            <UCheckbox
              v-model="form.requiresCompletePlayerProfile"
              :label="GAME_FIELD_COMPLETE_PLAYER_PROFILE_LABEL"
              :description="GAME_FIELD_COMPLETE_PLAYER_PROFILE_HINT"
            />

            <UFormField
              name="contactMessengers"
              data-game-field="contactMessengers"
              :label="GAME_FIELD_CONTACT_MESSENGERS_LABEL"
              :help="GAME_FIELD_CONTACT_MESSENGERS_HINT"
            >
              <UCheckboxGroup
                v-model="form.contactMessengers"
                :items="contactMessengerItems"
                orientation="horizontal"
                value-key="value"
              />
            </UFormField>
          </section>
        </div>

        <div class="flex flex-col gap-4 lg:col-start-2 lg:row-start-1">
          <section
            class="flex flex-col gap-4 rounded-xl border border-default bg-elevated p-4 sm:p-5"
          >
            <h2 class="text-lg font-semibold text-highlighted">
              {{ GAME_FIELD_IMAGE_LABEL }}
            </h2>

            <UFormField :help="GAME_FIELD_IMAGE_HINT">
              <UploadImage
                v-model="coverImage"
                v-model:uploading="isCoverUploading"
                :section="GAME_IMAGE_SECTION"
                :max-size="GAME_IMAGE_MAX_SIZE"
              >
                <template #preview>
                  <GameCover
                    :image-url="form.imageUrl || null"
                    :alt="form.title"
                    :game-type="form.type"
                    class="rounded-lg"
                  />
                </template>
              </UploadImage>
            </UFormField>
          </section>

          <!-- Разговоры группы живут там, где она привыкла: чат с мастером
          открыт всем, стол и чат игры — только принятым -->
          <section
            class="flex flex-col gap-4 rounded-xl border border-default bg-elevated p-4 sm:p-5"
          >
            <h2 class="text-lg font-semibold text-highlighted">
              {{ GAME_LINKS_TITLE }}
            </h2>

            <UFormField
              name="virtualTableUrl"
              data-game-field="virtualTableUrl"
              :label="GAME_FIELD_VIRTUAL_TABLE_LABEL"
              :help="GAME_FIELD_VIRTUAL_TABLE_HINT"
            >
              <UInput
                v-model="form.virtualTableUrl"
                type="url"
                :maxlength="GAME_URL_MAX_LENGTH"
                :placeholder="GAME_FIELD_VIRTUAL_TABLE_PLACEHOLDER"
                class="w-full"
              />
            </UFormField>

            <UFormField
              name="masterChatUrl"
              data-game-field="masterChatUrl"
              :label="GAME_FIELD_MASTER_CHAT_LABEL"
              :help="GAME_FIELD_MASTER_CHAT_HINT"
            >
              <UInput
                v-model="form.masterChatUrl"
                type="url"
                :maxlength="GAME_URL_MAX_LENGTH"
                :placeholder="GAME_FIELD_MASTER_CHAT_PLACEHOLDER"
                class="w-full"
              />
            </UFormField>

            <UFormField
              name="gameChatUrl"
              data-game-field="gameChatUrl"
              :label="GAME_FIELD_GAME_CHAT_LABEL"
              :help="GAME_FIELD_GAME_CHAT_HINT"
            >
              <UInput
                v-model="form.gameChatUrl"
                type="url"
                :maxlength="GAME_URL_MAX_LENGTH"
                :placeholder="GAME_FIELD_GAME_CHAT_PLACEHOLDER"
                class="w-full"
              />
            </UFormField>
          </section>

          <div class="flex flex-col gap-2">
            <UButton
              block
              type="submit"
              icon="tabler:device-floppy"
              :loading="isSaving"
              :disabled="isCoverUploading"
              :label="GAME_FORM_SUBMIT_LABEL"
            />

            <UButton
              block
              :to="GAMES_ROUTE"
              color="neutral"
              variant="ghost"
              :label="CANCEL_LABEL"
            />

            <p
              v-if="submitHint"
              class="text-center text-xs text-muted"
            >
              {{ submitHint }}
            </p>
          </div>
        </div>
      </div>
    </UForm>

    <UModal
      :open="isLeaveDialogOpen"
      :title="GAME_FORM_LEAVE_TITLE"
      :description="GAME_FORM_UNSAVED_WARNING"
      @update:open="handleLeaveDialogOpen"
    >
      <template #footer>
        <div class="flex flex-wrap justify-end gap-2">
          <UButton
            :label="GAME_FORM_STAY_LABEL"
            color="neutral"
            variant="subtle"
            @click.left.exact.prevent="stayInForm()"
          />

          <UButton
            :label="GAME_FORM_LEAVE_LABEL"
            color="warning"
            @click.left.exact.prevent="leaveForm()"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
