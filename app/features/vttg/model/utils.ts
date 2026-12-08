import type { ButtonProps } from '@nuxt/ui';

import type {
  VttgBuild,
  VttgBuildFile,
  VttgBuildId,
  VttgDocsHeading,
} from '#shared/types';

import type {
  VttgBuildGroupRows,
  VttgBuildRow,
  VttgDownloadPanel,
  VttgFaqGroup,
  VttgFaqLink,
  VttgSubscriptionLimitValue,
} from './types';

import {
  VTTG_BUILD_GROUPS,
  VTTG_BUILDS,
  VTTG_DOWNLOAD_TEXT,
} from './constants';
import {
  VTTG_FAQ_EXTERNAL_LINK_REL,
  VTTG_FAQ_EXTERNAL_LINK_TARGET,
  VTTG_FAQ_GROUP_HEADING_DEPTH,
  VTTG_FAQ_LINK_BUTTON,
} from './faq';
import { VTTG_SUBSCRIPTION_LIMIT_LABELS } from './subscription';

/** Подписи форматов файлов — как их называют сами платформы. */
const BUILD_FORMAT_LABELS: Record<string, string> = {
  'exe': 'Установщик',
  'dmg': 'Образ DMG',
  'appimage': 'AppImage',
  'deb': 'Пакет DEB',
  'tar.gz': 'Архив',
};

/** Единицы размера файла: индекс совпадает со степенью 1024. */
const FILE_SIZE_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

/**
 * Человекочитаемый размер файла на русском — например `1,1 ГБ`.
 * Единицы даёт Intl, поэтому подписи локализованные, а не английские `GB`.
 *
 * @param size размер в байтах.
 * @returns размер с единицей измерения или пустая строка, если размер неизвестен.
 */
function formatFileSize(size: number): string {
  if (!Number.isFinite(size) || size <= 0) {
    return '';
  }

  const power = Math.max(
    0,
    Math.min(
      Math.floor(Math.log(size) / Math.log(1024)),
      FILE_SIZE_UNITS.length - 1,
    ),
  );

  const unit = FILE_SIZE_UNITS[power] ?? 'byte';

  return new Intl.NumberFormat('ru', {
    style: 'unit',
    unit,
    unitDisplay: 'short',
    // Десятые нужны только крупным единицам: «1,1 ГБ» полезно, «512,3 Б» — шум.
    maximumFractionDigits: power > 1 ? 1 : 0,
  }).format(size / 1024 ** power);
}

/**
 * Подпись сборки для интерфейса — `Версия 0.9.273 · 219,3 МБ`. Версия у каждой
 * платформы своя, поэтому подпись собирается по конкретной сборке. Вес
 * показываем только если он есть в манифесте: перед скачиванием это важнее,
 * чем дата релиза; когда файлов несколько — вес уходит на кнопки.
 *
 * @param build сборка из канала обновлений.
 * @returns подпись или `null`, если сборки в канале ещё нет.
 */
function formatBuildSummary(build: VttgBuild | undefined): string | null {
  if (!build?.version) {
    return null;
  }

  const version = `Версия ${build.version}`;
  const single = build.files.length === 1 ? build.files[0] : undefined;
  const size = single?.size ? formatFileSize(single.size) : '';

  return size ? `${version} · ${size}` : version;
}

/**
 * Подпись кнопки файла. Когда файл у сборки один, кнопка просто зовёт скачать;
 * когда их несколько (у Linux — AppImage и deb), кнопка называет формат, иначе
 * их не различить.
 *
 * @param file файл сборки.
 * @param isSingle единственный ли он у сборки.
 */
function formatBuildFileLabel(file: VttgBuildFile, isSingle: boolean): string {
  if (isSingle) {
    return 'Скачать';
  }

  return BUILD_FORMAT_LABELS[file.format.toLowerCase()] ?? file.format;
}

/**
 * Название файла сборки для статистики: «Windows · Установщик», «Linux ARM64 ·
 * Пакет DEB». Неизвестная сборка или формат подписываются как пришли.
 *
 * @param buildId идентификатор сборки.
 * @param format формат файла из манифеста.
 * @returns подпись файла.
 */
export function formatVttgBuildFileName(
  buildId: string,
  format: string,
): string {
  const buildName =
    VTTG_BUILDS.find((descriptor) => descriptor.id === buildId)?.name
    ?? buildId;

  const formatName = BUILD_FORMAT_LABELS[format.toLowerCase()] ?? format;

  return `${buildName} · ${formatName}`;
}

/** Телефоны и планшеты: приложение Мастера на них не ставится. */
const MOBILE_USER_AGENT_PATTERN = /android|iphone|ipad|ipod/i;

const WINDOWS_USER_AGENT_PATTERN = /windows/i;

const MAC_USER_AGENT_PATTERN = /macintosh|mac os x/i;

const LINUX_USER_AGENT_PATTERN = /linux|x11/i;

/** Процессор ARM в строке User-Agent — Linux-сборка для него своя. */
const ARM_USER_AGENT_PATTERN = /aarch64|arm64/i;

/**
 * Группы блока загрузок со строками сборок: описание платформы из кода сайта
 * плюс версия и файлы из канала обновлений.
 *
 * @param buildsById сборки из канала обновлений по идентификатору.
 * @param isLoading идёт ли загрузка — пока она идёт, пустые строки не приглушаются.
 * @param detectedBuildId сборка под систему посетителя — её строка помечается.
 * @returns группы в порядке отображения.
 */
