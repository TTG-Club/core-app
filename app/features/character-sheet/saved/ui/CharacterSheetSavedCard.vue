<script setup lang="ts">
  import type { DropdownMenuItem } from '@nuxt/ui';

  import type {
    Character,
    SavedCharacterSheet,
    SheetPdfVariant,
  } from '../../model';

  import { ConfirmDialog } from '~initiative/ui-kit';

  import {
    useCharacterSheetPdf,
    useCharacterSheetShare,
  } from '../../composables';
  import { CharacterSheetDrawer } from '../../drawer';
  import {
    CHARACTER_SHEET_ROUTE,
    CHARACTER_SHEET_SHARED_ROUTE,
    downloadCharacterJson,
    getClassesDisplayLabel,
    getDisplayLevel,
    getMaxHitPoints,
    getSavedSheetActionMenuItems,
    getSpeciesDisplayName,
    SAVED_SHEETS_LABELS,
    SHARED_DETAIL_QUERY_PREFIX,
    SHEET_CARD_LABELS,
    SHEET_EDIT_ACCESS_LABELS,
    SHEET_EMPTY_LABELS,
  } from '../../model';

  const {
    sheet,
    disabled = false,
    canCopy = false,
  } = defineProps<{
    /** Сохранённая запись: документ есть только у доступных листов. */
    sheet: SavedCharacterSheet;

    /** Заблокировать действия на время мутаций раздела. */
    disabled?: boolean;

    /** В лимите своих активных листов есть место — копия разрешена. */
    canCopy?: boolean;
  }>();

  const emit = defineEmits<{
    'copy': [character: Character];
    'remove': [id: string];
    'request-edit': [shareToken: string];
  }>();

  const overlay = useOverlay();

  const isRemoveOpen = ref(false);

  // Владелец разрешил правки — лист открывается по id, как свой, и грузится
  // ручкой владельца. Снимок на момент монтирования: список ключует карточки
  // вместе с правом, и смена права пересоздаёт карточку целиком.
  const isEditable = sheet.editStatus === 'APPROVED';

  const to = computed(() =>
    isEditable
      ? `${CHARACTER_SHEET_ROUTE}/${sheet.sheetId}`
      : `${CHARACTER_SHEET_SHARED_ROUTE}/${sheet.shareToken}`,
  );

  const drawer = overlay.create(CharacterSheetDrawer, {
    props: {
      characterId: isEditable ? sheet.sheetId : undefined,
      shareToken: isEditable ? undefined : sheet.shareToken,
      onClose: () => drawer.close(),
    },
  });

  // Тот же контракт, что у карточки своего листа: drawer в стандартном режиме,
  // `?detail=` в широком. Значение с префиксом — чтобы панель узнала чужой лист
  // на просмотр; лист с правом правок панель открывает по id, как свой.
  const { isOpened, handleOpen } = useSectionLink(
    isEditable
      ? sheet.sheetId
      : `${SHARED_DETAIL_QUERY_PREFIX}${sheet.shareToken}`,
    drawer.id,
    () => drawer.open(),
  );

  const badgeLabel = isEditable
    ? SHEET_EDIT_ACCESS_LABELS.approvedBadge
    : SAVED_SHEETS_LABELS.readonlyBadge;

  const badgeIcon = isEditable ? 'tabler:pencil' : 'tabler:eye';

  const badgeColor = isEditable ? 'primary' : 'neutral';

  const classLabel = computed(() =>
    sheet.data?.characterClass
      ? getClassesDisplayLabel(sheet.data)
      : SHEET_EMPTY_LABELS.className,
  );

  const speciesLabel = computed(() =>
    sheet.data?.species
      ? getSpeciesDisplayName(sheet.data.species)
      : SHEET_EMPTY_LABELS.species,
  );

  const cardClass = computed(() =>
    isOpened.value
      ? 'border-primary bg-primary/10 ring-1 ring-primary/50'
      : 'border-default bg-elevated hover:border-accented hover:bg-accented',
  );

  const levelValue = computed(() =>
    sheet.data ? getDisplayLevel(sheet.data) : null,
  );

  // Максимум с прибавками — тот же, что показывает сам лист.
  const maxHitPoints = computed(() =>
    sheet.data ? getMaxHitPoints(sheet.data) : 0,
  );

  const { isExporting, exportToPdf } = useCharacterSheetPdf();

  /** Экспорт в JSON — читает документ карточки, запросов не делает. */
  function handleDownload(): void {
    if (sheet.data) {
      void downloadCharacterJson(sheet.data);
    }
  }

  const { getShareUrlByToken } = useCharacterSheetShare();

  /**
   * Экспорт в PDF — в QR-код уходит ссылка, по которой лист сохранён.
   *
   * @param variant вид листа, выбранный в подменю.
   */
  function handleDownloadPdf(variant: SheetPdfVariant): void {
    if (sheet.data) {
      void exportToPdf(sheet.data, {
        shareUrl: getShareUrlByToken(sheet.shareToken),
        variant,
      });
    }
  }

  /** Запрос на копию — создаёт её раздел (у него лимит своих листов). */
  function handleCopy(): void {
    if (sheet.data) {
      emit('copy', sheet.data);
    }
  }

  /** Запрос на удаление записи — подтверждение показывает диалог. */
  function handleRemove(): void {
    isRemoveOpen.value = true;
  }

  /** Запрос права на правки — отправляет раздел (у него и ответ сервера). */
  function handleRequestEdit(): void {
    emit('request-edit', sheet.shareToken);
  }

  /** Подтверждённое удаление записи — событие обрабатывает раздел. */
  function confirmRemove(): void {
    emit('remove', sheet.id);
    isRemoveOpen.value = false;
  }

  const menuItems = computed<Array<Array<DropdownMenuItem>>>(() =>
    getSavedSheetActionMenuItems({
      canCopy,
      isPdfLoading: isExporting.value,
      editStatus: sheet.editStatus,
      onDownload: handleDownload,
      onDownloadPdf: handleDownloadPdf,
      onCopy: handleCopy,
      onRequestEdit: handleRequestEdit,
      onRemove: handleRemove,
    }),
  );
