import type { IncomingMessage } from 'node:http';
import type { LookupFunction } from 'node:net';

import { lookup } from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP } from 'node:net';
import path from 'node:path';

import bytes from 'bytes';
import { H3Error } from 'h3';
import { StatusCodes } from 'http-status-codes';
import sharp from 'sharp';

import { IMAGE_UPLOAD_MAX_WEIGHT } from '#shared/consts';

/** Сколько ждём ответа чужого сервера, мс. */
const REMOTE_IMAGE_TIMEOUT = 10_000;

/** Сколько перенаправлений готовы пройти. */
const MAX_REDIRECTS = 3;

/** Форматы, которые принимаем, — по содержимому файла, а не по заголовкам. */
const REMOTE_IMAGE_FORMATS = new Map([
  ['jpeg', 'image/jpeg'],
  ['png', 'image/png'],
  ['webp', 'image/webp'],
]);

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/**
 * Адреса, куда сервер не ходит: локальные, частные, служебные. Иначе ссылкой
 * на картинку можно было бы заставить сервер обратиться к внутренней сети.
 * IPv4-адреса в виде IPv6 (`::ffff:127.0.0.1`) BlockList сам сверяет с
 * правилами IPv4 — подсеть `::ffff:0:0/96` добавлять нельзя: она запретит все
 * IPv4-адреса разом.
 */
const blockedAddresses = new BlockList();

blockedAddresses.addSubnet('0.0.0.0', 8, 'ipv4');
blockedAddresses.addSubnet('10.0.0.0', 8, 'ipv4');
blockedAddresses.addSubnet('100.64.0.0', 10, 'ipv4');
blockedAddresses.addSubnet('127.0.0.0', 8, 'ipv4');
blockedAddresses.addSubnet('169.254.0.0', 16, 'ipv4');
blockedAddresses.addSubnet('172.16.0.0', 12, 'ipv4');
blockedAddresses.addSubnet('192.0.0.0', 24, 'ipv4');
blockedAddresses.addSubnet('192.168.0.0', 16, 'ipv4');
blockedAddresses.addSubnet('198.18.0.0', 15, 'ipv4');
blockedAddresses.addSubnet('224.0.0.0', 4, 'ipv4');
blockedAddresses.addSubnet('240.0.0.0', 4, 'ipv4');
blockedAddresses.addAddress('::', 'ipv6');
blockedAddresses.addAddress('::1', 'ipv6');
blockedAddresses.addSubnet('64:ff9b::', 96, 'ipv6');
blockedAddresses.addSubnet('fc00::', 7, 'ipv6');
blockedAddresses.addSubnet('fe80::', 10, 'ipv6');
blockedAddresses.addSubnet('ff00::', 8, 'ipv6');

/** Скачанная по ссылке картинка. */
export interface RemoteImage {
  /** Имя файла из ссылки, с расширением по настоящему формату. */
  filename: string;

  /** MIME-тип по содержимому файла. */
  type: string;

  /** Содержимое файла. */
  data: Uint8Array;
}

/**
 * Ошибка запроса с понятным пользователю текстом.
 *
 * @param message текст для пользователя.
 * @returns ошибка h3 с кодом 400.
 */
function createBadRequest(message: string) {
  return createError(getErrorResponse(StatusCodes.BAD_REQUEST, { message }));
}

/**
 * Запрещён ли адрес для обращения сервера.
 *
 * @param address IP-адрес.
 * @returns true — локальный, частный или служебный адрес.
 */
function isBlockedAddress(address: string): boolean {
  const family = isIP(address);

  if (family === 4) {
    return blockedAddresses.check(address, 'ipv4');
  }

  if (family === 6) {
    return blockedAddresses.check(address, 'ipv6');
  }

  return true;
}

/**
 * Разрешение имени с проверкой адресов. Проверка встроена в само соединение,
 * поэтому подменить адрес между проверкой и запросом (DNS rebinding) нельзя.
 */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) {
      callback(error, '', 0);

      return;
    }

    const [first] = addresses;

    if (!first || addresses.some((entry) => isBlockedAddress(entry.address))) {
      callback(new Error(`Адрес ${hostname} недоступен для загрузки`), '', 0);

      return;
    }

    if (options.all) {
      callback(null, addresses);

      return;
    }

    callback(null, first.address, first.family);
  });
};

/**
 * Проверка ссылки до запроса: только http(s), стандартный порт, без
 * учётных данных и без адресов внутренней сети.
 *
 * @param rawUrl ссылка на картинку.
 * @returns разобранная ссылка.
 */
function parseRemoteUrl(rawUrl: string): URL {
  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    throw createBadRequest('Некорректная ссылка на изображение');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw createBadRequest('Ссылка на изображение должна начинаться с http');
  }

  if (url.port || url.username || url.password) {
    throw createBadRequest('Изображение по этой ссылке недоступно');
  }

  // Буквальный IP соединение не разрешает через lookup — проверяем сразу.
  const hostname = url.hostname.replace(/^\[|\]$/g, '');

  if (isIP(hostname) && isBlockedAddress(hostname)) {
    throw createBadRequest('Изображение по этой ссылке недоступно');
  }

  return url;
}

