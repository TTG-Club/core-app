import type {
  ScreenAddOutcome,
  ScreenGrid,
  ScreenLinkEnd,
  ScreenPoint,
  ScreenRect,
  ScreenTile,
  ScreenWindow,
  ScreenWindowRequest,
} from '../model';

import {
  appendScreenWindow,
  arrangeScreenWindows,
  createScreenAreaPath,
  createScreenLinkRecord,
  createScreenNotePath,
  DM_SCREEN_AREA_LAYER,
  DM_SCREEN_HIGHLIGHT_DURATION,
  DM_SCREEN_ICONS,
  DM_SCREEN_KEEPALIVE_MAX_BYTES,
  DM_SCREEN_SAVE_DELAY,
  DM_SCREEN_STORAGE_KEY,
  DM_SCREEN_TEXT,
  DM_SCREEN_WINDOW_LIMIT,
  getScreenArrangeIds,
  getScreenErrorMessage,
  getScreenMovableWindows,
  getScreenTopLayer,
  isScreenArea,
  isScreenCard,
  isScreenLink,
  isScreenNotePath,
  removeScreenRecord,
  saveScreen,
  screenWindowListSchema,
} from '../model';
import { useDmScreenView } from './useDmScreenView';

/** Изменяемые поля окна. */
type ScreenWindowPatch = Partial<Omit<ScreenWindow, 'id'>>;

/**
 * Читает окна, сохранённые в браузере; чужой формат или битый JSON —
 * пустая ширма.
 * @param storedText - строка из localStorage
 */
function readStoredWindows(storedText: string): Array<ScreenWindow> {
  try {
    const storedWindows = screenWindowListSchema.safeParse(
      JSON.parse(storedText),
    );

    return storedWindows.success ? storedWindows.data : [];
  } catch {
    return [];
  }
}

/**
 * Помещается ли запрос с окнами в тот, что браузер отправит при закрытии
 * страницы.
 * @param windows - окна ширмы
 */
function fitsKeepalive(windows: ReadonlyArray<ScreenWindow>): boolean {
  return (
    new Blob([JSON.stringify({ windows })]).size
    <= DM_SCREEN_KEEPALIVE_MAX_BYTES
  );
}

/**
 * Ширма Мастера: записи сайта и заметки, разложенные окнами, и области —
 * рамки с подписью, которые собирают окна в группы, — и соединения, линии
 * между окнами и областями. Области и соединения хранятся там же, где окна,
 * особыми видами записи, но наружу отдаются отдельно: окнам они не соседи и
 * в раскладки не встают. Всё это лежит в
 * одном из двух мест: у гостя — в браузере, у пользователя — на сервере.
 * Серверную ширму подключает страница ширмы (`connect`); её изменения
 * уходят на сервер с паузой, а при уходе со страницы — сразу.
 *
 * Побочные действия: пишет окна в localStorage или на сервер, а о сбое
 * сохранения и о пределе окон сообщает уведомлением.
 *
 * Состояние живёт, пока есть хоть один потребитель: окна гостя и так
 * хранит браузер, а серверные перечитываются при следующем открытии.
 */
