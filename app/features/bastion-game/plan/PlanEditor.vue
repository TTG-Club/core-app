<script setup lang="ts">
  import type {
    CellSide,
    DoorKind,
    FurnitureKind,
    PlanCell,
    PlanPaletteFacility,
    PlanPoint,
    PlanPreview,
    PlanSelection,
    PlanTool,
    PlayerBastion,
    RoomKind,
    StairKind,
    StairTarget,
    TowerShape,
  } from '../model';

  import { fillTemplate } from '~bastions/model';
  import { UiResult } from '~ui/result';

  import { usePlanEditor, usePlanInteraction } from '../composables';
  import {
    addLevel,
    canMergeRooms,
    canPlaceFacilityRoom,
    canRemoveLevel,
    createPaletteFacilities,
    FACILITY_SKELETON_COUNT,
    FULL_TURN_DEGREES,
    getCellAt,
    getFacilityRoomCells,
    getFacilityRoomSize,
    getPlanLevels,
    getSelectedRooms,
    getStairTargetLevel,
    getTowerStairFrame,
    isBastionWalled,
    mergeRooms,
    placeFacilityRoom,
    PLAN_COARSE_POINTER_QUERY,
    PLAN_CORRIDOR_WIDTHS,
    PLAN_DEFAULT_SIDE_TAB,
    PLAN_EDIT_TOOLS,
    PLAN_FURNITURE_ROTATION_STEP,
    PLAN_GROUND_LEVEL,
    PLAN_HOTKEYS,
    PLAN_LABELS,
    PLAN_LIMITS,
    PLAN_NUMBER_LOCALE,
    PLAN_SIDE_TABS,
    PLAN_SPIRAL_MIN_SIDE,
    PLAN_SPIRAL_SIZE_STEP,
    PLAN_TOOL_GROUPS,
    PLAN_TOOL_HINTS,
    PLAN_TOUCH_TOOL_HINTS,
    pruneSelection,
    removeLevel,
    removeObjects,
    updateRoom,
  } from '../model';
  import {
    PlanCanvas,
    PlanFacilityList,
    PlanLevelBar,
    PlanParticipants,
    PlanRoomList,
    PlanRoomPanel,
    PlanSaveBar,
    PlanToolbar,
    PlanToolCard,
    PlanToolOptions,
  } from './ui';

  /**
   * Редактор плана бастиона — упрощённый редактор карт: комнаты на сетке,
   * стены по их границам, двери, окна, лестницы, колонны и башни: круглые,
   * квадратные, пятиугольные и восьмиугольные.
   * Смотреть план могут все участники игры, рисовать — мастер и игроки с
   * доступом; для остальных и по ссылке «поделиться» редактор открывается
   * только на просмотр.
   */
  const { bastion, shareToken = undefined } = defineProps<{
    bastion: PlayerBastion;
    /** Секрет ссылки, если план открыт по ней. */
    shareToken?: string;
  }>();

  const editor = usePlanEditor(
    () => bastion.id,
    () => shareToken,
  );

  const canvas = useTemplateRef('canvas');

  const tool = ref<PlanTool>('select');
  const level = ref(0);
  const selection = shallowRef<PlanSelection>([]);

  /** Единственная выбранная комната: её показывает карточка комнаты. */
  const selectedRoomId = computed<string | undefined>({
    get: () => {
      const [first] = selection.value;

      return selection.value.length === 1 && first?.kind === 'room'
        ? first.id
        : undefined;
    },
    set: (id) => {
      selection.value = id ? [{ kind: 'room', id }] : [];
    },
  });

  const doorKind = ref<DoorKind>('DOOR');
  const stairKind = ref<StairKind>('STRAIGHT');
  const stairTarget = ref<StairTarget>();
  const stairDirection = ref<CellSide>('N');
  const spiralSide = ref<number>();
  const towerShape = ref<TowerShape>('ROUND');
  const corridorWidth = ref<number>(PLAN_CORRIDOR_WIDTHS[0]);
  const furnitureKind = ref<FurnitureKind>('TABLE');
  const furnitureRotation = ref(0);

  // Ставить можно только достроенные блоки. Старый core-api стены не
  // присылает — тогда стена не ограничена.
  const wallLimit = computed(() => bastion.defenseWalls?.built);

  const interaction = usePlanInteraction({
    editor,
    tool,
    level,
    selection,
    selectedRoomId,
    doorKind,
    stairKind,
    stairTarget,
    stairDirection,
    spiralSide,
    towerShape,
    corridorWidth,
    furnitureKind,
    furnitureRotation,
    wallLimit,
  });

  /**
   * Поворачивает предмет, который сейчас поставит инструмент мебели.
   *
   * @param direction 1 — по часовой, -1 — против.
   */
  function rotateFurniture(direction: 1 | -1 = 1): void {
    furnitureRotation.value =
      (furnitureRotation.value
        + direction * PLAN_FURNITURE_ROTATION_STEP
        + FULL_TURN_DEGREES)
      % FULL_TURN_DEGREES;
  }

  /**
   * Меняет размер винтовой лестницы на шаг в две клетки — так она остаётся
   * по центру башни. Над башней размер отсчитывается от того, что в неё
   * встанет, и не выходит за то, что она вмещает.
   *
   * @param direction -1 — больше, 1 — меньше.
   */
  function resizeSpiral(direction: 1 | -1): void {
    const point = interaction.hoverPoint.value;

    const frame = point
      ? getTowerStairFrame(
          editor.document.value,
          level.value,
          point,
          spiralSide.value,
        )
      : undefined;

    const largest = point
      ? getTowerStairFrame(editor.document.value, level.value, point)
      : undefined;

    const current =
      frame?.width ?? spiralSide.value ?? PLAN_LIMITS.maxStairSide;

    const limit = largest?.width ?? PLAN_LIMITS.maxStairSide;

    spiralSide.value = Math.min(
      limit,
      Math.max(
        PLAN_SPIRAL_MIN_SIDE,
        current - direction * PLAN_SPIRAL_SIZE_STEP,
      ),
    );
  }

  /**
   * Ctrl+колесо: у мебели поворот, у лестницы размер винтовой.
   *
   * @param direction Куда повернули колесо.
   */
  function handleWheelStep(direction: 1 | -1): void {
    if (tool.value === 'stairs') {
      resizeSpiral(direction);
    } else {
      rotateFurniture(direction);
    }
  }

  const facilities = computed(() =>
    createPaletteFacilities(bastion.members, editor.document.value),
  );

  const facilityColors = computed(
    () =>
      new Map(
        facilities.value.map((facility) => [facility.id, facility.color]),
      ),
  );

  const facilityAreas = computed(
    () =>
      new Map(
        facilities.value.map((facility) => [
          facility.id,
          { used: facility.used, squares: facility.squares },
        ]),
      ),
  );

  const levels = computed(() => getPlanLevels(editor.document.value));

  /**
   * Сооружение, которое ставят на план: его тянут из боковой панели или
   * выбрали в ней касанием и ждут касания плана.
   */
  const draggedFacility = shallowRef<PlanPaletteFacility>();

  /** Клетка под указателем, пока сооружение тянут над планом. */
  const facilityDropCell = shallowRef<PlanCell>();

  // Пока тянут сооружение, вместо подсказки инструмента видна будущая
  // комната: зелёная, если место свободно, красная, если занято.
  const preview = computed<PlanPreview | undefined>(() => {
    const facility = draggedFacility.value;
    const center = facilityDropCell.value;

    if (!facility || !center) {
      return interaction.preview.value;
    }

    const cells = getFacilityRoomCells(
      center,
      getFacilityRoomSize(facility.squares),
    );

    return {
      kind: 'move',
      cells,
      isValid: canPlaceFacilityRoom(editor.document.value, level.value, cells),
    };
  });

  /**
   * Сооружение взяли в боковой панели.
   *
   * @param facility Сооружение.
   */
  function handleFacilityDragStart(facility: PlanPaletteFacility): void {
    draggedFacility.value = facility;
  }

  /**
   * Касание сооружения в боковой панели: следующее касание плана поставит
   * его комнату. Так сооружение ставится и там, где нет перетаскивания, —
   * на телефоне и планшете. Повторное касание отменяет.
   *
   * @param facility Сооружение.
   */
  function handleFacilityPick(facility: PlanPaletteFacility): void {
    if (draggedFacility.value?.id === facility.id) {
      handleFacilityDragEnd();
    } else {
      draggedFacility.value = facility;
    }
  }

  /**
   * Нажатие на плане: ставит выбранное сооружение, иначе передаёт точку
   * инструменту.
   *
   * @param point Точка на плане.
   * @param isAdditive Добавить к выбору.
   */
  function handlePointDown(point: PlanPoint, isAdditive: boolean): void {
    const facility = draggedFacility.value;

    if (facility) {
      const before = editor.document.value;

      handleFacilityDrop(point);

      // Место занято — сооружение остаётся выбранным для другого касания.
      if (editor.document.value === before) {
        draggedFacility.value = facility;
      }

      return;
    }

    interaction.handleDown(point, isAdditive);
  }

  /** Перетаскивание сооружения закончилось — брошено или отменено. */
  function handleFacilityDragEnd(): void {
    draggedFacility.value = undefined;
    facilityDropCell.value = undefined;
  }

  /**
   * Сооружение тянут над планом.
   *
   * @param point Точка под указателем; undefined — увели с холста.
   */
  function handleFacilityDrag(point: PlanPoint | undefined): void {
    facilityDropCell.value = point ? getCellAt(point) : undefined;
  }

  /**
   * Сооружение отпустили над планом: на свободном месте встаёт готовая
   * обставленная комната и сразу выбирается.
   *
   * @param point Точка под указателем.
   */
  function handleFacilityDrop(point: PlanPoint): void {
    const facility = draggedFacility.value;

    handleFacilityDragEnd();

    if (!facility || !editor.canEdit.value) {
      return;
    }

    const document = editor.document.value;

    const next = placeFacilityRoom(
      document,
      level.value,
      getCellAt(point),
      facility,
      editor.isPremium.value,
    );

    if (next === document) {
      return;
    }

    editor.commit(next);

    selectedRoomId.value = next.rooms.find(
      (room) => room.facilityId === facility.id,
    )?.id;
  }

  const levelRooms = computed(() =>
    editor.document.value.rooms.filter((room) => room.level === level.value),
  );

  const selectedRoom = computed(() =>
    editor.document.value.rooms.find(
      (room) => room.id === selectedRoomId.value,
    ),
  );

  const stairLevel = computed(() =>
    getStairTargetLevel(editor.document.value, level.value, stairTarget.value),
  );

  const hasLevelAbove = computed(() => levels.value.includes(level.value + 1));
  const hasLevelBelow = computed(() => levels.value.includes(level.value - 1));

  const canRemoveCurrentLevel = computed(() =>
    canRemoveLevel(editor.document.value, level.value),
  );

  /** Указатели соавторов на текущем этаже. */
  const cursors = computed(() =>
    editor.participants.value.flatMap((participant) =>
      participant.pointer?.level === level.value
        ? [
            {
              point: { x: participant.pointer.x, y: participant.pointer.y },
              name: participant.name,
              color: participant.color,
            },
          ]
        : [],
    ),
  );

  /** Палец вместо мыши: подсказки без Shift, правой кнопки и колеса. */
  const isCoarsePointer = useMediaQuery(PLAN_COARSE_POINTER_QUERY);

  const toolHint = computed(() => {
    if (tool.value === 'wall' && level.value !== PLAN_GROUND_LEVEL) {
      return PLAN_LABELS.wallsGroundOnly;
    }

    if (tool.value === 'wall' && wallLimit.value !== undefined) {
      if (wallLimit.value === 0) {
        return PLAN_LABELS.wallsNoBlocks;
      }

      if (editor.document.value.defenseWalls.length >= wallLimit.value) {
        return PLAN_LABELS.wallsLimitReached;
      }
    }

    if (tool.value === 'tower' && towerShape.value === 'SQUARE') {
      return PLAN_LABELS.squareTowerHint;
    }

    if (draggedFacility.value) {
      return fillTemplate(PLAN_LABELS.facilityPlaceHint, {
        name: draggedFacility.value.name,
      });
    }

    return (
      (isCoarsePointer.value ? PLAN_TOUCH_TOOL_HINTS[tool.value] : undefined)
      ?? PLAN_TOOL_HINTS[tool.value]
    );
  });

  const wallsText = computed(() => {
    const cells = editor.document.value.defenseWalls.length;

    return cells
      ? fillTemplate(PLAN_LABELS.wallsSummary, {
          cells,
          cost: (cells * PLAN_LIMITS.wallCostPerCell).toLocaleString(
            PLAN_NUMBER_LOCALE,
          ),
          days: cells * PLAN_LIMITS.wallDaysPerCell,
        })
      : '';
  });

  /** Сколько сооружений ещё не стоит на плане. */
  const unplacedCount = computed(
    () => facilities.value.filter((facility) => facility.used === 0).length,
  );

  /**
   * Комнаты этажа и сооружения на отдельных вкладках: вместе список не
   * помещался в панель. На вкладке сооружений — сколько ещё не на плане.
   */
  const sideTabs = computed(() =>
    PLAN_SIDE_TABS.map((tab) =>
      tab.value === 'facilities' && unplacedCount.value
        ? { ...tab, badge: unplacedCount.value }
        : { ...tab },
    ),
  );

  /**
   * Карточка инструмента уступает место выбранной комнате, когда у самого
   * инструмента настроек нет: «Выбрать» только подсказывает.
   */
  const isToolCardShown = computed(
    () =>
      editor.canEdit.value && !(selectedRoom.value && tool.value === 'select'),
  );

  const wallsBlocksText = computed(() =>
    wallLimit.value === undefined
      ? ''
      : fillTemplate(PLAN_LABELS.wallsBlocks, {
          placed: editor.document.value.defenseWalls.length,
          limit: wallLimit.value,
        }),
  );

  /** План ещё загружается или ждёт общий документ соавторов. */
  const isPlanLoading = computed(
    () => editor.status.value === 'pending' || editor.status.value === 'idle',
  );

  /** Стена в панели — когда блоки куплены, стоят на плане или её рисуют. */
  const isWallsShown = computed(
    () =>
      !isPlanLoading.value
      && (tool.value === 'wall'
        || !!wallLimit.value
        || editor.document.value.defenseWalls.length > 0),
  );

  const isWallsOverLimit = computed(
    () =>
      wallLimit.value !== undefined
      && editor.document.value.defenseWalls.length > wallLimit.value,
  );

  const isWalled = computed(() => isBastionWalled(editor.document.value));

  const wallsEnclosedClass = computed(() =>
    isWalled.value ? 'text-success' : 'text-muted',
  );

  const wallsEnclosedText = computed(() =>
    isWalled.value ? PLAN_LABELS.wallsEnclosed : PLAN_LABELS.wallsOpen,
  );

  // Лестница соединяет этажи: пока этаж один, ставить её некуда.
  const disabledTools = computed<Partial<Record<PlanTool, string>>>(() =>
    levels.value.length > 1 ? {} : { stairs: PLAN_LABELS.stairsNeedLevel },
  );

  watch(disabledTools, (disabled) => {
    if (disabled[tool.value]) {
      tool.value = 'select';
    }
  });

  const toolByKey = new Map(
    PLAN_TOOL_GROUPS.flat().map((option) => [option.key, option.tool]),
  );

  // Без права правки остаётся только панорама; инструмент рисования в режиме
  // просмотра ничего бы не делал. Право приходит с загрузкой плана — тогда
  // редактор открывается с выбором комнат.
  watch(
    editor.canEdit,
    (canEdit) => {
      tool.value = canEdit ? 'select' : 'pan';
    },
    { immediate: true },
  );

  // Удалённые или отменённые объекты больше не выбраны; на другом этаже
  // выбор тоже снимается — он относится к текущему этажу. Цикла нет:
  // выбор не источник этого наблюдателя, а pruneSelection возвращает тот же
  // массив, если ничего не ушло.
  watch([editor.document, level], ([document, currentLevel]) => {
    selection.value = pruneSelection(document, selection.value, currentLevel);
  });

  // Этаж мог пропасть после отмены — тогда показывается первый.
  watch(levels, (current) => {
    if (!current.includes(level.value)) {
      level.value = PLAN_GROUND_LEVEL;
    }
  });

  /**
   * Нажатие в поле ввода не должно переключать инструменты.
   *
   * @param target Элемент, где нажата клавиша.
   * @returns true, если это поле ввода.
   */
  function isTyping(target: EventTarget | null): boolean {
    return (
      target instanceof HTMLInputElement
      || target instanceof HTMLTextAreaElement
      || (target instanceof HTMLElement && target.isContentEditable)
    );
  }

  /**
   * Горячие клавиши: отмена и повтор, удаление комнаты, сброс жеста и буквы
   * инструментов.
   *
   * @param event Нажатие клавиши.
   */
  function handleKeydown(event: KeyboardEvent): void {
    if (isTyping(event.target)) {
      return;
    }

    const key = event.key.toLowerCase();

    if ((event.ctrlKey || event.metaKey) && key === PLAN_HOTKEYS.undo) {
      event.preventDefault();

      if (event.shiftKey) {
        editor.redo();
      } else {
        editor.undo();
      }

      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    if (event.key === 'Escape') {
      handleFacilityDragEnd();
      interaction.cancel();
      selection.value = [];

      return;
    }

    if (
      (event.key === 'Delete' || event.key === 'Backspace')
      && editor.canEdit.value
    ) {
      deleteSelection();

      return;
    }

    // У мебели R поворачивает предмет перед установкой, а не берёт комнату.
    if (
      key === PLAN_HOTKEYS.rotate
      && tool.value === 'furniture'
      && editor.canEdit.value
    ) {
      rotateFurniture();

      return;
    }

    const next = toolByKey.get(key);

    if (
      next
      && !disabledTools.value[next]
      && (editor.canEdit.value || !PLAN_EDIT_TOOLS.has(next))
    ) {
      tool.value = next;
    }
  }

  useEventListener('keydown', handleKeydown);

  /**
   * Переименовывает выбранную комнату.
   *
   * @param name Новое название.
   */
  function renameRoom(name: string): void {
    if (selectedRoomId.value) {
      editor.commit(
        updateRoom(editor.document.value, selectedRoomId.value, { name }),
      );
    }
  }

  /**
   * Меняет вид выбранной комнаты.
   *
   * @param kind Вид.
   */
  function changeRoomKind(kind: RoomKind): void {
    if (selectedRoomId.value) {
      editor.commit(
        updateRoom(editor.document.value, selectedRoomId.value, { kind }),
      );
    }
  }

  /**
   * Назначает выбранной комнате сооружение или снимает его.
   *
   * @param facilityId Сооружение или undefined.
   */
  function changeRoomFacility(facilityId: string | undefined): void {
    if (selectedRoomId.value) {
      editor.commit(
        updateRoom(editor.document.value, selectedRoomId.value, { facilityId }),
      );
    }
  }

  const selectedRooms = computed(() =>
    getSelectedRooms(editor.document.value, selection.value),
  );

  const canMergeSelected = computed(() => canMergeRooms(selectedRooms.value));

  /** Удаляет все выбранные объекты одним шагом истории. */
  function deleteSelection(): void {
    if (selection.value.length) {
      editor.commit(removeObjects(editor.document.value, selection.value));
      selection.value = [];
    }
  }

  /** Объединяет выбранные комнаты в первую выбранную и выбирает её. */
  function mergeSelectedRooms(): void {
    const [target] = selectedRooms.value;

    if (target && canMergeSelected.value) {
      editor.commit(
        mergeRooms(
          editor.document.value,
          selectedRooms.value.map((room) => room.id),
        ),
      );

      selection.value = [{ kind: 'room', id: target.id }];
    }
  }

  const isContextMenuOpen = ref(false);
  const contextMenuPosition = shallowRef({ x: 0, y: 0 });

  /** Невидимая точка, у которой открывается контекстное меню. */
  const contextMenuContent = computed(() => {
    const { x: left, y: top } = contextMenuPosition.value;

    return {
      align: 'start' as const,
      side: 'bottom' as const,
      reference: { getBoundingClientRect: () => new DOMRect(left, top, 0, 0) },
    };
  });

  const contextMenuItems = computed(() => [
    {
      label: PLAN_LABELS.mergeRooms,
      description: canMergeSelected.value
        ? undefined
        : PLAN_LABELS.mergeRoomsHint,
      icon: 'tabler:layers-union',
      disabled: !canMergeSelected.value,
      onSelect: mergeSelectedRooms,
    },
    {
      label: PLAN_LABELS.removeSelected,
      icon: 'tabler:trash',
      color: 'error' as const,
      kbds: ['delete'],
      onSelect: deleteSelection,
    },
  ]);

  /**
   * Правая кнопка без панорамы или долгое нажатие пальцем: меню над
   * выбранным — объединить комнаты, удалить.
   *
   * @param position Точка окна, где отпустили кнопку.
   */
  function handleContextMenu(position: { x: number; y: number }): void {
    if (editor.canEdit.value && selection.value.length) {
      contextMenuPosition.value = position;
      isContextMenuOpen.value = true;
    }
  }

  /**
   * Добавляет этаж выше или подвал и переходит на него.
   *
   * @param direction Вверх или вниз.
   */
  function handleAddLevel(direction: 'up' | 'down'): void {
    const result = addLevel(editor.document.value, direction);

    if (result.level !== undefined) {
      editor.commit(result.document);
      level.value = result.level;
    }
  }

  /** Убирает пустой текущий этаж и переходит на первый. */
  function handleRemoveLevel(): void {
    editor.commit(removeLevel(editor.document.value, level.value));
    level.value = PLAN_GROUND_LEVEL;
  }

  /**
   * Движение указателя: жест редактора и указатель для соавторов.
   *
   * @param point Точка на плане.
   */
  function handlePointMove(point: PlanPoint): void {
    if (draggedFacility.value) {
      facilityDropCell.value = getCellAt(point);
    }

    interaction.handleMove(point);
    editor.setPointer({ ...point, level: level.value });
  }

  /** Указатель ушёл с холста. */
  function handlePointLeave(): void {
    interaction.handleLeave();
    editor.setPointer(undefined);
  }

  /**
   * Зум кнопками.
   *
   * @param direction Крупнее или мельче.
   */
  function zoom(direction: 'in' | 'out'): void {
    canvas.value?.zoomStep(direction);
  }

  /** Ставит середину плана в центр холста. */
  function centerPlan(): void {
    canvas.value?.centerPlan();
  }
</script>

<template>
  <div
    class="flex flex-col overflow-hidden rounded-lg border border-default bg-muted lg:h-[calc(100dvh-6.5rem)] lg:min-h-[32rem]"
  >
    <header
      class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-default p-2"
    >
      <PlanToolbar
        v-model:tool="tool"
        v-model:furniture-kind="furnitureKind"
        v-model:tower-shape="towerShape"
        :can-edit="editor.canEdit.value"
        :disabled-tools="disabledTools"
        :premium="editor.isPremium.value"
        :can-undo="editor.canUndo.value"
        :can-redo="editor.canRedo.value"
        @undo="editor.undo"
        @redo="editor.redo"
      />

      <div
        class="flex min-w-0 flex-wrap items-center gap-3 max-sm:w-full max-sm:justify-between"
      >
        <PlanParticipants :participants="editor.participants.value" />

        <PlanSaveBar
          class="max-sm:w-full max-sm:justify-between"
          :can-edit="editor.canEdit.value"
          :is-connected="editor.isConnected.value"
          :is-saving="editor.isSaving.value"
          :is-dirty="editor.isDirty.value"
          @save="editor.save"
        />
      </div>
    </header>

    <div class="grid min-h-0 grow lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div class="relative h-[60dvh] min-h-96 lg:h-full lg:min-h-0">
        <UiResult
          v-if="editor.status.value === 'error'"
          status="error"
          :title="PLAN_LABELS.loadError"
          :sub-title="editor.loadErrorMessage.value"
        />

        <USkeleton
          v-else-if="editor.status.value !== 'success'"
          class="h-full w-full rounded-none"
        />

        <ClientOnly v-else>
          <PlanCanvas
            ref="canvas"
            :document="editor.document.value"
            :level
            :tool
            :selection
            :facility-colors="facilityColors"
            :facility-areas="facilityAreas"
            :preview
            :hover-point="interaction.hoverPoint.value"
            :cursors
            :furniture-kind="furnitureKind"
            :furniture-rotation="furnitureRotation"
            :spiral-side="spiralSide"
            @point-down="handlePointDown"
            @point-move="handlePointMove"
            @point-up="interaction.handleUp"
            @point-cancel="interaction.cancel"
            @point-leave="handlePointLeave"
            @wheel-step="handleWheelStep"
            @context-menu="handleContextMenu"
            @facility-drag="handleFacilityDrag"
            @facility-drop="handleFacilityDrop"
          />

          <UDropdownMenu
            v-model:open="isContextMenuOpen"
            :items="contextMenuItems"
            :content="contextMenuContent"
          />

          <!-- Что показано на холсте — слева, как показано — справа -->
          <PlanLevelBar
            v-model:level="level"
            class="absolute top-3 left-3"
            :levels
            :can-edit="editor.canEdit.value"
            :can-remove="canRemoveCurrentLevel"
            @add="handleAddLevel"
            @remove="handleRemoveLevel"
          />

          <UFieldGroup class="absolute top-3 right-3">
            <UButton
              icon="tabler:minus"
              :aria-label="PLAN_LABELS.zoomOut"
              color="neutral"
              variant="outline"
              @click.left.exact.prevent="zoom('out')"
            />

            <UButton
              icon="tabler:focus-centered"
              :title="PLAN_LABELS.centerPlan"
              :aria-label="PLAN_LABELS.centerPlan"
              color="neutral"
              variant="outline"
              @click.left.exact.prevent="centerPlan"
            />

            <UButton
              icon="tabler:plus"
              :aria-label="PLAN_LABELS.zoomIn"
              color="neutral"
              variant="outline"
              @click.left.exact.prevent="zoom('in')"
            />
          </UFieldGroup>

          <p
            class="pointer-events-none absolute right-3 bottom-3 left-3 rounded-md bg-default/80 px-2 py-1 text-xs text-muted lg:hidden"
          >
            {{ toolHint }}
          </p>
        </ClientOnly>
      </div>

      <aside
        class="flex flex-col divide-y divide-default border-default *:p-4 max-lg:border-t lg:min-h-0 lg:overflow-y-auto lg:border-l"
      >
        <PlanToolCard
          v-if="isToolCardShown"
          :tool
          :hint="toolHint"
        >
          <PlanToolOptions
            v-model:door-kind="doorKind"
            v-model:stair-kind="stairKind"
            v-model:stair-target="stairTarget"
            v-model:stair-direction="stairDirection"
            v-model:spiral-side="spiralSide"
            v-model:corridor-width="corridorWidth"
            v-model:furniture-rotation="furnitureRotation"
            :tool
            :stair-level="stairLevel"
            :has-level-above="hasLevelAbove"
            :has-level-below="hasLevelBelow"
            @rotate-furniture="rotateFurniture()"
          />
        </PlanToolCard>

        <PlanRoomPanel
          v-if="selectedRoom"
          :room="selectedRoom"
          :facilities
          :can-edit="editor.canEdit.value"
          @rename="renameRoom"
          @change-kind="changeRoomKind"
          @change-facility="changeRoomFacility"
          @remove="deleteSelection"
        />

        <!-- Пока план не готов, пустой список выглядел бы как пустой этаж -->
        <div
          v-if="isPlanLoading"
          class="flex flex-col gap-2"
        >
          <USkeleton
            v-for="index in FACILITY_SKELETON_COUNT"
            :key="index"
            class="h-9"
          />
        </div>

        <UTabs
          v-else
          :items="sideTabs"
          :default-value="PLAN_DEFAULT_SIDE_TAB"
          variant="link"
          :ui="{ list: 'w-full', trigger: 'grow' }"
        >
          <template #rooms>
            <PlanRoomList
              v-model:selected="selectedRoomId"
              :rooms="levelRooms"
              :facility-colors="facilityColors"
            />
          </template>

          <template #facilities>
            <PlanFacilityList
              :facilities
              :can-edit="editor.canEdit.value"
              :picked-id="draggedFacility?.id"
              @pick="handleFacilityPick"
              @drag-start="handleFacilityDragStart"
              @drag-end="handleFacilityDragEnd"
            />
          </template>
        </UTabs>

        <section
          v-if="isWallsShown"
          class="flex flex-col gap-1 text-sm"
        >
          <h3 class="font-semibold text-highlighted">
            {{ PLAN_LABELS.walls }}
          </h3>

          <p
            v-if="wallsBlocksText"
            class="text-muted tabular-nums"
          >
            {{ wallsBlocksText }}
          </p>

          <p
            v-if="wallsText"
            class="text-muted tabular-nums"
          >
            {{ wallsText }}
          </p>

          <p
            v-if="isWallsOverLimit"
            class="text-error"
          >
            {{ PLAN_LABELS.wallsOverLimit }}
          </p>

          <p
            v-if="wallsText"
            :class="wallsEnclosedClass"
          >
            {{ wallsEnclosedText }}
          </p>
        </section>
      </aside>
    </div>
  </div>
</template>
