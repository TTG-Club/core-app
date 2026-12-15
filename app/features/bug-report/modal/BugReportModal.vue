<script setup lang="ts">
  import type { BugReportType, DrawingTool } from '../model';

  import { toMarkupSource } from '~ui/markup';
  import { MarkupEditor } from '~ui/markup-editor';

  import { useBugReport } from '../composables';
  import {
    BUG_REPORT_ADD_SCREENSHOT_TITLE,
    BUG_REPORT_DESCRIPTION_MAX_LENGTH,
    BUG_REPORT_DESCRIPTION_TOO_LONG_ERROR,
    BUG_REPORT_MODAL_TEXTS,
    BUG_REPORT_REMOVE_SCREENSHOT_TITLE,
    BUG_REPORT_SCREENSHOTS_LIMIT_ICON,
    BUG_REPORT_SCREENSHOTS_LIMIT_TITLE,
    BUG_REPORT_TYPE_TABS,
    DEFAULT_BRUSH_COLOR,
    DEFAULT_BRUSH_SIZE,
    DEFAULT_BUG_REPORT_TYPE,
    getBugReportScreenshotLabel,
    isBugReportType,
    SCREENSHOT_THUMBNAIL_CLASS,
    SCREENSHOT_THUMBNAIL_INACTIVE_CLASS,
  } from '../model';
  import {
    BugReportAuthor,
    BugReportCanvas,
    BugReportColorPicker,
    BugReportTextContext,
  } from './ui';

  const {
    isModalOpen,
    capturedPageUrl,
    screenshots,
    canAddScreenshot,
    textSelection,
    addScreenshot,
    removeScreenshot,
    clearTextSelection,
    cancel,
    submit,
  } = useBugReport();

  const $toast = useToast();

  type BugReportCanvasInstance = InstanceType<typeof BugReportCanvas>;

  /** Холсты по ключу скриншота: у каждого снимка свои пометки */
  const canvasRefs = shallowReactive(
    new Map<string, BugReportCanvasInstance>(),
  );

  /**
   * Функции-рефы холстов, по одной на скриншот. Функция обязана быть одной и
   * той же между отрисовками: новая на каждый рендер заставляла бы Vue снимать
   * и ставить реф заново, а это правка реактивной карты прямо из рендера.
   */
  const canvasRefSetters = new Map<string, (element: unknown) => void>();

  /**
   * Проверяет, что реф указывает на смонтированный холст, а не на `null` при
   * размонтировании.
   *
   * @param value Значение, которое Vue передаёт в функцию-реф.
   */
  function isCanvasInstance(value: unknown): value is BugReportCanvasInstance {
    return (
      typeof value === 'object' && value !== null && 'exportToBlob' in value
    );
  }

  /**
   * Возвращает постоянную функцию-реф холста для скриншота.
   *
   * @param id Ключ скриншота.
   */
  function getCanvasRefSetter(id: string): (element: unknown) => void {
    let setter = canvasRefSetters.get(id);

    if (!setter) {
      setter = (element: unknown) => {
        if (isCanvasInstance(element)) {
          canvasRefs.set(id, element);
        } else {
          canvasRefs.delete(id);
        }
      };

      canvasRefSetters.set(id, setter);
    }

    return setter;
  }

  const description = ref('');
  const brushColor = ref(DEFAULT_BRUSH_COLOR.value);
  const drawingTool = ref<DrawingTool>('brush');
  const isSubmitting = ref(false);

  /** Что отправляем: баг или пожелание. Каждое открытие начинается с бага */
  const reportType = ref<BugReportType>(DEFAULT_BUG_REPORT_TYPE);

  /** Заголовок, подписи и подсказки окна под выбранный тип */
  const modalTexts = computed(() => BUG_REPORT_MODAL_TEXTS[reportType.value]);

  /**
   * Переключает тип записи. Значение приходит от вкладок строкой — неизвестное
   * пропускаем.
   *
   * @param value Значение выбранной вкладки.
   */
  function handleTypeChange(value: string | number): void {
    if (isBugReportType(value)) {
      reportType.value = value;
    }
  }

  /** Адреса картинок для показа: создаются при добавлении, освобождаются при удалении */
  const screenshotObjectUrls = shallowReactive(new Map<string, string>());

  /** Скриншот, который сейчас открыт на холсте */
  const activeScreenshotId = ref<string | null>(null);

  /** Плитки скриншотов: адрес картинки, подпись и признак открытого снимка */
  const screenshotTiles = computed(() =>
    screenshots.value.map((screenshot, index) => {
      const isActive = screenshot.id === activeScreenshotId.value;

      return {
        id: screenshot.id,
        url: screenshotObjectUrls.get(screenshot.id) ?? '',
        label: getBugReportScreenshotLabel(index),
        isActive,
        thumbnailClass: isActive
          ? SCREENSHOT_THUMBNAIL_CLASS
          : SCREENSHOT_THUMBNAIL_INACTIVE_CLASS,
      };
    }),
  );

  const hasScreenshot = computed(() => screenshotTiles.value.length > 0);

  const activeCanvas = computed(() =>
    activeScreenshotId.value
      ? canvasRefs.get(activeScreenshotId.value)
      : undefined,
  );

  const isMac = ref(false);
  const fileInputRef = ref<HTMLInputElement | null>(null);

  onMounted(() => {
    isMac.value = /Mac|iPod|iPhone|iPad/.test(navigator.userAgent);
  });

  function triggerFileSelect(): void {
    fileInputRef.value?.click();
  }

  /**
   * Прикладывает картинки по очереди и открывает последнюю приложенную.
   * Не влезшие в лимит отбрасываются с уведомлением.
   *
   * @param files Картинки из буфера обмена или выбора файлов.
   */
  function addScreenshots(files: ReadonlyArray<Blob>): void {
    let lastAddedId: string | null = null;
    let isLimitReached = false;

    for (const file of files) {
      const id = addScreenshot(file);

      if (id) {
        lastAddedId = id;
      } else {
        isLimitReached = true;
      }
    }

    if (lastAddedId) {
      activeScreenshotId.value = lastAddedId;
    }

    if (isLimitReached) {
      $toast.add({
        color: 'warning',
        title: BUG_REPORT_SCREENSHOTS_LIMIT_TITLE,
        icon: BUG_REPORT_SCREENSHOTS_LIMIT_ICON,
      });
    }
  }

  /**
   * Прикладывает файлы, выбранные в окне выбора, и очищает поле, чтобы тот же
   * файл можно было выбрать снова.
   *
   * @param event Событие изменения поля выбора файлов.
   */
  function handleFileChange(event: Event): void {
    const target = event.target;

    if (target instanceof HTMLInputElement) {
      const files = Array.from(target.files ?? []);

      if (files.length) {
        addScreenshots(files);
      }

      target.value = '';
    }
  }

  /** Убирает открытый скриншот и открывает соседний */
  function removeActiveScreenshot(): void {
    const id = activeScreenshotId.value;

    if (!id) {
      return;
    }

    const index = screenshots.value.findIndex(
      (screenshot) => screenshot.id === id,
    );

    removeScreenshot(id);

    const neighbour =
      screenshots.value[Math.min(index, screenshots.value.length - 1)];

    activeScreenshotId.value = neighbour?.id ?? null;
  }

  watch(
    screenshots,
    (currentScreenshots) => {
      const ids = new Set(
        currentScreenshots.map((screenshot) => screenshot.id),
      );

      for (const [id, url] of screenshotObjectUrls) {
        if (!ids.has(id)) {
          URL.revokeObjectURL(url);
          screenshotObjectUrls.delete(id);
          canvasRefSetters.delete(id);
        }
      }

      for (const screenshot of currentScreenshots) {
        if (!screenshotObjectUrls.has(screenshot.id)) {
          screenshotObjectUrls.set(
            screenshot.id,
            URL.createObjectURL(screenshot.blob),
          );
        }
      }

      if (!activeScreenshotId.value || !ids.has(activeScreenshotId.value)) {
        activeScreenshotId.value = currentScreenshots.at(-1)?.id ?? null;
      }
    },
    { immediate: true },
  );

  // Редактор держит описание структурной JSON-строкой AST, а на бэкенд уходит
  // исходник разметки `{@...}`: он компактнее (у API и колонки в базе лимит
  // BUG_REPORT_DESCRIPTION_MAX_LENGTH символов) и читается как обычный текст.
  // Просмотр репорта понимает обе формы (см. toBugReportDescriptionBlocks).
  const descriptionSource = computed(() =>
    toMarkupSource(description.value).trim(),
  );

  const isDescriptionTooLong = computed(
    () => descriptionSource.value.length > BUG_REPORT_DESCRIPTION_MAX_LENGTH,
  );

  const descriptionError = computed(() =>
    isDescriptionTooLong.value
      ? BUG_REPORT_DESCRIPTION_TOO_LONG_ERROR
      : undefined,
  );

  const isFormValid = computed(
    () => descriptionSource.value.length > 0 && !isDescriptionTooLong.value,
  );

  // Ctrl/Cmd+Enter отправляет форму из contenteditable-редактора: событие
  // всплывает до обёртки поля (своего @keydown у MarkupEditor нет).
  const descriptionField = useTemplateRef<HTMLElement>('descriptionField');

  useEventListener(descriptionField, 'keydown', handleKeyDown);

  async function handleSubmit(): Promise<void> {
    if (!isFormValid.value) {
      return;
    }

    isSubmitting.value = true;

    try {
      // Скриншоты уходят в порядке миниатюр, каждый — со своими пометками
      const screenshotBlobs = await Promise.all(
        screenshots.value.map((screenshot) => {
          const canvas = canvasRefs.get(screenshot.id);

          return canvas ? canvas.exportToBlob() : screenshot.blob;
        }),
      );

      const success = await submit(
        descriptionSource.value,
        screenshotBlobs,
        reportType.value,
      );

      if (success) {
        description.value = '';
      }
    } finally {
      isSubmitting.value = false;
    }
  }

  /**
   * Обработчик нажатия клавиш в поле ввода описания.
   * Выполняет отправку формы при нажатии Ctrl+Enter (Windows) или Cmd+Enter (Mac).
   *
   * @param event Событие клавиатуры.
   */
  function handleKeyDown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      handleSubmit();
    }
  }

  function handleCancel(): void {
    description.value = '';
    cancel();
  }

  function handleUndo(): void {
    activeCanvas.value?.undo();
  }

  watch(isModalOpen, (opened) => {
    // Окно живёт смонтированным между открытиями: тип сбрасываем и при
    // открытии, и при закрытии, чтобы оно всегда начиналось с бага
    reportType.value = DEFAULT_BUG_REPORT_TYPE;

    if (!opened) {
      description.value = '';
      brushColor.value = DEFAULT_BRUSH_COLOR.value;
      drawingTool.value = 'brush';
    }
  });

  // Поддержка вставки скриншотов из буфера обмена (Ctrl+V): каждый вставленный
  // снимок добавляется к уже приложенным.
  // Используем фазу capture, чтобы перехватить событие до редактора описания
  useEventListener(
    'paste',
    (event: ClipboardEvent) => {
      if (!isModalOpen.value) {
        return;
      }

      const files = Array.from(event.clipboardData?.items ?? [])
        .filter((clipboardItem) => clipboardItem.type.includes('image'))
        .map((clipboardItem) => clipboardItem.getAsFile())
        .filter((file) => file !== null);

      if (!files.length) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      addScreenshots(files);
    },
    { capture: true },
  );

  onUnmounted(() => {
    for (const url of screenshotObjectUrls.values()) {
      URL.revokeObjectURL(url);
    }
  });
