<script setup lang="ts">
  import type {
    AbilityKey,
    CharacterInventoryItem,
    PersonalityFieldKey,
    PreparedSpellKind,
    ProficiencyGroupKey,
    SavingThrowRow,
    SheetKeyTarget,
    SheetPdfVariant,
    SheetRollContext,
    SkillRow,
    SpellAttackRoll,
    SpellCastRequest,
    SpellDamageRoll,
  } from '../model';

  import { ACTION_LABELS } from '~/shared/consts';
  import { ConfirmDialog } from '~initiative/ui-kit';

  import {
    useCharacterSheet,
    useCharacterSheetEditors,
    useCharacterSheetEditRequests,
    useCharacterSheetList,
    useCharacterSheetPdf,
    useCharacterSheetPresence,
    useCharacterSheetSaved,
    useCharacterSheetSaveStatus,
    useCharacterSheetShare,
    useSheetOverlay,
  } from '../composables';
  import {
    ABILITY_LABELS,
    ARMOR_PROFICIENCY_GROUPS,
    combineRollModes,
    DRAFT_CHARACTER_ID,
    EMPTY_DAMAGE_ROLL_SOURCE,
    findCharacterSpell,
    getAbilityCheckValue,
    getClassGrantedSpells,
    getInnateSpells,
    getSkillKeyByName,
    getWeaponAttackBonus,
    getWeaponAttackRollMode,
    getWeaponAttackRollModeSources,
    getWeaponDamageSource,
    isProficientWeapon,
    LANGUAGE_PROFICIENCY_GROUPS,
    parseSheetKey,
    SHEET_ARMOR_CLASS_ICON,
    SHEET_BODY_LABELS,
    SHEET_EDIT_REVOKED_TOAST,
    SHEET_REMOVE_CONFIRM_TITLE,
    SPELL_ATTACK_ROLL_LABELS,
  } from '../model';
  import CharacterSheetSkeleton from './CharacterSheetSkeleton.vue';
  import {
    SheetAbilitiesRow,
    SheetAbilityModal,
    SheetAbilityScoresModal,
    SheetArmorClassModal,
    SheetAttunementModal,
    SheetBackgroundWizardModal,
    SheetCarryingCapacityModal,
    SheetClassesModal,
    SheetClassResourcesModal,
    SheetClassResourcesPanel,
    SheetCurrencyModal,
    SheetCustomItemModal,
    SheetCustomSpellModal,
    SheetDamageModal,
    SheetDefencesPanel,
    SheetEditRequestsBanner,
    SheetEffectModal,
    SheetExhaustionPanel,
    SheetExperienceModal,
    SheetFeatAddModal,
    SheetFeatureAddModal,
    SheetFeatureEditModal,
    SheetHeader,
    SheetHealthModal,
    SheetHealthPanel,
    SheetHealthQuickModal,
    SheetInventoryTabs,
    SheetItemAddModal,
    SheetLongRestModal,
    SheetMagicItemAddModal,
    SheetNameModal,
    SheetNoteModal,
    SheetPersonalityDescriptionModal,
    SheetPersonalityModal,
    SheetPreparedSpellsModal,
    SheetProficienciesPanel,
    SheetProficiencyGroupsModal,
    SheetRollModal,
    SheetSavingThrowsPanel,
    SheetSavingThrowsSettingsModal,
    SheetSettingsModal,
    SheetShareModal,
    SheetShortRestModal,
    SheetSizeModal,
    SheetSkillsPanel,
    SheetSkillsSettingsModal,
    SheetSpeciesWizardModal,
    SheetSpeedModal,
    SheetSpeedTile,
    SheetSpellAbilityModal,
    SheetSpellAddModal,
    SheetSpellcastingModal,
    SheetStatTile,
    SheetToolProficienciesModal,
    SheetVisionModal,
    SheetWeaponProficienciesModal,
  } from './ui';

  // Тело листа переиспользуется в трёх контекстах: отдельная страница, drawer
  // (стандартный режим) и правая панель (широкий режим). «Закрыть» и
  // «развернуть» решает контейнер — тело лишь эмитит события. В drawer крестик
  // даёт стандартная шапка UiDrawer, поэтому свой скрывается через `canClose`.
  const {
    sheetKey,
    canExpand = false,
    canClose = true,
  } = defineProps<{
    /** Ключ открытого листа: с каким листом работает компонент. */
    sheetKey: string;

    canExpand?: boolean;
    canClose?: boolean;
  }>();

  const emit = defineEmits<{
    close: [];
    expand: [];

    /**
     * Лист нужно показать по-другому: право на правки выдали (открыть как
     * свой) или отозвали (открыть по ссылке на просмотр; `null` — ссылки
     * тоже нет, показывать нечего).
     */
    retarget: [target: SheetKeyTarget | null];
  }>();

  const {
    character,
    isLocked,
    isEditorAccess,
    readonlyReason,
    isReadonly,
    toggleLock,
    ensureEditable,
    ensureOwnSheet,
    abilityRows,
    savingThrowRows,
    skillGroups,
    effectiveSpeed,
    featDefences,
    hasFeatDefences,
    formattedProficiencyBonus,
    maxHitPoints,
    maxHitPointsHint,
    initiativeBonus,
    formattedInitiative,
    armorClassValue,
    spellcastingBreakdown,
    spellSlotRows,
    totalWeight,
    carryingCapacity,
    attunement,
    setAbilityScore,
    setSpellSpellcastingAbility,
    spendSpellSlot,
    receiveSpellHealing,
    toggleSavingThrowProficiency,
    toggleInnateSpellPrepared,
    toggleSpellPrepared,
    toggleSpellSlot,
    cycleSkillProficiency,
    setExhaustion,
    adjustClassResource,
    adjustInventoryItemQuantity,
    toggleInventoryItemEquipped,
    toggleInventoryItemAttuned,
    toggleInventoryItemActive,
    adjustInventoryItemCharges,
    restoreInventoryItemCharges,
    toggleInventoryItemTwoHanded,
    setInventoryItemAttackAbility,
    copyInnateSpellToSheet,
    copyInventoryItemToSheet,
    copySpellToSheet,
    removeFeature,
    removeInnateSpell,
    removeInventoryItem,
    removeNote,
    removeSpell,
    toggleInspiration,
    downloadCharacter,
    getRollMode,
    getRollModeSources,
  } = useCharacterSheet(sheetKey);

  // Действия над листом целиком (копия и удаление) живут в общем состоянии
  // списка: оттуда же берётся остаток лимита активных листов, а список за
  // мутацией обновляется сам.
  const {
    canCreate,
    isMutating,
    ensureLoaded,
    duplicate,
    copyShared,
    remove: removeSheet,
  } = useCharacterSheetList();

  // Доступ по ссылке: состояние читает меню шапки, меняет — модалка.
  const { isSheetShared, getShareUrl, getShareUrlByToken } =
    useCharacterSheetShare();

  // Токен, по которому открыт чужой лист: им меню сохраняет его к себе.
  // Он же — ключ листа, поэтому отдельно его хранить незачем.
  const sheetTarget = parseSheetKey(sheetKey);

  const viewedShareToken =
    sheetTarget.source === 'shared' ? sheetTarget.id : null;

  const isShared = computed(() => isSheetShared(character.value.id));

  /** Лист свой: запросы на правки и управление доступом — только здесь. */
  const isOwnSheet = computed(() => !isReadonly.value && !isEditorAccess.value);

  // Запросы на правки своего листа показываются баннером над ним. Перечитываются
  // при открытии листа и когда сводка у шлема изменилась: новый запрос мог
  // прийти, пока лист открыт. Цикла нет: решение по запросу перечитывает
  // сводку, сводка — список, а загрузка списка сводку уже не трогает.
  const { load: loadEditors } = useCharacterSheetEditors();
  const { count: incomingEditRequests } = useCharacterSheetEditRequests();

  watch(
    [() => character.value.id, isOwnSheet, incomingEditRequests],
    ([sheetId, ownSheet]) => {
      if (ownSheet && sheetId !== DRAFT_CHARACTER_ID) {
        void loadEditors(sheetId);
      }
    },
    { immediate: true },
  );

  // Совместная правка: пока лист открыт на правку (владельцем или редактором),
  // он отмечается на сервере, и по версии из ответа автосохранение подтягивает
  // чужие правки. Лист на просмотр не отмечается — зритель ничего не меняет.
  const presenceSheetId = computed(() =>
    isReadonly.value || character.value.id === DRAFT_CHARACTER_ID
      ? ''
      : character.value.id,
  );

  // Редактору чужого листа отметка заодно сообщает, что право отозвали.
  const { isAccessLost } = useCharacterSheetPresence(
    presenceSheetId,
    isEditorAccess,
  );

  // Сохранить чужой лист к себе может только тот, у кого есть доступ к самому
  // инструменту: обе ручки закрыты авторизацией, анониму их показывать нечестно.
  // Копия доступна с любого чужого листа — и по ссылке, и открытого
  // администратором; закладка в «Другие листы» — только у листа по ссылке.
  const { isLoggedIn } = useUser();

  const {
    savedSheets,
    load: loadSaved,
    canSave: canSaveLink,
    ensureLoaded: ensureSavedLoaded,
    isTokenSaved,
    findByToken,
    save: saveLink,
    requestEdit,
  } = useCharacterSheetSaved();

  const canSaveShared = computed(() => isReadonly.value && isLoggedIn.value);

  // Попросить правки можно только у листа по ссылке: запрос привязан к
  // сохранённой ссылке, а у листа, открытого администратором, её нет.
  const canRequestEdit = computed(
    () => canSaveShared.value && readonlyReason.value === 'shared',
  );

  const viewedEditStatus = computed(() => {
    const saved = viewedShareToken ? findByToken(viewedShareToken) : undefined;

    return saved?.editStatus ?? null;
  });

  // Право на правки выдано — промежуточного режима «просмотр с кнопкой правки»
  // нет: лист сразу открывается как свой, по id. Срабатывает и когда право
  // пришло, пока лист открыт по ссылке. Куда именно «открыть», решает
  // контейнер: страница меняет адрес, окно ширмы — свой лист.
  watch(
    () => canRequestEdit.value && viewedEditStatus.value === 'APPROVED',
    (isApproved) => {
      if (isApproved) {
        emit('retarget', { source: 'own', id: character.value.id });
      }
    },
    { immediate: true },
  );

  const isLinkSaved = computed(() =>
    viewedShareToken ? isTokenSaved(viewedShareToken) : false,
  );

  // Экспорт в PDF: сборщик грузится по клику, поэтому у пункта меню есть
  // собственное состояние загрузки.
  const { isExporting: isPdfExporting, exportToPdf } = useCharacterSheetPdf();

  /**
   * Экспорт открытого листа в PDF. В QR-код уходит ссылка владельца (у своего
   * сохранённого листа без ссылки экспорт её включает), а у листа, открытого по
   * ссылке, — та самая ссылка, по которой его открыли. Редактор чужого листа
   * доступ не выдаёт — это право владельца.
   *
   * @param variant вид листа, выбранный в подменю.
   */
  function handleDownloadPdf(variant: SheetPdfVariant): void {
    void exportToPdf(character.value, {
      shareUrl:
        getShareUrl(character.value.id) ?? getShareUrlByToken(viewedShareToken),
      ensureShare:
        isOwnSheet.value && character.value.id !== DRAFT_CHARACTER_ID,
      variant,
    });
  }

  const overlay = useSheetOverlay();

  const toast = useToast();

  /**
   * Право на правки отозвали, пока лист был открыт: правки сразу закрываются —
   * лист переоткрывается на просмотр по сохранённой ссылке, а без неё (ссылку
   * тоже отключили) — возвращаемся к списку листов.
   */
  async function handleEditAccessLost(): Promise<void> {
    toast.add({
      title: SHEET_EDIT_REVOKED_TOAST.title,
      description: SHEET_EDIT_REVOKED_TOAST.description,
      color: 'warning',
      icon: 'tabler:eye',
    });

    // Свежий список, а не закэшированный: в нём право ещё «выдано», и лист по
    // ссылке сразу вернул бы на правку.
    await loadSaved();

    const sheetId = character.value.id;
    const saved = savedSheets.value.find((sheet) => sheet.sheetId === sheetId);

    emit('retarget', saved ? { source: 'shared', id: saved.shareToken } : null);
  }

  watch(
    () => isEditorAccess.value && isAccessLost.value,
    (isLost) => {
      if (isLost) {
        void handleEditAccessLost();
      }
    },
  );

  // Статус автосохранения пишет автосейв контейнера (страница/панель/drawer),
  // тело листа лишь показывает его в шапке.
  const saveStatus = useCharacterSheetSaveStatus(sheetKey);

  // У листа по ссылке автосейва нет: индикатор скрывается, иначе гость видел бы
  // «Сохранено» о чужом листе, который он не сохранял.
  const headerSaveStatus = computed(() =>
    isReadonly.value ? null : saveStatus.value,
  );

  const isRemoveOpen = ref(false);

  const removeDescription = computed(
    () =>
      `Лист «${character.value.name}» переедет в историю — его можно будет восстановить, пока в лимите есть свободное место.`,
  );

  // Лимиты нужны пунктам меню «Создать копию» и сохранения чужого листа: на
  // отдельной странице списки ещё не загружались, в панели и дровере — уже
  // загружены. Оба списка — приватные ручки: анониму они ответили бы 401 и зря
  // зажгли ошибку в общем состоянии, поэтому у листа по ссылке грузим их только
  // зрителю с доступом к инструменту.
  //
  // Наблюдатель, а не разовый вызов на маунте: страница листа по ссылке —
  // единственная в разделе без гарда, профиль на ней догружается уже после
  // монтирования, и к первому рендеру роль ещё неизвестна.
  watch(
    [canSaveShared, readonlyReason],
    ([saveShared, reason]) => {
      if (!saveShared) {
        return;
      }

      void ensureLoaded();

      // «Другие листы» хранят ссылки, а у листа, открытого администратором,
      // ссылки нет — сохранять его туда нечем.
      if (reason === 'shared') {
        void ensureSavedLoaded();
      }
    },
    { immediate: true },
  );

  onMounted(() => {
    if (isReadonly.value) {
      return;
    }

    void ensureLoaded();
  });

  // Блок из двух колонок нужен в двух местах: в широком контейнере — как левая
  // часть сетки, в узком (<1024px) — внутри первой вкладки «Основное». Единое
  // определение через reusable-template держит обработчики здесь и не плодит
  // дубли разметки.
  //
  // Адаптив считаем по ширине КОНТЕЙНЕРА, а не вьюпорта: в узком drawer/панели
  // лист должен сворачиваться в один столбец, даже когда окно шире 1024px
  // (иначе внутри drawer остаётся десктопная сетка и всё сжимается).
  //
  // До первого замера содержимое не рендерим вовсе — вместо него скелетон.
  // Угадывать раскладку по вьюпорту нельзя: в дровере и панели догадка почти
  // всегда неверна, лист монтировался широким и тут же перестраивался — было
  // видно, как вкладка «Основное» «подгружается» после открытия. Все
  // контейнеры листа клиентские (`ClientOnly`, drawer), поэтому замер в
  // `onMounted` успевает до первой отрисовки кадра и скелетон в обычном
  // случае даже не показывается.
  const rootRef = ref<HTMLElement | null>(null);
  const { width: observedWidth } = useElementSize(rootRef);

  // Первое измерение снимаем сами на маунте: `ResizeObserver` сообщает ширину
  // только после кадра — лист лишний кадр стоял бы скелетоном.
  const mountedWidth = ref(0);

  onMounted(() => {
    mountedWidth.value = rootRef.value?.clientWidth ?? 0;
  });

  const rootWidth = computed(() => observedWidth.value || mountedWidth.value);

  /** Контейнер измерен — лист можно рендерить сразу в верной раскладке. */
  const isMeasured = computed(() => rootWidth.value > 0);

  const isWide = computed(() => rootWidth.value >= 1024);

  // Синхронизация высоты правой колонки (характеристики + вкладки) с левой
  // сводкой. Grid-трек `1fr` не ограничивает высоту в auto-высотном контейнере,
  // поэтому длинный список заклинаний раздувал бы блок. Меряем высоту левой
  // колонки и ряда характеристик и явно ограничиваем блок вкладок = левая −
  // характеристики − зазор; список внутри скроллится. Только в широком режиме.
  const leftColumnRef = ref<HTMLElement | null>(null);
  const abilitiesRef = ref<HTMLElement | null>(null);
  const { height: leftColumnHeight } = useElementSize(leftColumnRef);
  const { height: abilitiesHeight } = useElementSize(abilitiesRef);

  const RIGHT_COLUMN_GAP = 16;

  const tabsStyle = computed(() => {
    if (!isWide.value || leftColumnHeight.value <= 0) {
      return undefined;
    }

    const maxHeight = Math.max(
      0,
      Math.round(
        leftColumnHeight.value - abilitiesHeight.value - RIGHT_COLUMN_GAP,
      ),
    );

    return { maxHeight: `${maxHeight}px` };
  });

  const [DefineSummary, ReuseSummary] = createReusableTemplate();

  // Без destroyOnClose: закрытый оверлей удаляется из реестра useOverlay,
  // и повторный open() бросает «Overlay not found». Компонент модалки и так
  // размонтируется после закрытия, поэтому черновики сбрасываются.
  const abilityModal = overlay.create(SheetAbilityModal, {
    props: {
      sheetKey,
      abilityKey: 'strength',
    },
  });

  // Набор характеристик целиком (как в калькуляторе) — в отличие от модалки
  // одной характеристики, ему нечего передавать: всё нужное он берёт из листа.
  const abilityScoresModal = overlay.create(SheetAbilityScoresModal, {
    props: { sheetKey },
  });

  const speedModal = overlay.create(SheetSpeedModal, {
    props: { sheetKey },
  });

  const healthModal = overlay.create(SheetHealthModal, {
    props: { sheetKey },
  });

  const healthQuickModal = overlay.create(SheetHealthQuickModal, {
    props: { sheetKey },
  });

  const shortRestModal = overlay.create(SheetShortRestModal, {
    props: { sheetKey },
  });

  const longRestModal = overlay.create(SheetLongRestModal, {
    props: { sheetKey },
  });

  const nameModal = overlay.create(SheetNameModal, {
    props: { sheetKey },
  });

  const visionModal = overlay.create(SheetVisionModal, {
    props: { sheetKey },
  });

  const rollModal = overlay.create(SheetRollModal, {
    props: {
      sheetKey,
      title: '',
      modifier: 0,
      ability: 'strength',
    },
  });

  const damageModal = overlay.create(SheetDamageModal, {
    props: {
      sheetKey,
      title: '',
      damage: EMPTY_DAMAGE_ROLL_SOURCE,
    },
  });

  const experienceModal = overlay.create(SheetExperienceModal, {
    props: { sheetKey },
  });

  const armorClassModal = overlay.create(SheetArmorClassModal, {
    props: { sheetKey },
  });

  const classResourcesModal = overlay.create(SheetClassResourcesModal, {
    props: { sheetKey },
  });

  const skillsSettingsModal = overlay.create(SheetSkillsSettingsModal, {
    props: { sheetKey },
  });

  const savingThrowsSettingsModal = overlay.create(
    SheetSavingThrowsSettingsModal,
    {
      props: { sheetKey },
    },
  );

  const currencyModal = overlay.create(SheetCurrencyModal, {
    props: { sheetKey },
  });

  const carryingCapacityModal = overlay.create(SheetCarryingCapacityModal, {
    props: { sheetKey },
  });

  const attunementModal = overlay.create(SheetAttunementModal, {
    props: { sheetKey },
  });

  const proficiencyGroupsModal = overlay.create(SheetProficiencyGroupsModal, {
    props: {
      sheetKey,
      title: '',
      target: 'armor',
      groups: [],
    },
  });

  const weaponProficienciesModal = overlay.create(
    SheetWeaponProficienciesModal,
    {
      props: { sheetKey },
    },
  );

  const toolProficienciesModal = overlay.create(SheetToolProficienciesModal, {
    props: { sheetKey },
  });

  const speciesWizardModal = overlay.create(SheetSpeciesWizardModal, {
    props: { sheetKey },
  });

  // Клик по классу в шапке открывает СПИСОК классов персонажа: оттуда класс
  // меняют, добавляют второй (мультикласс) и удаляют ненужный.
  const classesModal = overlay.create(SheetClassesModal, {
    props: { sheetKey },
  });

  const backgroundWizardModal = overlay.create(SheetBackgroundWizardModal, {
    props: { sheetKey },
  });

  const sizeModal = overlay.create(SheetSizeModal, {
    props: { sheetKey },
  });

  const settingsModal = overlay.create(SheetSettingsModal, {
    props: {
      character: character.value,
    },
  });

  const shareModal = overlay.create(SheetShareModal, {
    props: {
      sheetId: '',
    },
  });

  const featureAddModal = overlay.create(SheetFeatureAddModal, {
    props: { sheetKey },
  });

  const featureEditModal = overlay.create(SheetFeatureEditModal, {
    props: {
      sheetKey,
      featureId: '',
    },
  });

  const featAddModal = overlay.create(SheetFeatAddModal, {
    props: { sheetKey },
  });

  // Одна модалка на добавление и правку заметки: идентификатор пустой — форма
  // создаёт новую запись.
  const noteModal = overlay.create(SheetNoteModal, {
    props: {
      sheetKey,
      noteId: null,
    },
  });

  // Одна модалка на добавление и правку своего эффекта — тем же приёмом, что и
  // заметка: пустой идентификатор означает новую запись.
  const effectModal = overlay.create(SheetEffectModal, {
    props: {
      sheetKey,
      effectId: null,
    },
  });

  // Одна модалка на все приметы: поле, с которого начали правку, получает
  // курсор — null означает вход карандашом, без выделенного поля.
  const personalityModal = overlay.create(SheetPersonalityModal, {
    props: {
      sheetKey,
      field: null,
    },
  });

  const personalityDescriptionModal = overlay.create(
    SheetPersonalityDescriptionModal,
    {
      props: { sheetKey },
    },
  );

  const spellAddModal = overlay.create(SheetSpellAddModal, {
    props: { sheetKey },
  });

  // Одна модалка на добавление и редактирование своего заклинания: URL пустой —
  // форма создаёт новое.
  const customSpellModal = overlay.create(SheetCustomSpellModal, {
    props: {
      sheetKey,
      spellUrl: null,
    },
  });

  const spellcastingModal = overlay.create(SheetSpellcastingModal, {
    props: {
      sheetKey,
      classUrl: '',
    },
  });

  // Заклинание приходит нажатием пункта меню строки: значения при создании —
  // лишь отправная точка, `open()` подставляет нужные.
  const spellAbilityModal = overlay.create(SheetSpellAbilityModal, {
    props: { spellName: '', ability: null, classAbility: null },
  });

  // Вид подготовки приходит нажатием на плитку: значение при создании — лишь
  // отправная точка, `open()` подставляет нужное.
  const preparedSpellsModal = overlay.create(SheetPreparedSpellsModal, {
    props: {
      sheetKey,
      kind: 'spells',
    },
  });

  const itemAddModal = overlay.create(SheetItemAddModal, {
    props: { sheetKey },
  });

  const magicItemAddModal = overlay.create(SheetMagicItemAddModal, {
    props: { sheetKey },
  });

  // Одна модалка на добавление и редактирование своего предмета: идентификатор
  // пустой — форма создаёт новый.
  const customItemModal = overlay.create(SheetCustomItemModal, {
    props: {
      sheetKey,
      inventoryItemId: null,
    },
  });

  function handleAbilityEdit(abilityKey: AbilityKey) {
    if (!ensureEditable()) {
      return;
    }

    abilityModal.open({ sheetKey, abilityKey });
  }

  function handleAbilityScoresEdit() {
    if (!ensureEditable()) {
      return;
    }

    abilityScoresModal.open();
  }

  function handleAbilityRoll(abilityKey: AbilityKey) {
    rollModal.open({
      sheetKey,
      title: `Проверка: ${ABILITY_LABELS[abilityKey]}`,
      modifier: getAbilityCheckValue(character.value, abilityKey),
      ability: abilityKey,
    });
  }

  // Характеристика под курсором: пока плитка наведена, её навыки подсвечены в
  // списке — так видно, на что влияет значение, ещё до открытия настроек.
  const highlightedAbility = ref<AbilityKey | null>(null);

  function handleAbilityHighlight(abilityKey: AbilityKey | null) {
    highlightedAbility.value = abilityKey;
  }

  function handleAbilityAdjust(abilityKey: AbilityKey, delta: number) {
    if (!ensureEditable()) {
      return;
    }

    setAbilityScore(abilityKey, character.value.abilities[abilityKey] + delta);
  }

  function handleSpeedEdit() {
    if (!ensureEditable()) {
      return;
    }

    speedModal.open();
  }

  function handleHealthEdit() {
    // Чужой лист хиты не меняет ни быстрой модалкой, ни полной — обе пишут
    // в документ, а сохранять зрителю некуда.
    if (isReadonly.value) {
      return;
    }

    // В заблокированном (игровом) режиме клик по хитам открывает быструю
    // модалку урона/лечения; в режиме редактирования — полную настройку.
    if (isLocked.value) {
      healthQuickModal.open();

      return;
    }

    healthModal.open();
  }

  /**
   * Короткий отдых — игровое действие: запертый лист его разрешает, чужой
   * (открытый по ссылке) нет, потому что траты костей зрителю некуда сохранить.
   */
  function handleShortRest() {
    if (isReadonly.value) {
      return;
    }

    shortRestModal.open();
  }

  /** Продолжительный отдых — такое же игровое действие, как короткий. */
  function handleLongRest() {
    if (isReadonly.value) {
      return;
    }

    longRestModal.open();
  }

  function handleNameEdit() {
    if (!ensureEditable()) {
      return;
    }

    nameModal.open();
  }

  function handleProgressEdit() {
    if (!ensureEditable()) {
      return;
    }

    experienceModal.open();
  }

  function handleArmorClassEdit() {
    if (!ensureEditable()) {
      return;
    }

    armorClassModal.open();
  }

  function handleClassResourcesEdit() {
    if (!ensureEditable()) {
      return;
    }

    classResourcesModal.open();
  }

  function handleSkillsSettings() {
    if (!ensureEditable()) {
      return;
    }

    skillsSettingsModal.open();
  }

  function handleSavingThrowsSettings() {
    if (!ensureEditable()) {
      return;
    }

    savingThrowsSettingsModal.open();
  }

  function handleCurrencyEdit() {
    if (!ensureEditable()) {
      return;
    }

    currencyModal.open();
  }

  function handleCarryingCapacityEdit() {
    if (!ensureEditable()) {
      return;
    }

    carryingCapacityModal.open();
  }

  function handleAttunementEdit() {
    if (!ensureEditable()) {
      return;
    }

    attunementModal.open();
  }

  function handleProficienciesEdit(group: ProficiencyGroupKey) {
    if (!ensureEditable()) {
      return;
    }

    if (group === 'armor') {
      proficiencyGroupsModal.open({
        sheetKey,
        title: 'Владение бронёй',
        target: 'armor',
        groups: ARMOR_PROFICIENCY_GROUPS,
      });
    }

    if (group === 'weapons') {
      weaponProficienciesModal.open();
    }

    if (group === 'tools') {
      toolProficienciesModal.open();
    }

    if (group === 'languages') {
      proficiencyGroupsModal.open({
        sheetKey,
        title: 'Владение языками',
        target: 'languages',
        groups: LANGUAGE_PROFICIENCY_GROUPS,
      });
    }
  }

  function handleInitiativeRoll() {
    rollModal.open({
      sheetKey,
      title: 'Инициатива',
      modifier: initiativeBonus.value,
      ability: 'dexterity',
      actionLabel: 'Бросить инициативу',
      mode: getRollMode({ kind: 'initiative' }),
    });
  }

  function handleSavingThrowRoll(row: SavingThrowRow) {
    rollModal.open({
      sheetKey,
      title: `Спасбросок: ${ABILITY_LABELS[row.key]}`,
      modifier: row.value,
      // Характеристика строки, а не самого спасброска: от неё модалка считает
      // подмену, а в подменённом спасброске это уже другая характеристика.
      ability: row.ability,
      actionLabel: 'Бросить спасбросок',
      mode: getRollMode({ kind: 'savingThrow', ability: row.key }),
      // Источник спасброска лист не знает — его называет игрок в модалке:
      // выдать преимущество против яда по предмету «против заклинаний» хуже,
      // чем спросить.
      resolveMode: (source) =>
        getRollMode({
          kind: 'savingThrow',
          ability: row.key,
          againstMagic: source.againstMagic,
          againstCondition: source.condition ?? undefined,
        }),
    });
  }

  function handleSkillRoll(row: SkillRow) {
    rollModal.open({
      sheetKey,
      title: `Проверка: ${row.displayName}`,
      modifier: row.value,
      ability: row.ability,
      mode: getRollMode({
        kind: 'skill',
        ability: row.ability,
        // Свой навык игрока в словаре эффектов не значится — флагов у него нет.
        skill: getSkillKeyByName(row.name),
      }),
    });
  }

  /** Трата одного заряда предмета нажатием на плитку зарядов. */
  function handleItemChargeSpend(inventoryItemId: string) {
    adjustInventoryItemCharges(inventoryItemId, -1);
  }

  function handleItemAttackRoll(inventoryItem: CharacterInventoryItem) {
    if (!inventoryItem.weapon) {
      return;
    }

    // Окно получает атаку по правилам и выбор игрока отдельно: подсказка
    // «По правилам — Сила» остаётся верной, а выбранная характеристика
    // подменяется в окне так же, как при ручном выборе.
    const attack = getWeaponAttackBonus(
      character.value,
      inventoryItem.weapon,
      isProficientWeapon(character.value, inventoryItem),
      null,
    );

    const inventoryItemId = inventoryItem.id;

    const attackContext: SheetRollContext = {
      kind: 'attack',
      attackType: inventoryItem.weapon.ranged ? 'ranged' : 'melee',
    };

    rollModal.open({
      sheetKey,
      title: `Атака: ${inventoryItem.name}`,
      modifier: attack.value,
      ability: attack.ability,
      selectedAbility: inventoryItem.attackAbility,
      // Зритель чужого листа выбирает характеристику на один бросок: сохранить
      // её ему некуда.
      rememberAbility: isReadonly.value
        ? undefined
        : (ability) => setInventoryItemAttackAbility(inventoryItemId, ability),
      actionLabel: 'Бросить атаку',
      // Режим дают два независимых источника: помеха тяжёлого оружия не по руке
      // (правила 2024) и активные эффекты — Опутанный бьёт с помехой. Свести их
      // можно только правилом 5e, поэтому не «или», а `combineRollModes`.
      mode: combineRollModes(
        getWeaponAttackRollMode(attack),
        getRollMode(attackContext),
      ),
      // Окно называет, откуда взялись преимущество и помеха: сам значок режима
      // о причине не говорит.
      modeSources: [
        ...getWeaponAttackRollModeSources(attack),
        ...getRollModeSources(attackContext),
      ],
    });
  }

  /**
   * Бросок атаки заклинанием: тот же к20 с модификатором, что у оружия, а
   * преимущество и помеху дают эффекты атаки заклинанием (`attack.spell.*`).
   * Ячейку не тратит — её тратит бросок урона, он и есть накладывание.
   *
   * @param attack бонус и характеристика заклинательства заклинания.
   * @returns true — атака брошена, а не отменена.
   */
  async function rollSpellAttack(attack: SpellAttackRoll): Promise<boolean> {
    const attackContext: SheetRollContext = {
      kind: 'attack',
      attackType: 'spell',
    };

    const isRolled = await rollModal.open({
      sheetKey,
      title: attack.title,
      modifier: attack.modifier,
      ability: attack.ability,
      actionLabel: SPELL_ATTACK_ROLL_LABELS.action,
      mode: getRollMode(attackContext),
      modeSources: getRollModeSources(attackContext),
    }).result;

    return isRolled === true;
  }

  /**
   * Сотворение заклинания кнопкой строки: атака (если заклинание атакует),
   * затем то же окно урона, что у плитки урона, — оно и тратит ячейку круга.
   * Отмена любого окна обрывает сотворение: ячейка остаётся. Без урона ячейка
   * тратится сразу после атаки либо сразу по нажатию; заговор её не тратит.
   *
   * @param cast атака, урон и круг заклинания.
   */
  async function handleSpellCast(cast: SpellCastRequest) {
    if (cast.attack && !(await rollSpellAttack(cast.attack))) {
      return;
    }

    if (cast.damage) {
      await handleSpellDamageRoll(cast.damage);

      return;
    }

    spendSpellSlot(cast.level);
  }

  function handleItemDamageRoll(inventoryItem: CharacterInventoryItem) {
    const damage = inventoryItem.weapon
      ? getWeaponDamageSource(
          character.value,
          inventoryItem.weapon,
          inventoryItem.twoHanded,
          inventoryItem.attackAbility,
        )
      : null;

    if (!damage) {
      return;
    }

    damageModal.open({
      sheetKey,
      title: `Урон: ${inventoryItem.name}`,
      damage,
    });
  }

  /**
   * Бросок урона заклинанием: кроме кубов тратится ячейка — бросок и есть
   * накладывание. Круг ячейки игрок выбирает в окне: ячейка выше круга
   * заклинания прибавляет к броску усиление справочника. Ячейка уходит только
   * после подтверждённого броска: окно настройки можно и закрыть, ничего не
   * бросив. Заговорам и кругам, которых класс не даёт, тратить нечего.
   */
  async function handleSpellDamageRoll(roll: SpellDamageRoll) {
    const rollResult = await damageModal.open({
      sheetKey,
      title: roll.title,
      damage: roll.damage,
      healing: roll.healing,
      spellLevel: roll.level,
      upcastNotation: roll.upcastNotation,
    }).result;

    // Ячейки круга кончились — заклинание не сотворено, и лечить нечем: лист
    // уже предупредил, что тратить нечего
    if (!rollResult || !spendSpellSlot(rollResult.slotLevel ?? roll.level)) {
      return;
    }

    // Лечение себя прибавляется к хитам листа: окно отдаёт выпавшее число и
    // то, оставил ли игрок галочку «себе»
    if (
      roll.healing
      && rollResult.isAppliedToSelf
      && rollResult.total !== null
    ) {
      receiveSpellHealing(roll.healing.kind, rollResult.total);
    }
  }

  function handleVisionEdit() {
    if (!ensureEditable()) {
      return;
    }

    visionModal.open();
  }

  function handleSpeciesEdit() {
    if (!ensureEditable()) {
      return;
    }

    speciesWizardModal.open();
  }

  const availableInnateSpells = computed(() =>
    getInnateSpells(character.value),
  );

  // Заклинания классовых умений идут своим списком: во вкладке они встают в
  // круги книги, а не в группу врождённых
  const classGrantedSpells = computed(() =>
    getClassGrantedSpells(character.value),
  );

  function handleClassEdit() {
    if (!ensureEditable()) {
      return;
    }

    classesModal.open();
  }

  function handleBackgroundEdit() {
    if (!ensureEditable()) {
      return;
    }

    backgroundWizardModal.open();
  }

  function handleSizeEdit() {
    if (!ensureEditable()) {
      return;
    }

    sizeModal.open();
  }

  function handleFeatureAdd() {
    if (!ensureEditable()) {
      return;
    }

    featureAddModal.open();
  }

  function handleFeatAdd() {
    if (!ensureEditable()) {
      return;
    }

    featAddModal.open();
  }

  function handleFeatureEdit(featureId: string) {
    if (!ensureEditable()) {
      return;
    }

    featureEditModal.open({ sheetKey, featureId });
  }

  function handleEffectAdd() {
    if (!ensureEditable()) {
      return;
    }

    effectModal.open({ sheetKey, effectId: null });
  }

  function handleEffectEdit(effectId: string) {
    if (!ensureEditable()) {
      return;
    }

    effectModal.open({ sheetKey, effectId });
  }

  // Заметки ведут по ходу игры, поэтому замок их не запирает — только чужой лист.
  function handleNoteAdd() {
    if (!ensureOwnSheet()) {
      return;
    }

    noteModal.open({ sheetKey, noteId: null });
  }

  function handleNoteEdit(noteId: string) {
    if (!ensureOwnSheet()) {
      return;
    }

    noteModal.open({ sheetKey, noteId });
  }

  function handlePersonalityEdit(field: PersonalityFieldKey | null) {
    if (!ensureEditable()) {
      return;
    }

    personalityModal.open({ sheetKey, field });
  }

  function handlePersonalityDescriptionEdit() {
    if (!ensureEditable()) {
      return;
    }

    personalityDescriptionModal.open();
  }

  function handleSpellAdd() {
    if (!ensureEditable()) {
      return;
    }

    spellAddModal.open();
  }

  function handleCustomSpellAdd() {
    if (!ensureEditable()) {
      return;
    }

    customSpellModal.open({ sheetKey, spellUrl: null });
  }

  function handleSpellEdit(spellUrl: string) {
    if (!ensureEditable()) {
      return;
    }

    customSpellModal.open({ sheetKey, spellUrl });
  }

  /**
   * Копия каталожного заклинания в лист: экшен дозагружает описание из
   * справочника, поэтому асинхронный — ошибку запроса он гасит сам.
   */
  function handleSpellCopy(spellUrl: string) {
    void copySpellToSheet(spellUrl);
  }

  function handleInnateSpellCopy(spellUrl: string) {
    void copyInnateSpellToSheet(spellUrl);
  }

  /**
   * Настройка характеристики одного заклинания: от неё считаются его Сл
   * спасброска и бонус атаки. «От класса» возвращает запись к общему подсчёту.
   *
   * @param spellUrl URL заклинания.
   */
  async function handleSpellAbilityEdit(spellUrl: string) {
    if (!ensureEditable()) {
      return;
    }

    const spell = findCharacterSpell(character.value, spellUrl);

    if (!spell) {
      return;
    }

    const ability = await spellAbilityModal.open({
      spellName: spell.name,
      ability: spell.spellcastingAbility ?? null,
      // Что подставит «Авто»: характеристика первого класса-заклинателя — по
      // ней лист считает заклинания книги.
      classAbility: spellcastingBreakdown.value.ability,
    }).result;

    if (ability === undefined) {
      return;
    }

    setSpellSpellcastingAbility(spellUrl, ability);
  }

  function handleSpellcastingEdit(classUrl: string) {
    if (!ensureEditable()) {
      return;
    }

    spellcastingModal.open({ sheetKey, classUrl });
  }

  function handlePreparedSpellsEdit(kind: PreparedSpellKind) {
    if (!ensureEditable()) {
      return;
    }

    preparedSpellsModal.open({ sheetKey, kind });
  }

  function handleSettingsEdit() {
    if (!ensureEditable()) {
      return;
    }

    settingsModal.open({ character: character.value, sheetKey });
  }

  function handleItemAdd() {
    if (!ensureEditable()) {
      return;
    }

    itemAddModal.open();
  }

  function handleMagicItemAdd() {
    if (!ensureEditable()) {
      return;
    }

    magicItemAddModal.open();
  }

  function handleCustomItemAdd() {
    if (!ensureEditable()) {
      return;
    }

    customItemModal.open({ sheetKey, inventoryItemId: null });
  }

  function handleItemEdit(inventoryItemId: string) {
    if (!ensureEditable()) {
      return;
    }

    customItemModal.open({ sheetKey, inventoryItemId });
  }

  /** Копия каталожного предмета в лист — как и у заклинания, с дозагрузкой. */
  function handleItemCopy(inventoryItemId: string) {
    void copyInventoryItemToSheet(inventoryItemId);
  }

  /**
   * Копия открытого листа: копируется текущее состояние вместе с правками,
   * которые ещё не успел отправить автосейв. Тост об успехе показывает список.
   */
  async function handleDuplicate() {
    await duplicate(character.value);
  }

  /** Запрос на удаление листа — подтверждение показывает диалог. */
  function handleRemove() {
    isRemoveOpen.value = true;
  }

  /** Управление доступом по ссылке — только у владельца открытого листа. */
  function handleShare() {
    shareModal.open({ sheetId: character.value.id });
  }

  /** Копия чужого листа себе: дальше это обычный свой лист. */
  async function handleCopyShared() {
    await copyShared(character.value);
  }

  /** Сохранение ссылки на чужой лист в раздел «Другие листы». */
  async function handleSaveLink() {
    if (!viewedShareToken) {
      return;
    }

    await saveLink(viewedShareToken);
  }

  /** Запрос права на правки чужого листа; несохранённая ссылка сохранится. */
  async function handleRequestEdit() {
    if (!viewedShareToken) {
      return;
    }

    await requestEdit(viewedShareToken);
  }

  /** Подтверждённое удаление: лист уходит в историю, затем закрывается. */
  async function handleRemoveConfirm() {
    if (!(await removeSheet(character.value.id))) {
      return;
    }

    isRemoveOpen.value = false;

    toast.add({
      title: 'Лист персонажа удалён',
      description: 'Его можно восстановить из истории листов.',
      color: 'success',
      icon: 'tabler:trash',
    });

    emit('close');
  }

  /** Закрытие листа — конкретное действие определяет контейнер. */
  function handleClose() {
    emit('close');
  }

  /** Запрос открыть лист на отдельной странице (из drawer или панели). */
  function handleExpand() {
    emit('expand');
  }
