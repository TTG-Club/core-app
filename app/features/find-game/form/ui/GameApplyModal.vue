<script setup lang="ts">
  import type {
    ApplySource,
    ContactMessenger,
    ContactMessengerMap,
    CreateGameRegistrationRequest,
    Game,
  } from '../../model';

  import {
    fetchCharacterSheetList,
    shareCharacterSheet,
  } from '~character-sheet/model';
  import { UiModalActions } from '~ui/modal-actions';

  import { useFindGameToast } from '../../composables';
  import {
    APPLY_CHARACTER_NAME_LABEL,
    APPLY_CHARACTER_NAME_PLACEHOLDER,
    APPLY_CHARACTER_SHEET_LABEL,
    APPLY_CHARACTER_SHEET_PLACEHOLDER,
    APPLY_CONTACTS_HINT,
    APPLY_CONTACTS_LABEL,
    APPLY_LABEL,
    APPLY_OWN_SHEET_EMPTY,
    APPLY_OWN_SHEET_HINT,
    APPLY_OWN_SHEET_LABEL,
    APPLY_OWN_SHEET_PLACEHOLDER,
    APPLY_SHARE_FAILED_MESSAGE,
    APPLY_SOURCE_LABELS,
    APPLY_SOURCES,
    APPLY_TITLE,
    CANCEL_LABEL,
    CHARACTER_NAME_MAX_LENGTH,
    CHARACTER_SHEET_URL_MAX_LENGTH,
    CONTACT_MAX_LENGTH,
    CONTACT_MESSENGER_ICONS,
    CONTACT_MESSENGER_LABELS,
    CONTACT_MESSENGER_PLACEHOLDERS,
  } from '../../model';
  import { getSharedCharacterSheetLink } from '../../ui';

  const isOpen = defineModel<boolean>('open', { required: true });

  const {
    game,
    loading = false,
    title = APPLY_TITLE,
    submitLabel = APPLY_LABEL,
  } = defineProps<{
    /** Игра, в которую подаётся заявка; `null` — окно закрыто. */
    game: Game | null;
    loading?: boolean;
    /** Заголовок окна: то же окно служит и для принятия приглашения мастера. */
    title?: string;
    /** Подпись кнопки отправки. */
    submitLabel?: string;
  }>();

  const emit = defineEmits<{
    submit: [request: CreateGameRegistrationRequest];
  }>();

  const { showError } = useFindGameToast();

  const source = ref<ApplySource>('SHEET');
  const sheetId = ref<string | undefined>();
  const characterSheetUrl = ref('');
  const characterName = ref('');
  const contacts = ref<ContactMessengerMap>({});
  const isSharing = ref(false);

  /**
   * Мессенджеры, которые выбрал мастер. Пусто — контакты не спрашиваются:
   * так у игр, заведённых до выбора мессенджеров.
   */
  const contactMessengers = computed(() => game?.contactMessengers ?? []);

  /** Заполненные контакты без пробелов по краям; пустые не отправляются. */
  const filledContacts = computed(() => {
    const filled: ContactMessengerMap = {};

    for (const messenger of contactMessengers.value) {
      const contact = contacts.value[messenger]?.trim();

      if (contact) {
        filled[messenger] = contact;
      }
    }

    return filled;
  });

  const hasRequiredContact = computed(
    () =>
      contactMessengers.value.length === 0
      || Object.keys(filledContacts.value).length > 0,
  );

  /**
   * Обновляет контакт в одном мессенджере.
   * @param messenger Мессенджер.
   * @param contact Ник или ссылка.
   */
  function updateContact(messenger: ContactMessenger, contact: string): void {
    contacts.value = { ...contacts.value, [messenger]: contact };
  }

  const sourceItems = APPLY_SOURCES.map((value) => ({
    value,
    label: APPLY_SOURCE_LABELS[value],
  }));

  // Свои листы нужны только открытому окну и только для выбора, поэтому
  // грузятся на клиенте и без удалённых.
  const { data: sheets } = useAsyncData(
    'find-game-apply-sheets',
    async () => {
      if (!isOpen.value) {
        return [];
      }

      const page = await fetchCharacterSheetList(false).catch(() => null);

      return page?.sheets.filter((sheet) => !sheet.deleted) ?? [];
    },
    { watch: [isOpen], server: false, default: () => [] },
  );

  const sheetItems = computed(() =>
    sheets.value.map((sheet) => ({
      value: sheet.id,
      label: sheet.name,
    })),
  );

  const hasSheets = computed(() => sheetItems.value.length > 0);

  const isValid = computed(() => {
    if (!hasRequiredContact.value) {
      return false;
    }

    if (source.value === 'SHEET') {
      return !!sheetId.value;
    }

    if (source.value === 'LINK') {
      return !!characterSheetUrl.value.trim();
    }

    return !!characterName.value.trim();
  });

  /** Закрывает окно, не подавая заявку. */
  function cancel(): void {
    isOpen.value = false;
  }

  /**
   * Ссылка на выбранный свой лист. Доступ по ссылке включается на месте:
   * мастеру нужно открыть лист, а у закрытого листа токена ещё нет.
   */
  async function resolveOwnSheetLink(): Promise<string | null> {
    const selected = sheets.value.find((sheet) => sheet.id === sheetId.value);

    if (!selected) {
      return null;
    }

    if (selected.shareToken) {
      return getSharedCharacterSheetLink(selected.shareToken);
    }

    isSharing.value = true;

    try {
      return getSharedCharacterSheetLink(
        await shareCharacterSheet(selected.id),
      );
    } catch {
      showError(APPLY_SHARE_FAILED_MESSAGE);

      return null;
    } finally {
      isSharing.value = false;
    }
  }

  /** Отправляет заявку тем способом, который выбрал игрок. */
  async function submit(): Promise<void> {
    if (!game || !isValid.value) {
      return;
    }

    const request: CreateGameRegistrationRequest = {};

    if (Object.keys(filledContacts.value).length > 0) {
      request.contacts = filledContacts.value;
    }

    if (source.value === 'NAME') {
      request.characterName = characterName.value.trim();
    } else if (source.value === 'LINK') {
      request.characterSheetUrl = characterSheetUrl.value.trim();
    } else {
      const link = await resolveOwnSheetLink();

      if (!link) {
        return;
      }

      request.characterSheetUrl = link;
    }

    emit('submit', request);
  }

  // Окно живёт вместе со страницей: чистим его на каждом открытии, иначе в
  // следующую заявку подставится прошлый персонаж.
  watch(isOpen, (opened) => {
    if (opened) {
      source.value = 'SHEET';
      sheetId.value = undefined;
      characterSheetUrl.value = '';
      characterName.value = '';
      contacts.value = {};
    }
  });

  // Своих листов нет — предлагать выбор из них незачем.
  watch(hasSheets, (has) => {
    if (!has && source.value === 'SHEET') {
      source.value = 'LINK';
    }
  });
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title="title"
    :description="game?.title"
  >
    <template #body>
      <div class="flex flex-col gap-4">
        <UTabs
          v-model="source"
          :items="sourceItems"
          size="sm"
          :content="false"
        />

        <UFormField
          v-if="source === 'SHEET'"
          :label="APPLY_OWN_SHEET_LABEL"
          :hint="APPLY_OWN_SHEET_HINT"
        >
          <USelectMenu
            v-model="sheetId"
            value-key="value"
            :items="sheetItems"
            :disabled="!hasSheets"
            :placeholder="
              hasSheets ? APPLY_OWN_SHEET_PLACEHOLDER : APPLY_OWN_SHEET_EMPTY
            "
            class="w-full"
          />
        </UFormField>

        <UFormField
          v-else-if="source === 'LINK'"
          :label="APPLY_CHARACTER_SHEET_LABEL"
        >
          <UInput
            v-model="characterSheetUrl"
            type="url"
            :maxlength="CHARACTER_SHEET_URL_MAX_LENGTH"
            :placeholder="APPLY_CHARACTER_SHEET_PLACEHOLDER"
            class="w-full"
          />
        </UFormField>

        <UFormField
          v-else
          :label="APPLY_CHARACTER_NAME_LABEL"
        >
          <UInput
            v-model="characterName"
            :maxlength="CHARACTER_NAME_MAX_LENGTH"
            :placeholder="APPLY_CHARACTER_NAME_PLACEHOLDER"
            class="w-full"
          />
        </UFormField>

        <fieldset
          v-if="contactMessengers.length"
          class="flex flex-col gap-3"
        >
          <legend class="text-sm font-medium text-default">
            {{ APPLY_CONTACTS_LABEL }}
            <span class="text-error">*</span>
          </legend>

          <p class="text-sm text-muted">
            {{ APPLY_CONTACTS_HINT }}
          </p>

          <UFormField
            v-for="messenger in contactMessengers"
            :key="messenger"
            :label="CONTACT_MESSENGER_LABELS[messenger]"
          >
            <UInput
              :model-value="contacts[messenger] ?? ''"
              :icon="CONTACT_MESSENGER_ICONS[messenger]"
              :maxlength="CONTACT_MAX_LENGTH"
              :placeholder="CONTACT_MESSENGER_PLACEHOLDERS[messenger]"
              class="w-full"
              @update:model-value="updateContact(messenger, $event)"
            />
          </UFormField>
        </fieldset>
      </div>
    </template>

    <template #footer>
      <UiModalActions
        :cancel-label="CANCEL_LABEL"
        :submit-label="submitLabel"
        submit-icon="tabler:send"
        :loading="loading || isSharing"
        :disabled="!isValid"
        @cancel="cancel"
        @submit="submit"
      />
    </template>
  </UModal>
</template>