</script>

<template>
  <UModal
    v-model:open="isModalOpen"
    :title="modalTexts.title"
    class="sm:w-fit sm:max-w-[90vw]"
    :ui="{ overlay: 'z-[100]', content: 'z-[100]' }"
  >
    <!-- UModal (Nuxt UI 3) поддерживает слоты body/footer — предупреждение WebStorm ложное -->
    <!-- suppress VueUnrecognizedSlot -->
    <template #body>
      <div class="flex flex-col gap-4 lg:flex-row">
        <!-- Левая колонка: скриншот + инструменты -->
        <!-- На маленьких экранах скриншот-колонка скрыта -->
        <div class="hidden shrink-0 gap-2 lg:flex">
          <div class="flex flex-col gap-2">
            <!-- Область скриншота -->
            <div
              :class="[
                'max-h-[70vh] min-w-[300px] overflow-auto rounded-lg border border-default',
                !hasScreenshot && 'flex flex-col self-stretch',
              ]"
            >
              <input
                ref="fileInputRef"
                type="file"
                accept="image/*"
                multiple
                class="hidden"
                @change="handleFileChange"
              />

              <!-- Холсты всех скриншотов смонтированы: при переключении пометки не теряются -->
              <template v-if="hasScreenshot">
                <BugReportCanvas
                  v-for="tile in screenshotTiles"
                  v-show="tile.isActive"
                  :key="tile.id"
                  :ref="getCanvasRefSetter(tile.id)"
                  :screenshot-url="tile.url"
                  :brush-color="brushColor"
                  :brush-size="DEFAULT_BRUSH_SIZE"
                  :drawing-tool="drawingTool"
                  :active="tile.isActive"
                />
              </template>

              <div
                v-else
                class="flex min-h-100 w-75 flex-1 cursor-pointer flex-col items-center justify-center gap-2 bg-elevated text-muted transition-colors hover:bg-elevated/80"
                @click.left.exact.prevent="triggerFileSelect"
              >
                <UIcon
                  name="tabler:photo-plus"
                  class="size-10"
                />

                <span class="text-sm font-medium text-dimmed">
                  Вставьте скриншот
                </span>

                <span
                  class="flex max-w-70 flex-wrap items-center justify-center gap-1 text-center text-xs leading-5 text-muted"
                >
                  Сделайте снимок экрана
                  <template v-if="isMac">
                    <UKbd
                      value="meta"
                      size="sm"
                    />
                    +
                    <UKbd
                      value="Shift"
                      size="sm"
                    />
                    +
                    <UKbd
                      value="4"
                      size="sm"
                    />
                  </template>

                  <template v-else>
                    <UKbd size="sm"> Win </UKbd>
                    +
                    <UKbd
                      value="Shift"
                      size="sm"
                    />
                    +
                    <UKbd
                      value="S"
                      size="sm"
                    />
                  </template>
                  и нажмите
                  <UKbd
                    value="meta"
                    size="sm"
                  />
                  +
                  <UKbd
                    value="V"
                    size="sm"
                  />
                </span>

                <span class="text-xs text-muted">
                  или нажмите для выбора файла с ПК
                </span>
              </div>
            </div>

            <!-- Миниатюры приложенных скриншотов и плитка «добавить ещё» -->
            <div
              v-if="hasScreenshot"
              class="flex gap-2 overflow-x-auto"
            >
              <UButton
                v-for="tile in screenshotTiles"
                :key="tile.id"
                :title="tile.label"
                :aria-label="tile.label"
                :aria-pressed="tile.isActive"
                variant="outline"
                color="neutral"
                :class="tile.thumbnailClass"
                @click.left.exact.prevent="activeScreenshotId = tile.id"
              >
                <img
                  :src="tile.url"
                  :alt="tile.label"
                  class="size-full object-cover"
                />

                <!-- Рамка открытого снимка поверх картинки: у кнопки своя рамка под ней не видна -->
                <span
                  v-if="tile.isActive"
                  class="pointer-events-none absolute inset-0 rounded-md ring-2 ring-primary ring-inset"
                />
              </UButton>

              <UButton
                v-if="canAddScreenshot"
                icon="tabler:plus"
                variant="outline"
                color="neutral"
                :title="BUG_REPORT_ADD_SCREENSHOT_TITLE"
                :aria-label="BUG_REPORT_ADD_SCREENSHOT_TITLE"
                class="size-14 shrink-0 justify-center border-dashed"
                @click.left.exact.prevent="triggerFileSelect"
              />
            </div>
          </div>

          <!-- Инструменты рисования (вертикальная панель) -->
          <div
            :class="[
              'flex flex-col items-center gap-2 rounded-lg border border-default bg-elevated p-2 transition-opacity duration-150',
              !hasScreenshot && 'pointer-events-none opacity-40',
            ]"
          >
            <BugReportColorPicker
              v-model="brushColor"
              :disabled="!hasScreenshot"
              vertical
            />

            <USeparator class="w-full" />

            <UButton
              icon="tabler:pencil"
              :variant="drawingTool === 'brush' ? 'solid' : 'ghost'"
              :color="drawingTool === 'brush' ? 'primary' : 'neutral'"
              size="sm"
              :disabled="!hasScreenshot"
              @click.left.exact.prevent="drawingTool = 'brush'"
            />

            <UButton
              icon="tabler:circle"
              :variant="drawingTool === 'circle' ? 'solid' : 'ghost'"
              :color="drawingTool === 'circle' ? 'primary' : 'neutral'"
              size="sm"
              :disabled="!hasScreenshot"
              @click.left.exact.prevent="drawingTool = 'circle'"
            />

            <UButton
              icon="tabler:square"
              :variant="drawingTool === 'rectangle' ? 'solid' : 'ghost'"
              :color="drawingTool === 'rectangle' ? 'primary' : 'neutral'"
              size="sm"
              :disabled="!hasScreenshot"
              @click.left.exact.prevent="drawingTool = 'rectangle'"
            />

            <USeparator class="w-full" />

            <UButton
              icon="tabler:arrow-back-up"
              variant="ghost"
              color="neutral"
              size="sm"
              :disabled="!hasScreenshot || !activeCanvas?.hasStrokes"
              @click.left.exact.prevent="handleUndo"
            />

            <div class="mt-auto" />

            <USeparator class="w-full" />

            <UButton
              icon="tabler:trash"
              variant="ghost"
              color="error"
              size="sm"
              :title="BUG_REPORT_REMOVE_SCREENSHOT_TITLE"
              :aria-label="BUG_REPORT_REMOVE_SCREENSHOT_TITLE"
              :disabled="!hasScreenshot"
              @click.left.exact.prevent="removeActiveScreenshot"
            />
          </div>
        </div>

        <!-- Правая колонка: форма -->
        <div class="flex w-full shrink-0 flex-col gap-4 lg:w-100">
          <!-- Тип записи: баг или пожелание -->
          <UTabs
            :model-value="reportType"
            :items="BUG_REPORT_TYPE_TABS"
            :content="false"
            size="sm"
            class="w-full"
            @update:model-value="handleTypeChange"
          />

          <!-- Автор и URL -->
          <div class="flex flex-col gap-3">
            <BugReportAuthor />

            <!-- Путь страницы формируется динамически — ложное предупреждение WebStorm о резолве файла -->
            <!-- suppress HtmlUnknownTarget -->
            <NuxtLink
              :to="capturedPageUrl"
              target="_blank"
              class="flex items-center gap-2 text-xs leading-4 text-muted no-underline transition-colors duration-150 hover:text-highlighted"
            >
              <UIcon
                name="tabler:link"
                class="size-4 shrink-0"
              />

              <span>Страница: {{ capturedPageUrl }}</span>
            </NuxtLink>
          </div>

          <USeparator />

          <!-- Контекст выделенного текста -->
          <BugReportTextContext
            v-if="textSelection"
            :selection="textSelection"
            @clear="clearTextSelection"
          />

          <div
            v-else
            class="flex items-center gap-1.5 rounded-lg border border-dashed border-default bg-elevated p-2 px-3 text-xs leading-4 text-muted"
          >
            <UIcon
              name="tabler:text-scan-2"
              class="size-4 shrink-0"
            />

            <span>
              Выделите текст на странице и нажмите
              <strong>«Ошибка в тексте»</strong>
            </span>
          </div>

          <!-- Описание бага или пожелания -->
          <UFormField
            name="description"
            :label="modalTexts.descriptionLabel"
            required
            :error="descriptionError"
          >
            <div ref="descriptionField">
              <!-- UEditor читает placeholder только при создании: ключ по типу пересоздаёт редактор, текст живёт в v-model -->
              <MarkupEditor
                :key="reportType"
                v-model="description"
                preset="basic"
                :placeholder="modalTexts.descriptionPlaceholder"
              />
            </div>
          </UFormField>
        </div>
      </div>
    </template>

    <!-- UModal (Nuxt UI 3) поддерживает слот footer — предупреждение WebStorm ложное -->
    <!-- suppress VueUnrecognizedSlot -->
    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton
          variant="ghost"
          color="neutral"
          label="Отменить"
          @click.left.exact.prevent="handleCancel"
        />

        <UButton
          label="Отправить"
          :loading="isSubmitting"
          :disabled="!isFormValid"
          @click.left.exact.prevent="handleSubmit"
        />
      </div>
    </template>
  </UModal>
</template>
