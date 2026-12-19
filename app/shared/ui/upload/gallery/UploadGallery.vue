<script setup lang="ts">
  import type { TransferImages } from '~/utils/getTransferImages';

  import {
    GALLERY_PLACEHOLDER_COUNT,
    UPLOAD_GALLERY_HINT,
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
        const url = await uploadImageByUrl(link);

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

  const { isOverDropZone } = useImageTransferZone(dropZoneRef, {
    onImages: handleImages,
    isDisabled: isBusy,
  });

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
      {{ UPLOAD_GALLERY_HINT }}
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