</script>

<template>
  <!-- Недоступная запись: открывать нечего, остаётся объяснить и убрать -->
  <div
    v-if="!sheet.available"
    class="flex min-h-20 w-full items-center gap-3 rounded-xl border border-dashed border-default bg-elevated/40 p-3"
  >
    <div
      class="grid size-14 shrink-0 place-items-center rounded-lg bg-muted/10"
    >
      <UIcon
        name="tabler:link-off"
        class="size-7 text-muted"
      />
    </div>

    <div class="flex min-w-0 flex-auto flex-col gap-0.5">
      <span class="truncate text-base font-semibold text-muted">
        {{ sheet.name }}
      </span>

      <span class="truncate text-sm text-muted">
        {{ SAVED_SHEETS_LABELS.unavailable }}
      </span>

      <span class="text-xs text-muted">
        {{ SAVED_SHEETS_LABELS.unavailableHint }}
      </span>
    </div>

    <UButton
      icon="tabler:trash"
      color="neutral"
      variant="soft"
      size="sm"
      class="shrink-0"
      :disabled
      @click.left.exact.prevent="handleRemove"
    >
      {{ SAVED_SHEETS_LABELS.remove }}
    </UButton>
  </div>

  <div
    v-else
    class="flex min-h-20 w-full items-center gap-3 rounded-xl border p-3 transition-all"
    :class="cardClass"
  >
    <!-- Клик ведёт на отдельную страницу — как у карточки своего листа -->
    <NuxtLink
      :to
      class="flex min-w-0 flex-auto items-center gap-4"
    >
      <div
        class="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-primary/5 ring-1 ring-primary/15"
      >
        <img
          v-if="sheet.data?.avatarUrl"
          :src="sheet.data.avatarUrl"
          :alt="sheet.name"
          class="size-full object-cover"
        />

        <UIcon
          v-else
          name="tabler:user"
          class="size-7 text-primary"
        />
      </div>

      <div class="flex min-w-0 flex-auto flex-col gap-0.5">
        <span class="flex min-w-0 items-center gap-2">
          <span class="truncate text-base font-semibold text-highlighted">
            {{ sheet.name }}
          </span>

          <!-- Режим — значком: подпись занимала место у имени, а смысл
            объясняет подсказка -->
          <UTooltip :text="badgeLabel">
            <UBadge
              :icon="badgeIcon"
              :color="badgeColor"
              variant="subtle"
              size="sm"
              class="shrink-0"
              :aria-label="badgeLabel"
            />
          </UTooltip>
        </span>

        <span
          v-if="sheet.data"
          class="truncate text-sm text-secondary"
        >
          {{ classLabel }} · {{ speciesLabel }}
        </span>

        <span
          v-if="sheet.data"
          class="mt-0.5 flex items-center gap-1 text-xs text-muted"
          :title="SHEET_CARD_LABELS.hitPointsHint"
        >
          <UIcon
            name="tabler:heart"
            class="size-3.5 shrink-0 text-error"
          />

          <span class="truncate">
            {{ SHEET_CARD_LABELS.hitPoints }}: {{ sheet.data.health.current }} /
            {{ maxHitPoints }} · {{ SHEET_CARD_LABELS.level }}:
            {{ levelValue }}
          </span>
        </span>
      </div>
    </NuxtLink>

    <!-- Кнопки столбиком — как у карточки своего листа -->
    <div class="flex shrink-0 flex-col gap-1">
      <UTooltip :text="SAVED_SHEETS_LABELS.open">
        <UButton
          icon="tabler:layout-sidebar-right-expand"
          color="neutral"
          variant="soft"
          square
          :aria-label="SAVED_SHEETS_LABELS.open"
          @click.left.exact.prevent="handleOpen"
        />
      </UTooltip>

      <UDropdownMenu :items="menuItems">
        <UButton
          icon="tabler:dots-vertical"
          color="neutral"
          variant="soft"
          square
          :disabled
          :aria-label="SHEET_CARD_LABELS.savedMenuAria"
        />
      </UDropdownMenu>
    </div>
  </div>

  <!-- Диалог один на обе разметки: убрать можно и доступную запись, и потухшую -->
  <ConfirmDialog
    v-model:open="isRemoveOpen"
    :title="SAVED_SHEETS_LABELS.removeTitle"
    :description="SAVED_SHEETS_LABELS.removeDescription"
    :confirm-label="SAVED_SHEETS_LABELS.remove"
    confirm-color="error"
    confirm-icon="tabler:link-off"
    @confirm="confirmRemove"
  />
</template>
