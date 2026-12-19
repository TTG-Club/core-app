import type { MaybeRefOrGetter } from 'vue';

import type { TransferImages } from '~/utils/getTransferImages';

/**
 * Смонтированные зоны загрузки картинок. Нужны, чтобы понять, кому отдать
 * вставку из буфера, когда курсор ни над одной зоной: если зона на странице
 * одна — ей, если несколько — никому, иначе картинка ушла бы во все поля
 * формы разом. Хранятся только метки зон, без данных пользователя, и
 * наполняются лишь в браузере.
 */
const mountedZones = new Set<symbol>();

/** Параметры зоны загрузки. */
interface ImageTransferZoneOptions {
  /** Обработчик найденных картинок: файлов и ссылок. */
  onImages: (images: TransferImages) => void;

  /** Можно ли сейчас принимать картинки — например, не идёт ли загрузка. */
  isDisabled?: MaybeRefOrGetter<boolean>;
}

/**
 * Есть ли среди картинок хоть что-то для загрузки.
 *
 * @param images файлы и ссылки.
 * @returns true, если есть файл или ссылка.
 */
function hasImages(images: TransferImages): boolean {
  return images.files.length > 0 || images.urls.length > 0;
}

/**
 * Перетаскивание принимаем любое: с другого сайта браузер отдаёт не файл, а
 * ссылку и HTML с тегом картинки. Что из этого картинка — разберёт
 * `getTransferImages`.
 *
 * @param items содержимое перетаскивания.
 * @returns true, если есть что разбирать.
 */
function isDropAcceptable(items: DataTransferItemList): boolean {
  return items.length > 0;
}

/**
 * Зона загрузки картинок: перетаскивание файлов с диска и картинок с других
 * сайтов, вставка из буфера обмена. Вставка достаётся зоне под курсором или
 * в фокусе; без этого — только если зона на странице одна. В полях ввода
 * вставку не перехватываем: там она нужна как текст.
 *
 * @param target элемент зоны.
 * @param options обработчик картинок и блокировка.
 * @returns флаг «над зоной тащат картинку».
 */
export function useImageTransferZone(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: ImageTransferZoneOptions,
) {
  const zoneId = Symbol('image-transfer-zone');

  const isHovered = useElementHover(target);

  /**
   * Передаёт найденные картинки обработчику, если зона свободна.
   *
   * @param images файлы и ссылки.
   */
  function emitImages(images: TransferImages): void {
    if (toValue(options.isDisabled) || !hasImages(images)) {
      return;
    }

    options.onImages(images);
  }

  /**
   * Сброс в зону.
   *
   * @param _files файлы, которые нашла `useDropZone`.
   * @param event событие сброса.
   */
  function handleDrop(_files: File[] | null, event: DragEvent): void {
    emitImages(getTransferImages(event.dataTransfer));
  }

  const { isOverDropZone } = useDropZone(target, {
    checkValidity: isDropAcceptable,
    multiple: true,
    onDrop: handleDrop,
  });

  /**
   * Достаётся ли вставка этой зоне.
   *
   * @param eventTarget цель события вставки.
   * @returns true — зона под курсором, в фокусе или единственная на странице.
   */
  function isPasteAddressedHere(eventTarget: EventTarget | null): boolean {
    const element = toValue(target);

    if (eventTarget instanceof Node && element?.contains(eventTarget)) {
      return true;
    }

    if (isEditableTarget(eventTarget)) {
      return false;
    }

    return isHovered.value || mountedZones.size === 1;
  }

  /**
   * Вставка из буфера обмена: скопированная картинка или ссылка на неё.
   *
   * @param event событие вставки.
   */
  function handlePaste(event: ClipboardEvent): void {
    if (!isPasteAddressedHere(event.target)) {
      return;
    }

    const images = getTransferImages(event.clipboardData);

    if (!hasImages(images)) {
      return;
    }

    event.preventDefault();

    emitImages(images);
  }

  onMounted(() => {
    mountedZones.add(zoneId);
  });

  onScopeDispose(() => {
    mountedZones.delete(zoneId);
  });

  useEventListener(
    () => (import.meta.client ? document : undefined),
    'paste',
    handlePaste,
  );

  return { isOverDropZone };
}
