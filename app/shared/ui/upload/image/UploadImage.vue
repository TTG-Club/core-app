<script setup lang="ts">
  import type { TransferImages } from '~/utils/getTransferImages';

  import {
    UPLOAD_SINGLE_HINT,
    UPLOAD_SUCCESS_DESCRIPTION,
    UPLOAD_SUCCESS_TITLE,
  } from '../constants';

  const {
    section,
    maxSize = undefined,
    removable = true,
  } = defineProps<{
    section: string;
    /**
     * Максимальная длина короткой стороны
     */
    maxSize?: string | number;
    /**
     * Показывать на превью кнопку удаления картинки при наведении. Выключают
     * там, где у формы своя кнопка удаления.
     */
    removable?: boolean;
  }>();

  const maxSizeConverted = Number(maxSize);

  if (!Number.isFinite(maxSizeConverted)) {
    throw new TypeError('maxSize must be a Number or number in String');
  }

  if (maxSizeConverted > 2048) {
    throw new Error('maxSize must be lower or equal to 2048');
  }

  const $toast = useToast();

  const imageUploaded = defineModel<string>();

  // Наружу отдаём состояние загрузки: пока файл жмётся и льётся в S3, форма
  // может заблокировать сабмит — иначе запись сохранится без «догоняющей»
  // картинки (гонка «прикрепил и сразу опубликовал»).
  const uploadingModel = defineModel<boolean>('uploading', { default: false });

  const { isUploading, uploadImage, uploadImageByUrl, removeImage } =
    useImageUpload({
      section: () => section,
      maxSize: () => maxSize,
    });

  syncRef(isUploading, uploadingModel, { direction: 'ltr' });

  /**
   * Загрузка одной картинки: файла с диска или из буфера, либо ссылки с
   * другого сайта. Из нескольких берём первую — поле держит одну картинку.
   *
   * @param images файлы и ссылки.
   */
  async function handleImages(images: TransferImages): Promise<void> {
    const [file] = images.files;
    const [link] = images.urls;

    let uploadedUrl: string | null = null;

    if (file) {
      uploadedUrl = await uploadImage(file);
    } else if (link) {
      uploadedUrl = await uploadImageByUrl(link);
    }

    if (!uploadedUrl) {
      return;
    }

    // Прежний файл стираем только после успешной загрузки нового — при сбое
    // загрузки картинка остаётся на месте.
    const previousUrl = imageUploaded.value;

    imageUploaded.value = uploadedUrl;

    if (previousUrl) {
      await removeImage(previousUrl);
    }

    $toast.add({
      color: 'success',
      title: UPLOAD_SUCCESS_TITLE,
      description: UPLOAD_SUCCESS_DESCRIPTION,
    });
  }

  const isRemoveVisible = computed(() => removable && !!imageUploaded.value);

  /**
   * Убирает картинку из поля. Файл в хранилище не удаляется: форму ещё можно
   * закрыть без сохранения, и запись должна остаться со своей картинкой.
   */
  function handleRemoveClick(): void {
    imageUploaded.value = undefined;
  }

  const dropZoneRef = useTemplateRef<HTMLElement>('dropZoneRef');

  const { open: openDialog, onChange } = useFileDialog({
    accept: IMAGE_UPLOAD_ACCEPT,
    multiple: false,
  });

  onChange((files) =>
    handleImages({ files: Array.from(files ?? []), urls: [] }),
  );

  const { isOverDropZone } = useImageTransferZone(dropZoneRef, {
    onImages: handleImages,
    isDisabled: isUploading,
  });

  // Пока над зоной тащат картинку, рамка подсвечена, как при наведении мыши.
  const dropZoneBorderClass = computed(() =>
    isOverDropZone.value ? 'border-primary' : 'border-default',
  );

  /**
   * Клик по дропзоне. Пока идёт загрузка, диалог выбора не открываем:
   * `uploadImage` всё равно отбросит параллельный файл, а так дропзона
   * честно выглядит занятой.
   */
  function handleDropZoneClick(): void {
    if (isUploading.value) {
      return;
    }

    openDialog();
  }
</script>

<template>
  <div class="flex flex-col gap-4">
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
        v-if="isUploading"
        class="flex items-center justify-center gap-2 text-sm"
      >
        <UIcon
          name="tabler:loader-2"
          class="size-4 animate-spin"
        />

        Загружаю изображение…
      </span>

      <span
        v-else
        class="text-sm"
      >
        {{ UPLOAD_SINGLE_HINT }}
      </span>
    </div>

    <div
      v-if="$slots.preview"
      class="group relative w-full"
    >
      <slot name="preview" />

      <div
        v-if="isRemoveVisible"
        class="absolute top-0 right-0 p-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100"
      >
        <UButton
          icon="tabler:trash"
          color="error"
          size="xs"
          aria-label="Удалить изображение"
          :disabled="isUploading"
          @click.left.exact.prevent="handleRemoveClick"
        />
      </div>
    </div>
  </div>
</template>
