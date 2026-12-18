/** Картинки из перетаскивания или буфера обмена. */
export interface TransferImages {
  /** Файлы: с диска или скопированная в буфер картинка. */
  files: File[];

  /** Ссылки на картинки: http(s) или data-URL. */
  urls: string[];
}

/**
 * Годится ли строка как ссылка на картинку: только http(s) и data-URL с
 * картинкой. Остальное (blob:, file:, javascript:) отбрасываем.
 *
 * @param rawUrl строка из перетаскивания или буфера.
 * @returns нормализованная ссылка или undefined.
 */
function normalizeImageUrl(
  rawUrl: string | null | undefined,
): string | undefined {
  const trimmed = rawUrl?.trim();

  if (!trimmed) {
    return undefined;
  }

  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);

    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Ссылки на картинки из HTML-фрагмента: при перетаскивании картинки с сайта
 * браузер кладёт сюда её тег. Он надёжнее `text/uri-list`: у картинки внутри
 * ссылки там окажется адрес ссылки, а не картинки.
 *
 * @param html HTML-фрагмент.
 * @returns ссылки из атрибутов `src` тегов картинок.
 */
function getHtmlImageUrls(html: string): string[] {
  if (!html) {
    return [];
  }

  const fragment = new DOMParser().parseFromString(html, 'text/html');

  return Array.from(fragment.images)
    .map((image) => normalizeImageUrl(image.getAttribute('src')))
    .filter((url) => url !== undefined);
}

/**
 * Ссылки из `text/uri-list`: по одной на строку, строки с решёткой —
 * комментарии.
 *
 * @param uriList содержимое `text/uri-list`.
 * @returns ссылки.
 */
function getUriListUrls(uriList: string): string[] {
  return uriList
    .split(/\r?\n/)
    .filter((line) => !line.startsWith('#'))
    .map((line) => normalizeImageUrl(line))
    .filter((url) => url !== undefined);
}

/**
 * Картинки из перетаскивания или вставки. Если есть файлы — берём только их:
 * браузер вместе с файлом часто кладёт и ссылку на ту же картинку. Иначе ищем
 * ссылки по убыванию надёжности: теги картинок в HTML, `text/uri-list`,
 * простой текст.
 *
 * @param transfer данные перетаскивания или буфера обмена.
 * @returns файлы и ссылки на картинки.
 */
export function getTransferImages(
  transfer: DataTransfer | null | undefined,
): TransferImages {
  if (!transfer) {
    return { files: [], urls: [] };
  }

  const files = Array.from(transfer.files);

  if (files.length) {
    return { files, urls: [] };
  }

  const htmlUrls = getHtmlImageUrls(transfer.getData('text/html'));

  const urls = htmlUrls.length
    ? htmlUrls
    : getUriListUrls(transfer.getData('text/uri-list'));

  if (urls.length) {
    return { files: [], urls: [...new Set(urls)] };
  }

  const plainUrl = normalizeImageUrl(transfer.getData('text/plain'));

  return { files: [], urls: plainUrl ? [plainUrl] : [] };
}

/**
 * Файл из data-URL: такую картинку браузер читает сам, без сервера.
 *
 * @param dataUrl data-URL картинки.
 * @returns файл картинки.
 */
export async function getFileFromDataUrl(dataUrl: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob();
  const extension = blob.type.split('/')[1] ?? 'png';

  return new File([blob], `image.${extension}`, { type: blob.type });
}

/**
 * Попадает ли вставка в поле ввода: туда текст из буфера должен попасть как
 * текст, а не превратиться в загрузку картинки.
 *
 * @param target цель события вставки.
 * @returns true — поле ввода или редактируемый блок.
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable
    || !!target.closest('input, textarea, select, [contenteditable]')
  );
}
