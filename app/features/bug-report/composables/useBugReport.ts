import type {
  BugReportCreateRequest,
  BugReportScreenshot,
  BugReportType,
  TextSelection,
} from '../model';

import { v4 as createUuid } from 'uuid';

import {
  BUG_REPORT_API_URL,
  BUG_REPORT_MODAL_TEXTS,
  BUG_REPORT_SCREENSHOTS_FORM_FIELD,
  BUG_REPORT_SUBMIT_ERROR_DESC,
  BUG_REPORT_SUBMIT_ERROR_TITLE,
  BUG_REPORT_TYPE_ICONS,
  MAX_BUG_REPORT_SCREENSHOTS,
  SCREENSHOT_EXPORT_MIME,
  SCREENSHOT_FILE_NAME_PNG,
  SCREENSHOT_FILE_NAME_WEBP,
  SOURCE_PLATFORM,
  // Сам файл констант, а не barrel модели: barrel тянет разбор разметки, а
  // этим композаблом пользуется кнопка в сайдбаре каждой страницы
} from '../model/constants';

/**
 * Форматирует выделенный текст с контекстом в строку вида `...before[selected]after...`.
 *
 * @param selection Контекст выделенного текста.
 */
function formatSelectionText(selection: TextSelection): string {
  const prefix = selection.before ? `...${selection.before}` : '';
  const suffix = selection.after ? `${selection.after}...` : '';

  return `${prefix}[${selection.selected}]${suffix}`;
}

/**
 * Возвращает имя файла скриншота, совпадающее с его реальным типом.
 *
 * Canvas экспортируется в webp, но браузеры без его кодировщика молча отдают
 * png — расширение берётся из самого blob-а, а не задаётся заранее.
 *
 * @param blob Экспортированное изображение скриншота.
 */
function getScreenshotFileName(blob: Blob): string {
  return blob.type === SCREENSHOT_EXPORT_MIME
    ? SCREENSHOT_FILE_NAME_WEBP
    : SCREENSHOT_FILE_NAME_PNG;
}

/**
 * Композабл для управления состоянием баг-репорта.
 *
 * Оркестрирует поток: открытие модалки → вставка скриншотов → отправка.
 * Использует `useState` для глобального реактивного состояния.
 */