export const useDmScreen = createSharedComposable(() => {
  const toast = useToast();

  const localWindows = useLocalStorage<Array<ScreenWindow>>(
    DM_SCREEN_STORAGE_KEY,
    [],
    {
      // Окна меняются только заменой списка целиком
      shallow: true,
      serializer: {
        read: readStoredWindows,
        write: (storedWindows) => JSON.stringify(storedWindows),
      },
    },
  );

  /** Ширма с сервера подключена: окна читаются и пишутся в неё. */
  const isAccount = ref(false);

  const accountWindows = shallowRef<Array<ScreenWindow>>([]);

  /** Есть изменения, ещё не ушедшие на сервер. */
  let isDirty = false;

  /**
   * Отправляет окна на сервер, если они менялись.
   * @param options - настройки сохранения
   * @param options.isLeaving - страницу закрывают или прячут: запрос должен
   * пережить её, если помещается в предел браузера
   */
  async function flush(options: { isLeaving?: boolean } = {}): Promise<void> {
    if (!isAccount.value || !isDirty) {
      return;
    }

    const windows = accountWindows.value;

    isDirty = false;

    try {
      await saveScreen(windows, {
        keepalive: options.isLeaving === true && fitsKeepalive(windows),
      });
    } catch (error) {
      // Изменения остались только здесь: следующая правка отправит их снова
      isDirty = true;

      toast.add({
        title: DM_SCREEN_TEXT.saveFailed,
        description: getScreenErrorMessage(error),
        color: 'error',
        icon: DM_SCREEN_ICONS.error,
      });
    }
  }

  const flushLater = useDebounceFn(() => flush(), DM_SCREEN_SAVE_DELAY);

  /** Всё, что лежит на ширме: окна, области и соединения. */
  const stored = computed<Array<ScreenWindow>>({
    get: () => (isAccount.value ? accountWindows.value : localWindows.value),
    set: (nextWindows) => {
      if (!isAccount.value) {
        localWindows.value = nextWindows;

        return;
      }

      accountWindows.value = nextWindows;
      isDirty = true;
      void flushLater();
    },
  });

  /** Окна ширмы: записи сайта, заметки и листы. */
  const windows = computed(() => stored.value.filter(isScreenCard));

  /** Области ширмы. */
  const areas = computed(() => stored.value.filter(isScreenArea));

  /** Соединения ширмы: записи, в чьём пути лежат концы и вид линии. */
  const links = computed(() => stored.value.filter(isScreenLink));

  /**
   * Подключает ширму с сервера: дальше окна читаются и пишутся в неё.
   * @param initial - окна ширмы с сервера
   */
  function connect(initial: ReadonlyArray<ScreenWindow>): void {
    accountWindows.value = [...initial];
    isDirty = false;
    isAccount.value = true;
  }

  /** Отключает ширму с сервера, досохранив изменения. */
  function disconnect(): void {
    void flush();

    isAccount.value = false;
    accountWindows.value = [];
  }

  /** Убирает гостевую ширму из браузера: её перенесли в аккаунт. */
  function clearLocal(): void {
    localWindows.value = [];
  }

  // Видимая часть поля: в ней встают новые окна и раскладки
  const {
    board,
    setBoard,
    toBoardPoint,
    reveal: revealRect,
  } = useDmScreenView();

  /** Окно, на которое указали вместо создания нового: недолго подсвечено. */
  const highlightedId = refAutoReset<string | undefined>(
    undefined,
    DM_SCREEN_HIGHLIGHT_DURATION,
  );

  const visibleWindows = computed(() =>
    windows.value.filter((screenWindow) => !screenWindow.isMinimized),
  );

  /** Развёрнутые окна, которые не закреплены: их можно двигать. */
  const movableVisibleWindows = computed(() =>
    getScreenMovableWindows(visibleWindows.value),
  );

  const minimizedWindows = computed(() =>
    windows.value.filter((screenWindow) => screenWindow.isMinimized),
  );

  /**
   * Меняет поля окна.
   * @param id - окно
   * @param patch - новые значения полей
   */
  function update(id: string, patch: ScreenWindowPatch): void {
    stored.value = stored.value.map((screenWindow) =>
      screenWindow.id === id ? { ...screenWindow, ...patch } : screenWindow,
    );
  }

  /**
   * Записывает место и размер нескольких окон одним изменением ширмы.
   * @param tiles - окна с новым местом и размером
   * @param patch - что ещё поменять у этих окон
   */
  function updateRects(
    tiles: ReadonlyArray<ScreenTile>,
    patch: ScreenWindowPatch = {},
  ): void {
    const rects = new Map(tiles.map((tile) => [tile.id, tile]));

    stored.value = stored.value.map((screenWindow) => {
      const rect = rects.get(screenWindow.id);

      return rect
        ? {
            ...screenWindow,
            ...patch,
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
          }
        : screenWindow;
    });
  }

  /**
   * Место и размер окон, пока их меняют за общую границу: окна показывают
   * их сразу, а в ширму они пишутся один раз, когда границу отпускают.
   */
  const previewRects = shallowRef<ReadonlyMap<string, ScreenRect>>(new Map());

  /**
   * Показывает окна на новых местах, не записывая их; без окон — убирает
   * предпросмотр.
   * @param tiles - окна с новым местом и размером
   */
  function setPreviewRects(tiles: ReadonlyArray<ScreenTile> = []): void {
    previewRects.value = new Map(tiles.map((tile) => [tile.id, tile]));
  }

  /**
   * Поднимает окно над остальными.
   * @param id - окно
   */
  function focus(id: string): void {
    const target = windows.value.find((screenWindow) => screenWindow.id === id);
    const topLayer = getScreenTopLayer(windows.value);

    // Окно уже сверху: лишняя запись ширмы не нужна
    if (!target || target.layer === topLayer) {
      return;
    }

    update(id, { layer: topLayer + 1 });
  }

  /**
   * Подводит обзор к окну, если его совсем не видно на холсте.
   * @param id - окно
   */
  function reveal(id: string): void {
    const target = stored.value.find((screenWindow) => screenWindow.id === id);

    if (target) {
      revealRect(target);
    }
  }

  /** Сообщает, что на ширме больше нет места. */
  function notifyLimit(): void {
    toast.add({
      title: DM_SCREEN_TEXT.limitReached,
      color: 'warning',
      icon: DM_SCREEN_ICONS.error,
    });
  }

  /**
   * Кладёт запись или заметку окном на ширму. То, что на ширме уже есть,
   * не дублируется: окно разворачивается, встаёт сверху и подсвечивается,
   * а обзор подходит к нему, если оно было не видно.
   * @param request - запись, её название и точка клика на холсте
   * @returns чем кончилась просьба
   */
  function add(request: ScreenWindowRequest): ScreenAddOutcome {
    const appended = appendScreenWindow(
      windows.value,
      request,
      board.value,
      crypto.randomUUID(),
    );

    if (
      appended.isAdded
      && appended.windows.length + areas.value.length + links.value.length
        > DM_SCREEN_WINDOW_LIMIT
    ) {
      notifyLimit();

      return 'rejected';
    }

    stored.value = [...areas.value, ...appended.windows, ...links.value];

    if (!appended.isAdded) {
      highlightedId.value = appended.windowId;
      reveal(appended.windowId);
    }

    return appended.isAdded ? 'added' : 'existing';
  }

  /**
   * Кладёт на ширму пустую заметку. Если пустая заметка уже есть, новая не
   * создаётся — иначе пустые заметки копились бы: та разворачивается,
   * встаёт сверху и подсвечивается.
   * @param origin - точка клика на холсте
   */
  function addNote(origin?: ScreenPoint): void {
    const draft = windows.value.find(
      (screenWindow) =>
        isScreenNotePath(screenWindow.path) && !screenWindow.content?.trim(),
    );

    add({
      path: draft?.path ?? createScreenNotePath(crypto.randomUUID()),
      title: draft?.title ?? DM_SCREEN_TEXT.noteTitle,
      origin,
    });
  }

  /**
   * Ставит на поле новую область с обычным названием.
   * @param rect - место и размер области на поле
   * @returns идентификатор области; если на ширме нет места — ничего
   */
  function addArea(rect: ScreenRect): string | undefined {
    if (stored.value.length >= DM_SCREEN_WINDOW_LIMIT) {
      notifyLimit();

      return undefined;
    }

    const id = crypto.randomUUID();

    stored.value = [
      ...stored.value,
      {
        id,
        path: createScreenAreaPath(id),
        title: DM_SCREEN_TEXT.areaTitle,
        ...rect,
        layer: DM_SCREEN_AREA_LAYER,
        isMinimized: false,
        isLocked: false,
      },
    ];

    return id;
  }

  /**
   * Проводит линию между сторонами двух окон или областей.
   * @param from - откуда идёт линия
   * @param to - куда она приходит
   * @returns идентификатор соединения; если на ширме нет места — ничего
   */
  function addLink(from: ScreenLinkEnd, to: ScreenLinkEnd): string | undefined {
    if (stored.value.length >= DM_SCREEN_WINDOW_LIMIT) {
      notifyLimit();

      return undefined;
    }

    const id = crypto.randomUUID();

    stored.value = [...stored.value, createScreenLinkRecord(id, from, to)];

    return id;
  }

  /**
   * Открывает в окне другую запись, например подкласс вместо класса.
   * @param id - окно
   * @param path - адрес записи
   */
  function navigate(id: string, path: string): void {
    update(id, { path });
  }

  /**
   * Убирает с ширмы окно, область или соединение. Окна убранной области
   * остаются, а линии, которые шли к убранному, пропадают вместе с ним.
   * @param id - окно, область или соединение
   */
  function close(id: string): void {
    stored.value = removeScreenRecord(stored.value, id);
  }

  /** Убирает с ширмы все окна, заметки, области и соединения. */
  function clear(): void {
    stored.value = [];
  }

  /**
   * Сворачивает окно в плашку внизу холста.
   * @param id - окно
   */
  function minimize(id: string): void {
    update(id, { isMinimized: true });
  }

  /**
   * Сворачивает или разворачивает все окна разом; области и соединения не
   * сворачиваются.
   * @param isMinimized - свернуть окна или развернуть
   */
  function setAllMinimized(isMinimized: boolean): void {
    stored.value = stored.value.map((screenWindow) =>
      isScreenCard(screenWindow)
        ? { ...screenWindow, isMinimized }
        : screenWindow,
    );
  }

  /** Сворачивает все окна: холст освобождается целиком. */
  function minimizeAll(): void {
    setAllMinimized(true);
  }

  /** Разворачивает все свёрнутые окна на их прежних местах. */
  function restoreAll(): void {
    setAllMinimized(false);
  }

  /**
   * Разворачивает свёрнутое окно поверх остальных.
   * @param id - окно
   */
  function restore(id: string): void {
    update(id, {
      isMinimized: false,
      layer: getScreenTopLayer(windows.value) + 1,
    });
  }

  /**
   * Закрепляет окно на месте или снимает закрепление.
   * @param id - окно
   */
  function toggleLock(id: string): void {
    const target = stored.value.find((screenWindow) => screenWindow.id === id);

    if (target) {
      update(id, { isLocked: !target.isLocked });
    }
  }

  /**
   * Раскладывает окна ровной сеткой на видимой части поля, свёрнутые
   * тоже разворачиваются. Закреплённые окна остаются где стоят.
   * Порядок — как окна стоят сейчас (сверху вниз, слева направо), свёрнутые
   * встают в конец: раскладка окна не перемешивает.
   * @param grid - сколько колонок и рядов в сетке; без неё ширма подбирает
   * сетку сама
   */
  function arrange(grid?: ScreenGrid): void {
    updateRects(
      arrangeScreenWindows(
        getScreenArrangeIds(windows.value),
        board.value,
        grid,
      ),
      { isMinimized: false },
    );
  }

  return {
    // Наружу только чтение: окна меняют действия ширмы
    windows: computed<ReadonlyArray<ScreenWindow>>(() => windows.value),
    areas: computed<ReadonlyArray<ScreenWindow>>(() => areas.value),
    links: computed<ReadonlyArray<ScreenWindow>>(() => links.value),
    /** Всё содержимое ширмы, как оно хранится: окна, области, соединения. */
    storedWindows: computed<ReadonlyArray<ScreenWindow>>(() => stored.value),
    visibleWindows,
    movableVisibleWindows,
    minimizedWindows,
    isAccount: readonly(isAccount),
    connect,
    disconnect,
    flush,
    clearLocal,
    board,
    setBoard,
    toBoardPoint,
    highlightedId: readonly(highlightedId),
    previewRects: shallowReadonly(previewRects),
    setPreviewRects,
    add,
    addNote,
    addArea,
    addLink,
    update,
    updateRects,
    focus,
    reveal,
    navigate,
    close,
    clear,
    toggleLock,
    minimize,
    minimizeAll,
    restore,
    restoreAll,
    arrange,
  };
});