export function getVttgBuildGroupRows(
  buildsById: ReadonlyMap<VttgBuildId, VttgBuild>,
  isLoading: boolean,
  detectedBuildId?: VttgBuildId,
): VttgBuildGroupRows[] {
  return VTTG_BUILD_GROUPS.map((buildGroup) => ({
    ...buildGroup,
    rows: VTTG_BUILDS.filter(
      (descriptor) => descriptor.group === buildGroup.id,
    ).map((descriptor) => {
      const build = buildsById.get(descriptor.id);
      const buildFiles = build?.files ?? [];
      const isSingleFile = buildFiles.length === 1;

      return {
        id: descriptor.id,
        name: descriptor.name,
        icon: descriptor.icon,
        summary: formatBuildSummary(build),
        isComingSoon: !buildFiles.length,
        isDimmed: !isLoading && !buildFiles.length,
        isDetected: descriptor.id === detectedBuildId,
        actions: buildFiles.map((buildFile) => ({
          fileName: buildFile.fileName,
          label: formatBuildFileLabel(buildFile, isSingleFile),
          size:
            !isSingleFile && buildFile.size
              ? formatFileSize(buildFile.size)
              : '',
          downloadUrl: buildFile.downloadUrl,
          buildId: descriptor.id,
          format: buildFile.format,
          version: build?.version ?? null,
        })),
      };
    }),
  }));
}

/**
 * Сборка приложения Мастера под систему посетителя — по строке User-Agent
 * браузера. Телефоны и планшеты сборки не получают: приложение ставится на
 * компьютер. Mac на Intel от Apple Silicon по этой строке не отличить, поэтому
 * любому Mac предлагается единственная сборка для macOS.
 *
 * @param userAgent строка User-Agent браузера.
 * @returns идентификатор сборки или `undefined`, если систему определить не удалось.
 */
export function detectVttgBuildId(userAgent: string): VttgBuildId | undefined {
  if (MOBILE_USER_AGENT_PATTERN.test(userAgent)) {
    return undefined;
  }

  if (WINDOWS_USER_AGENT_PATTERN.test(userAgent)) {
    return 'windows-x64';
  }

  if (MAC_USER_AGENT_PATTERN.test(userAgent)) {
    return 'mac-arm64';
  }

  if (LINUX_USER_AGENT_PATTERN.test(userAgent)) {
    return ARM_USER_AGENT_PATTERN.test(userAgent) ? 'linux-arm64' : 'linux-x64';
  }

  return undefined;
}

/**
 * Строка сборки под систему посетителя среди всех групп.
 *
 * @param buildGroups группы блока загрузок со строками.
 * @returns строка сборки или `undefined`, если система посетителя не определена.
 */
export function findVttgDetectedBuildRow(
  buildGroups: readonly VttgBuildGroupRows[],
): VttgBuildRow | undefined {
  return buildGroups
    .flatMap((buildGroup) => buildGroup.rows)
    .find((buildRow) => buildRow.isDetected);
}

/**
 * Панель над списком сборок на лендинге. Системе посетителя с готовой сборкой
 * она предлагает скачать её, системе без сборки — открыть демо-стол, а когда
 * система не определена — выбрать сборку в списке.
 *
 * @param detectedRow строка сборки под систему посетителя.
 * @returns заголовок, значок, пояснение и кнопки панели.
 */
export function getVttgDownloadPanel(
  detectedRow: VttgBuildRow | undefined,
): VttgDownloadPanel {
  if (!detectedRow) {
    return {
      title: VTTG_DOWNLOAD_TEXT.unknownTitle,
      icon: VTTG_DOWNLOAD_TEXT.unknownIcon,
      description: VTTG_DOWNLOAD_TEXT.unknownDescription,
      actions: [],
      hasActions: false,
      hasDemoLink: false,
    };
  }

  const title = `${VTTG_DOWNLOAD_TEXT.recommendedTitlePrefix} ${detectedRow.name}`;

  if (detectedRow.isComingSoon) {
    return {
      title,
      icon: detectedRow.icon,
      description: VTTG_DOWNLOAD_TEXT.comingSoonDescription,
      actions: [],
      hasActions: false,
      hasDemoLink: true,
    };
  }

  return {
    title,
    icon: detectedRow.icon,
    description: detectedRow.summary,
    actions: detectedRow.actions,
    hasActions: true,
    hasDemoLink: false,
  };
}

/**
 * Подпись значения лимита на карточке привилегии подписки: число как есть,
 * отсутствие возможности — «Нет».
 *
 * @param value значение лимита.
 * @returns текст для показа.
 */
export function formatSubscriptionLimitValue(
  value: VttgSubscriptionLimitValue,
): string {
  if (typeof value === 'number') {
    return String(value);
  }

  return VTTG_SUBSCRIPTION_LIMIT_LABELS.none;
}

/**
 * Кнопки ссылок под ответом: внешний адрес открывается в новой вкладке.
 *
 * @param faqLinks ссылки вопроса
 * @returns свойства кнопок `UButton`
 */
export function getVttgFaqLinkButtons(
  faqLinks: readonly VttgFaqLink[],
): Array<ButtonProps & { to: string }> {
  return faqLinks.map((faqLink) => ({
    ...VTTG_FAQ_LINK_BUTTON,
    label: faqLink.label,
    to: faqLink.to,
    ...(faqLink.isExternal
      ? {
          target: VTTG_FAQ_EXTERNAL_LINK_TARGET,
          rel: VTTG_FAQ_EXTERNAL_LINK_REL,
        }
      : {}),
  }));
}

/**
 * Пункты оглавления страницы частых вопросов — по одному на раздел.
 *
 * @param faqGroups разделы страницы
 * @returns заголовки в формате оглавления документации
 */
export function getVttgFaqHeadings(
  faqGroups: readonly VttgFaqGroup[],
): VttgDocsHeading[] {
  return faqGroups.map((faqGroup) => ({
    id: faqGroup.id,
    text: faqGroup.title,
    depth: VTTG_FAQ_GROUP_HEADING_DEPTH,
  }));
}