/**
 * Один GET-запрос без автоматических перенаправлений.
 *
 * @param url проверенная ссылка.
 * @returns ответ сервера.
 */
function request(url: URL): Promise<IncomingMessage> {
  const client = url.protocol === 'https:' ? https : http;

  return new Promise((resolve, reject) => {
    const outgoing = client.get(
      url,
      {
        lookup: safeLookup,
        timeout: REMOTE_IMAGE_TIMEOUT,
        headers: {
          'accept': 'image/webp,image/png,image/jpeg,image/*;q=0.8',
          'user-agent': 'Mozilla/5.0 (compatible; TTG-Club image fetcher)',
        },
      },
      resolve,
    );

    outgoing.on('timeout', () => {
      outgoing.destroy(new Error('Превышено время ожидания'));
    });

    outgoing.on('error', reject);
  });
}

/**
 * Тело ответа с ограничением веса: тяжёлый файл обрываем, не дочитывая.
 *
 * @param response ответ сервера.
 * @returns содержимое файла.
 */
function readLimitedBody(response: IncomingMessage): Promise<Buffer> {
  const declaredLength = Number(response.headers['content-length']);

  if (
    Number.isFinite(declaredLength)
    && declaredLength > IMAGE_UPLOAD_MAX_WEIGHT
  ) {
    response.destroy();

    return Promise.reject(
      createBadRequest(
        `Размер изображения не должен превышать ${bytes(IMAGE_UPLOAD_MAX_WEIGHT)}`,
      ),
    );
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    let received = 0;

    response.on('data', (chunk: Buffer) => {
      received += chunk.length;

      if (received > IMAGE_UPLOAD_MAX_WEIGHT) {
        response.destroy();

        reject(
          createBadRequest(
            `Размер изображения не должен превышать ${bytes(IMAGE_UPLOAD_MAX_WEIGHT)}`,
          ),
        );

        return;
      }

      chunks.push(chunk);
    });

    response.on('end', () => resolve(Buffer.concat(chunks)));
    response.on('error', reject);
  });
}

/**
 * Ответ на ссылку с ручным проходом перенаправлений: каждая новая ссылка
 * проверяется так же, как исходная.
 *
 * @param url проверенная ссылка.
 * @returns итоговый ответ и его ссылка.
 */
async function requestFollowingRedirects(
  url: URL,
): Promise<{ response: IncomingMessage; url: URL }> {
  let currentUrl = url;

  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
    const response = await request(currentUrl);
    const status = response.statusCode ?? 0;
    const location = response.headers.location;

    if (!REDIRECT_STATUSES.has(status) || !location) {
      return { response, url: currentUrl };
    }

    response.resume();

    currentUrl = parseRemoteUrl(new URL(location, currentUrl).toString());
  }

  throw createBadRequest('Слишком много перенаправлений по ссылке');
}

/**
 * Имя файла из ссылки с расширением настоящего формата.
 *
 * @param url итоговая ссылка.
 * @param format формат по содержимому.
 * @returns имя файла.
 */
function getRemoteFilename(url: URL, format: string): string {
  let basename = '';

  try {
    basename = path.posix.parse(decodeURIComponent(url.pathname)).name;
  } catch {
    basename = '';
  }

  return `${basename.trim() || 'image'}.${format === 'jpeg' ? 'jpg' : format}`;
}

/**
 * Скачивание картинки по ссылке с чужого сайта. Нужна, когда пользователь
 * перетаскивает картинку со стороннего сайта или вставляет ссылку на неё:
 * браузер такой файл сам не прочитает из-за CORS.
 *
 * @param rawUrl ссылка на картинку.
 * @returns файл картинки.
 */
export async function fetchRemoteImage(rawUrl: string): Promise<RemoteImage> {
  let result: { response: IncomingMessage; url: URL };

  try {
    result = await requestFollowingRedirects(parseRemoteUrl(rawUrl));
  } catch (error) {
    if (error instanceof H3Error) {
      throw error;
    }

    consola.warn(error);

    throw createBadRequest('Не удалось скачать изображение по ссылке');
  }

  const { response, url } = result;

  if (response.statusCode !== StatusCodes.OK) {
    response.resume();

    throw createBadRequest('Не удалось скачать изображение по ссылке');
  }

  const data = await readLimitedBody(response);

  let format: string | undefined;

  try {
    ({ format } = await sharp(data).metadata());
  } catch {
    format = undefined;
  }

  const type = format ? REMOTE_IMAGE_FORMATS.get(format) : undefined;

  if (!format || !type) {
    throw createBadRequest('Недопустимый формат изображения');
  }

  return {
    filename: getRemoteFilename(url, format),
    type,
    data,
  };
}