</script>

<template>
  <div
    ref="rootRef"
    class="@container mx-auto flex w-full max-w-350 flex-col gap-4"
  >
    <!-- До замера ширины контейнера — скелетон: он свёрстан на
      container-запросах и совпадает с листом в любой раскладке, а подмена
      происходит до первой отрисовки, поэтому глазу видна только когда контейнер
      действительно ещё не готов -->
    <CharacterSheetSkeleton v-if="!isMeasured" />

    <template v-else>
      <SheetHeader
        :sheet-key="sheetKey"
        :character="character"
        :locked="isLocked"
        :can-expand="canExpand"
        :can-close="canClose"
        :can-duplicate="canCreate"
        :readonly-reason="readonlyReason"
        :shared="isShared"
        :save-status="headerSaveStatus"
        :pdf-loading="isPdfExporting"
        :can-save-shared="canSaveShared"
        :can-copy-shared="canCreate && !isMutating"
        :can-save-link="canSaveLink"
        :link-saved="isLinkSaved"
        :editor-access="isEditorAccess"
        :can-request-edit="canRequestEdit"
        :edit-status="viewedEditStatus"
        @close="handleClose"
        @download="downloadCharacter"
        @download-pdf="handleDownloadPdf"
        @duplicate="handleDuplicate"
        @remove="handleRemove"
        @share="handleShare"
        @copy-shared="handleCopyShared"
        @save-link="handleSaveLink"
        @request-edit="handleRequestEdit"
        @expand="handleExpand"
        @edit-ability-scores="handleAbilityScoresEdit"
        @edit-background="handleBackgroundEdit"
        @edit-class="handleClassEdit"
        @edit-name="handleNameEdit"
        @edit-progress="handleProgressEdit"
        @edit-settings="handleSettingsEdit"
        @edit-size="handleSizeEdit"
        @edit-species="handleSpeciesEdit"
        @edit-vision="handleVisionEdit"
        @long-rest="handleLongRest"
        @short-rest="handleShortRest"
        @toggle-inspiration="toggleInspiration"
        @toggle-lock="toggleLock"
      />

      <SheetEditRequestsBanner
        v-if="isOwnSheet"
        :sheet-id="character.id"
      />

      <div class="relative flex items-center justify-center py-1">
        <div
          class="h-px w-full bg-linear-to-r from-transparent via-primary/40 to-transparent"
        />

        <div
          class="absolute size-2 rotate-45 border border-primary bg-default"
        />
      </div>

      <DefineSummary>
        <!--
          В узком месте (контейнер уже @xl: телефон, окно ширмы) колонки-обёртки
          и пары плиток схлопываются в display:contents: все блоки становятся
          прямыми элементами сетки. Меряется сам лист, а не экран: узкое окно
          на широком мониторе получает ту же раскладку, что телефон.
          Четыре плитки показателей без order-* всплывают наверх (2×2, а с @md —
          одной строкой), остальные блоки растягиваются на всю ширину и идут в
          порядке order-*: здоровье → истощение → ресурсы класса → навыки →
          спасброски → владения. С @xl колонки восстанавливаются —
          двухколоночная раскладка прежняя.
        -->
        <div class="grid grid-cols-2 gap-4 @max-xl:@md:grid-cols-4">
          <div class="flex flex-col gap-4 @max-xl:contents">
            <div class="grid grid-cols-2 gap-4 @max-xl:contents">
              <SheetStatTile
                :label="SHEET_BODY_LABELS.proficiencyBonus"
                :value="formattedProficiencyBonus"
              />

              <SheetStatTile
                :label="SHEET_BODY_LABELS.armorClass"
                :short-label="SHEET_BODY_LABELS.armorClassShort"
                :value="armorClassValue"
                :icon="SHEET_ARMOR_CLASS_ICON"
                interactive
                :press-label="SHEET_BODY_LABELS.armorClassPress"
                @press="handleArmorClassEdit"
              />
            </div>

            <SheetHealthPanel
              :health="character.health"
              :max-hit-points="maxHitPoints"
              :max-hit-points-hint="maxHitPointsHint"
              :hit-dice="character.hitDice"
              :extra-hit-dice="character.extraHitDice"
              class="@max-xl:order-1 @max-xl:col-span-full"
              @edit="handleHealthEdit"
            />

            <SheetExhaustionPanel
              :level="character.health.exhaustion"
              :speed-unit="character.speed.unit"
              class="@max-xl:order-2 @max-xl:col-span-full"
              @select="setExhaustion"
            />

            <SheetSavingThrowsPanel
              :sheet-key="sheetKey"
              :rows="savingThrowRows"
              class="@max-xl:order-5 @max-xl:col-span-full"
              @roll="handleSavingThrowRoll"
              @settings="handleSavingThrowsSettings"
              @toggle="toggleSavingThrowProficiency"
            />

            <SheetProficienciesPanel
              :sheet-key="sheetKey"
              :proficiencies="character.proficiencies"
              class="@max-xl:order-6 @max-xl:col-span-full"
              @edit="handleProficienciesEdit"
            />

            <!-- Сопротивления, иммунитеты и прочее от черт: панель появляется,
              только если черта их выдала — своего понятия для них лист не
              хранит и правке они не подлежат -->
            <SheetDefencesPanel
              v-if="hasFeatDefences"
              :defences="featDefences"
              :unit="character.speed.unit"
              class="@max-xl:order-7 @max-xl:col-span-full"
            />
          </div>

          <div class="flex flex-col gap-4 @max-xl:contents">
            <div class="grid grid-cols-2 gap-4 @max-xl:contents">
              <SheetSpeedTile
                :speed="effectiveSpeed"
                @edit="handleSpeedEdit"
              />

              <SheetStatTile
                :label="SHEET_BODY_LABELS.initiative"
                :value="formattedInitiative"
                interactive
                @press="handleInitiativeRoll"
              />
            </div>

            <SheetClassResourcesPanel
              :sheet-key="sheetKey"
              :resources="character.classResources"
              class="@max-xl:order-3 @max-xl:col-span-full"
              @adjust="adjustClassResource"
              @edit="handleClassResourcesEdit"
            />

            <SheetSkillsPanel
              :sheet-key="sheetKey"
              :groups="skillGroups"
              :highlighted-ability="highlightedAbility"
              class="grow @max-xl:order-4 @max-xl:col-span-full"
              @cycle="cycleSkillProficiency"
              @roll="handleSkillRoll"
              @settings="handleSkillsSettings"
            />
          </div>
        </div>
      </DefineSummary>

      <div
        class="grid grid-cols-1 gap-4 @5xl:grid-cols-12 @5xl:grid-rows-[min-content_1fr]"
      >
        <div
          ref="abilitiesRef"
          class="@5xl:col-span-6 @5xl:col-start-7 @5xl:row-start-1"
        >
          <SheetAbilitiesRow
            :sheet-key="sheetKey"
            :rows="abilityRows"
            @roll="handleAbilityRoll"
            @settings="handleAbilityEdit"
            @adjust="handleAbilityAdjust"
            @highlight="handleAbilityHighlight"
          />
        </div>

        <div
          v-if="isWide"
          ref="leftColumnRef"
          class="@5xl:col-span-6 @5xl:col-start-1 @5xl:row-span-2 @5xl:row-start-1 @5xl:self-start"
        >
          <ReuseSummary />
        </div>

        <SheetInventoryTabs
          :sheet-key="sheetKey"
          :currency="character.currency"
          :custom-currencies="character.customCurrencies"
          :inventory="character.inventory"
          :total-weight="totalWeight"
          :carrying-capacity="carryingCapacity"
          :attunement="attunement"
          :features="character.features"
          :spells="character.spells"
          :innate-spells="availableInnateSpells"
          :class-spells="classGrantedSpells"
          :spellcasting="spellcastingBreakdown"
          :spell-slots="spellSlotRows"
          :has-main-tab="!isWide"
          :style="tabsStyle"
          class="@5xl:col-span-6 @5xl:col-start-7 @5xl:row-start-2 @5xl:min-h-0"
          @add-feature="handleFeatureAdd"
          @add-feat="handleFeatAdd"
          @add-item="handleItemAdd"
          @add-magic-item="handleMagicItemAdd"
          @add-custom-item="handleCustomItemAdd"
          @edit-item="handleItemEdit"
          @copy-item="handleItemCopy"
          @add-spell="handleSpellAdd"
          @add-custom-spell="handleCustomSpellAdd"
          @edit-spell="handleSpellEdit"
          @copy-spell="handleSpellCopy"
          @edit-spellcasting="handleSpellcastingEdit"
          @edit-spell-ability="handleSpellAbilityEdit"
          @edit-prepared-spells="handlePreparedSpellsEdit"
          @edit-currency="handleCurrencyEdit"
          @edit-carrying-capacity="handleCarryingCapacityEdit"
          @edit-attunement="handleAttunementEdit"
          @adjust-item-quantity="adjustInventoryItemQuantity"
          @toggle-item-equip="toggleInventoryItemEquipped"
          @toggle-item-attuned="toggleInventoryItemAttuned"
          @toggle-item-active="toggleInventoryItemActive"
          @spend-item-charge="handleItemChargeSpend"
          @restore-item-charges="restoreInventoryItemCharges"
          @toggle-item-two-handed="toggleInventoryItemTwoHanded"
          @roll-item-attack="handleItemAttackRoll"
          @roll-item-damage="handleItemDamageRoll"
          @edit-feature="handleFeatureEdit"
          @add-effect="handleEffectAdd"
          @edit-effect="handleEffectEdit"
          @add-note="handleNoteAdd"
          @edit-note="handleNoteEdit"
          @remove-note="removeNote"
          @edit-personality="handlePersonalityEdit"
          @edit-personality-description="handlePersonalityDescriptionEdit"
          @edit-background="handleBackgroundEdit"
          @remove-feature="removeFeature"
          @remove-item="removeInventoryItem"
          @remove-spell="removeSpell"
          @copy-innate-spell="handleInnateSpellCopy"
          @remove-innate-spell="removeInnateSpell"
          @roll-spell-damage="handleSpellDamageRoll"
          @cast-spell="handleSpellCast"
          @toggle-spell-prepared="toggleSpellPrepared"
          @toggle-innate-spell-prepared="toggleInnateSpellPrepared"
          @toggle-spell-slot="toggleSpellSlot"
        >
          <template #main>
            <ReuseSummary />
          </template>
        </SheetInventoryTabs>
      </div>

      <ConfirmDialog
        v-model:open="isRemoveOpen"
        :title="SHEET_REMOVE_CONFIRM_TITLE"
        :description="removeDescription"
        :confirm-label="ACTION_LABELS.remove"
        confirm-color="error"
        confirm-icon="tabler:trash"
        :loading="isMutating"
        @confirm="handleRemoveConfirm"
      />
    </template>
  </div>
</template>