export function useBugReport() {
  const route = useRoute();
  const router = useRouter();
  const $toast = useToast();

  const isModalOpen = useState('bug-report:modal-open', () => false);

  const screenshots = useState<Array<BugReportScreenshot>>(
    'bug-report:screenshots',
    () => [],
  );

  const capturedPageUrl = useState('bug-report:page-url', () => '');

  const textSelection = useState<TextSelection | null>(
    'bug-report:text-selection',
    () => null,
  );

  // Путь сущности, открытой в overlay-drawer-е (стандартный режим).
  const { openEntityPath } = useOpenEntityPath();

  /**
   * Открывает модальное окно баг-репорта.
   *
   * Сохраняет текущий URL страницы для контекста:
   * - Широкий режим: если открыт детальный вид через query "detail",
   *   URL преобразуется в прямой путь вида /path/detailId.
   * - Стандартный режим: если открыт overlay-drawer, берётся его путь
   *   из {@link useOpenEntityPath} (маршрут в этом режиме не меняется).
   * - Иначе — текущий путь страницы.
   */
  function openReport(): void {
    const detailId = route.query.detail;

    if (typeof detailId === 'string' && detailId) {
      const basePath = route.path.endsWith('/')
        ? route.path.slice(0, -1)
        : route.path;

      const nextQuery = { ...route.query };

      delete nextQuery.detail;

      const resolved = router.resolve({
        path: `${basePath}/${detailId}`,
        query: nextQuery,
      });

      capturedPageUrl.value = resolved.fullPath;
    } else if (openEntityPath.value) {
      // openEntityPath — уже относительный путь вида /feats/unarmed-fighting.
      capturedPageUrl.value = openEntityPath.value;
    } else {
      capturedPageUrl.value = route.fullPath;
    }

    isModalOpen.value = true;
  }

  /**
   * Открывает модальное окно с контекстом выделенного текста.
   *
   * Сохраняет выделенный фрагмент и окружающий текст для отображения в модалке.
   */
  function openReportWithSelection(selection: TextSelection): void {
    textSelection.value = selection;
    openReport();
  }

  /**
   * Закрывает модальное окно и сбрасывает состояние.
   */
  function cancel(): void {
    isModalOpen.value = false;
    screenshots.value = [];
    capturedPageUrl.value = '';
    textSelection.value = null;
  }

  /**
   * Отправляет баг-репорт или пожелание на сервер.
   *
   * Формирует FormData с JSON-объектом запроса и файлами скриншотов по порядку,
   * передает JWT-токен авторизации из кук при его наличии.
   * Возвращает true при успешной отправке и false при ошибке.
   *
   * @param description Описание в исходнике разметки.
   * @param screenshotBlobs Скриншоты с пометками в порядке миниатюр.
   * @param type Тип записи: баг или пожелание.
   */
  async function submit(
    description: string,
    screenshotBlobs: ReadonlyArray<Blob>,
    type: BugReportType,
  ): Promise<boolean> {
    const userTokenCookie = useCookie<string | null>('ttg-user-token');
    const guestId = useLocalStorage('bug-report:guest-id', () => createUuid());

    const formattedSelectedText = textSelection.value
      ? formatSelectionText(textSelection.value)
      : undefined;

    const requestData: BugReportCreateRequest = {
      description,
      url: capturedPageUrl.value || undefined,
      sourcePlatform: SOURCE_PLATFORM,
      sessionId: userTokenCookie.value ? undefined : guestId.value,
      selectedText: formattedSelectedText,
      type,
    };

    const formData = new FormData();

    formData.append(
      'request',
      new Blob([JSON.stringify(requestData)], { type: 'application/json' }),
    );

    for (const blob of screenshotBlobs) {
      formData.append(
        BUG_REPORT_SCREENSHOTS_FORM_FIELD,
        blob,
        getScreenshotFileName(blob),
      );
    }

    try {
      const headers: Record<string, string> = {};

      if (userTokenCookie.value) {
        headers.Authorization = `Bearer ${userTokenCookie.value}`;
      }

      await $fetch(BUG_REPORT_API_URL, {
        method: 'POST',
        body: formData,
        headers,
      });

      $toast.add({
        color: 'success',
        title: BUG_REPORT_MODAL_TEXTS[type].successTitle,
        description: BUG_REPORT_MODAL_TEXTS[type].successDescription,
        icon: BUG_REPORT_TYPE_ICONS[type],
      });

      cancel();

      return true;
    } catch (error) {
      consola.error('Ошибка при отправке баг-репорта:', error);

      $toast.add({
        color: 'error',
        title: BUG_REPORT_SUBMIT_ERROR_TITLE,
        description: BUG_REPORT_SUBMIT_ERROR_DESC,
        icon: 'tabler:alert-triangle',
      });

      return false;
    }
  }

  /** Можно ли приложить ещё один скриншот */
  const canAddScreenshot = computed(
    () => screenshots.value.length < MAX_BUG_REPORT_SCREENSHOTS,
  );

  /**
   * Прикладывает скриншот в конец списка.
   *
   * @param blob Изображение из буфера обмена или файла.
   * @returns Ключ нового скриншота или `null`, если скриншотов уже максимум.
   */
  function addScreenshot(blob: Blob): string | null {
    if (!canAddScreenshot.value) {
      return null;
    }

    const id = createUuid();

    screenshots.value = [...screenshots.value, { id, blob }];

    return id;
  }

  /**
   * Убирает скриншот из списка.
   *
   * @param id Ключ скриншота.
   */
  function removeScreenshot(id: string): void {
    screenshots.value = screenshots.value.filter(
      (screenshot) => screenshot.id !== id,
    );
  }

  /**
   * Удаляет контекст выделенного текста.
   */
  function clearTextSelection(): void {
    textSelection.value = null;
  }

  return {
    isModalOpen,
    screenshots: readonly(screenshots),
    canAddScreenshot,
    capturedPageUrl: readonly(capturedPageUrl),
    textSelection: readonly(textSelection),

    openReport,
    openReportWithSelection,
    addScreenshot,
    removeScreenshot,
    clearTextSelection,
    cancel,
    submit,
  };
}
