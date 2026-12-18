<script setup lang="ts">
  import type { TransferImages } from '~/utils/getTransferImages';

  import {
    GALLERY_PLACEHOLDER_COUNT,
    UPLOAD_PLACEHOLDER_IMAGE,
    UPLOAD_SUCCESS_DESCRIPTION,
    UPLOAD_SUCCESS_TITLE,
  } from '../constants';

  const { section } = defineProps<{
    section: string;
  }>();

  const imagesUploaded = defineModel<string[]>();

  const $toast = useToast();

  // Проверка файла, сжатие на сервере и тосты ошибок — общие с одиночной
  // загрузкой картинки.
  const { isUploading, uploadImage, uploadImageByUrl } = useImageUpload({
    section: () => section,
  });

  /** Идёт пакетная загрузка: флаг держится на всю очередь, а не на один файл. */
  const isQueueRunning = ref(false);

  const isBusy = computed(() => isQueueRunning.value || isUploading.value);

  /**
   * Убирает картинку из галереи. Файл в хранилище не удаляется: форму ещё
   * можно закрыть без сохранения, и запись должна остаться со своей галереей.
   *
   * @param link ссылка на убираемую картинку.
   */
  function removeLoadedImage(link: string): void {
    imagesUploaded.value = (imagesUploaded.value ?? []).filter(
      (url) => url !== link,
    );
  }

  /**
   * Дописывает загруженную картинку в галерею.
   *
   * @param url ссылка на загруженный файл.
   */
  function appendImage(url: string): void {
    imagesUploaded.value = [...(imagesUploaded.value ?? []), url];

    $toast.add({
      color: 'success',
      title: UPLOAD_SUCCESS_TITLE,
      description: UPLOAD_SUCCESS_DESCRIPTION,
    });
  }

  /**
   * Загрузка картинки по ссылке: data-URL браузер читает сам, остальное
   * скачивает сервер.
   *
   * @param url ссылка на картинку.
   * @returns ссылка на загруженный файл или null.
   */
  async function uploadByUrl(url: string): Promise<string | null> {
    if (!url.startsWith('data:')) {
      return uploadImageByUrl(url);
    }

    try {
      return await uploadImage(await getFileFromDataUrl(url));
    } catch (error) {
      consola.error(error);

      return null;
    }
  }

  /**
   * Загружает по очереди файлы и ссылки на картинки и дописывает их в
   * галерею.
   *
   * @param images файлы и ссылки.
   */
  async function handleImages(images: TransferImages): Promise<void> {
    if (isBusy.value || (!images.files.length && !images.urls.length)) {
      return;
    }

    isQueueRunning.value = true;

    try {
      for (const file of images.files) {
        const url = await uploadImage(file);

        if (url) {
          appendImage(url);
        }
      }

      for (const link of images.urls) {
        const url = await uploadByUrl(link);

        if (url) {
          appendImage(url);
        }
      }
    } finally {
      isQueueRunning.value = false;
    }
  }

  const dropZoneRef = useTemplateRef<HTMLElement>('dropZoneRef');

  const { open: openDialog, onChange } = useFileDialog({
    accept: IMAGE_UPLOAD_ACCEPT,
    multiple: true,
  });

  onChange((files) =>
    handleImages({ files: Array.from(files ?? []), urls: [] }),
  );

  /**
   * Перетаскивание принимаем любое: с другого сайта браузер отдаёт не файл,
   * а ссылку и HTML с тегом картинки. Что из этого картинка — разберёт
   * `getTransferImages`.
   *
   * @param items содержимое перетаскивания.
   * @returns true, если есть что разбирать.
   */
  function isDropAcceptable(items: DataTransferItemList): boolean {
    return items.length > 0;
  }

  /**
   * Сброс в дропзону: файлы с диска, картинки и ссылки с других сайтов.
   *
   * @param _files файлы, которые нашла `useDropZone`.
   * @param event событие сброса.
   */
  function handleDrop(_files: File[] | null, event: DragEvent): void {
    handleImages(getTransferImages(event.dataTransfer));
  }

  const { isOverDropZone } = useDropZone(dropZoneRef, {
    checkValidity: isDropAcceptable,
    multiple: true,
    onDrop: handleDrop,
  });

  /**
   * Вставка из буфера обмена: скопированная картинка или ссылка на неё.
   * В полях ввода вставку не перехватываем — там она нужна как текст.
   *
   * @param event событие вставки.
   */
  function handlePaste(event: ClipboardEvent): void {
    const { target } = event;

    const isInsideDropZone =
      target instanceof Node && !!dropZoneRef.value?.contains(target);

    if (!isInsideDropZone && isEditableTarget(target)) {
      return;
    }

    const images = getTransferImages(event.clipboardData);

    if (!images.files.length && !images.urls.length) {
      return;
    }

    event.preventDefault();

    handleImages(images);
  }

  useEventListener(document, 'paste', handlePaste);

  /**
   * Клик по дропзоне. Пока идёт загрузка, диалог выбора не открываем.
   */
  function handleDropZoneClick(): void {
    if (isBusy.value) {
      return;
    }

    openDialog();
  }

  // Пока над зоной тащат картинку, рамка подсвечена, как при наведении мыши.
  const dropZoneBorderClass = computed(() =>
    isOverDropZone.value ? 'border-primary' : 'border-default',
  );
</script>

<template>
  <div
    ref="dropZoneRef"
    tabindex="0"
    :class="[
      'w-full bg-muted p-6 text-center transition-colors outline-none',
      'rounded-lg border-2 border-dashed hover:border-primary focus-visible:border-primary',
      dropZoneBorderClass,
    ]"
    @click.left.exact.prevent="handleDropZoneClick"
  >
    <span
      v-if="isBusy"
      class="flex items-center justify-center gap-2 text-sm"
    >
      <UIcon
        name="tabler:loader-2"
        class="size-4 animate-spin"
      />

      Загружаю изображения…
    </span>

    <span
      v-else
      class="text-sm"
    >
      Перетащи картинку с компьютера или другого сайта, вставь её через Ctrl+V
      или нажми сюда, чтобы выбрать файл. Форматы: .webp, .jpg, .jpeg, .png
    </span>
  </div>

  <div
    v-if="imagesUploaded?.length"
    class="mt-4 grid grid-cols-3 gap-4"
  >
    <div
      v-for="image in imagesUploaded"
      :key="image"
      class="group relative overflow-hidden rounded-lg"
    >
      <img
        :src="image"
        alt="Uploaded image"
        class="h-full w-full object-contain"
      />

      <div
        class="absolute top-0 right-0 p-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100"
      >
        <UButton
          icon="tabler:trash"
          color="error"
          size="xs"
          aria-label="Удалить изображение"
          @click.left.exact.prevent="removeLoadedImage(image)"
        />
      </div>
    </div>
  </div>

  <div
    v-else
    class="mt-4 grid grid-cols-3 gap-4"
  >
    <div
      v-for="index in GALLERY_PLACEHOLDER_COUNT"
      :key="index"
      class="relative overflow-hidden rounded-lg"
    >
      <img
        :src="UPLOAD_PLACEHOLDER_IMAGE"
        alt="Placeholder"
        class="h-full w-full object-contain"
      />
    </div>
  </div>
</template>
