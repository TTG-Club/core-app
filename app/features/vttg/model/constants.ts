import type { ButtonProps } from '@nuxt/ui';

import type {
  FeatureItem,
  VttgBuildDescriptor,
  VttgBuildGroup,
  VttgBuildRowSize,
  VttgBuildRowSizeClasses,
  VttgHeading,
  VttgHeroFact,
  VttgHighlight,
} from './types';

export const VTTG_SEO = {
  title: 'Virtual TTG Club — Виртуальный стол для D&D 5e',
  description:
    'VTTG — онлайн-платформа для игры в D&D 5e. Карты, броски кубиков, интеграция с ttg.club.',
  // Картинка страницы для поисковиков и соцсетей. Без неё Google сам брал
  // первую крупную картинку из разметки — фон первого экрана.
  image: {
    url: '/favicons/512x512.png',
    size: 512,
    alt: 'Логотип TTG Club',
  },
} as const;

/** Эндпоинт сборок VTTG (версия, вес и ссылки по каждой платформе). */
export const VTTG_BUILDS_API_PATH = '/api/vttg/builds';

/** Ключ useAsyncData сборок — общий, чтобы запрос ушёл один на страницу. */
export const VTTG_BUILDS_DATA_KEY = 'vttg-builds';

/**
 * Куда сайт сообщает о скачивании сборки. Файл отдаёт хранилище напрямую,
 * поэтому скачивание видно только по нажатию кнопки — его и считаем.
 */
export const VTTG_DOWNLOAD_STATS_API_PATH = '/api/v2/online/downloads';

/** Под каким именем приложение учитывается в статистике скачиваний. */
export const VTTG_DOWNLOAD_STATS_APP = 'vttg';

/** Тексты блока загрузок: подписи состояний и кнопки повтора запроса. */
export const VTTG_BUILDS_TEXT = {
  comingSoon: 'Скоро',
  loadError: 'Не удалось получить список сборок.',
  retry: 'Повторить',
} as const;

/** Вид строки сборки: плотная — в кабинете, крупная — на лендинге. */
export const VTTG_BUILD_ROW_SIZES: Record<
  VttgBuildRowSize,
  VttgBuildRowSizeClasses
> = {
  compact: {
    root: 'gap-x-3 gap-y-2 rounded-md px-3 py-2',
    icon: 'size-4',
    name: 'text-sm',
    summary: 'truncate text-xs',
    skeleton: 'h-6 w-24',
    button: 'xs',
  },
  regular: {
    root: 'gap-x-4 gap-y-3 rounded-xl px-4 py-3.5',
    icon: 'size-6',
    name: 'text-base font-medium',
    summary: 'text-sm',
    skeleton: 'h-8 w-28',
    button: 'md',
  },
};

/** Рамка и фон строки сборки: под систему посетителя и обычной. */
export const VTTG_BUILD_ROW_TONES = {
  detected: 'border-primary/50 bg-primary/5',
  regular: 'border-default',
} as const;

/** Класс приглушённой строки: сборки этой платформы в канале ещё нет. */
export const VTTG_BUILD_ROW_DIMMED_CLASS = 'opacity-70';

/** Группы блока загрузок в порядке отображения. */
export const VTTG_BUILD_GROUPS: VttgBuildGroup[] = [
  {
    id: 'desktop',
    label: 'Приложение на компьютер',
    hint: 'Ставится Мастеру, игроки заходят по ссылке в браузере.',
  },
  {
    id: 'server',
    label: 'Сервер для постоянной игры',
    hint: 'Работает без Мастера за компьютером — на VDS или в контейнере.',
  },
];

/**
 * Сборки VTTG в порядке отображения. Здесь только название и иконка: готова ли
 * сборка и какой у неё версии — каждый раз решает канал обновлений, поэтому
 * платформа зажигается сама, как только CI зальёт её манифест.
 */
export const VTTG_BUILDS: VttgBuildDescriptor[] = [
  {
    id: 'windows-x64',
    group: 'desktop',
    name: 'Windows',
    icon: 'tabler:brand-windows',
  },
  {
    id: 'mac-arm64',
    group: 'desktop',
    name: 'macOS (Apple Silicon)',
    icon: 'tabler:brand-apple',
  },
  {
    id: 'linux-x64',
    group: 'desktop',
    name: 'Linux x64',
    icon: 'tabler:brand-ubuntu',
  },
  {
    id: 'linux-arm64',
    group: 'desktop',
    name: 'Linux ARM64',
    icon: 'tabler:brand-ubuntu',
  },
  {
    id: 'server-linux-x64',
    group: 'server',
    name: 'Linux x64',
    icon: 'tabler:server',
  },
  {
    id: 'server-linux-arm64',
    group: 'server',
    name: 'Linux ARM64',
    icon: 'tabler:server',
  },
  {
    id: 'docker',
    group: 'server',
    name: 'Docker',
    icon: 'tabler:brand-docker',
  },
];

/** Фон первого экрана страницы подписки. */
export const VTTG_HERO_BACKGROUND = '/s3/vttgw/main-bg.webp';

/** Арт первого экрана лендинга: стол Мастера со светящимся подземельем. */
export const VTTG_HERO_ART = '/img/vttg/hero.webp';

/** Арт блока загрузок: партия у стола с иллюзией. */
export const VTTG_DOWNLOAD_ART = '/img/vttg/party.webp';

export const VTTG_HERO_CONTENT = {
  titleLead: 'Virtual',
  titleAccent: 'TTG Club',
  descriptionLead: 'Полноценный виртуальный стол для D&D 5e.',
  descriptionTrail: 'Карты, кубики, персонажи — всё в одном месте.',
} as const;

/** Адрес демо-стола. */
export const VTTG_DEMO_URL = 'http://demo.ttg.club:30000/play';

/** Значок демо-стола — у кнопки первого экрана и ссылки под сборками. */
export const VTTG_DEMO_ICON = 'tabler:player-play';

/** Якорь блока загрузок — к нему ведёт кнопка «Скачать» первого экрана. */
export const VTTG_DOWNLOAD_SECTION_ID = 'download';

/** Кнопка первого экрана: прокручивает страницу к блоку загрузок. */
export const VTTG_HERO_DOWNLOAD_BUTTON: ButtonProps = {
  label: 'Скачать',
  icon: 'tabler:download',
  size: 'xl',
  color: 'primary',
};

/** Кнопка первого экрана: демо-стол открывается в новой вкладке. */
export const VTTG_HERO_DEMO_LINK: ButtonProps = {
  label: 'Попробовать демо',
  icon: VTTG_DEMO_ICON,
  size: 'xl',
  color: 'neutral',
  variant: 'subtle',
  to: VTTG_DEMO_URL,
  target: '_blank',
};

/** Короткие факты под кнопками первого экрана. */
export const VTTG_HERO_FACTS: VttgHeroFact[] = [
  {
    icon: 'tabler:gift',
    label: 'Бесплатно, без ограничений на число игроков',
  },
  {
    icon: 'tabler:browser',
    label: 'Игрокам нужен только браузер',
  },
  {
    icon: 'tabler:devices',
    label: 'Windows, macOS и Linux',
  },
];

export const VTTG_DOWNLOAD_HEADING: VttgHeading = {
  title: 'Скачать Virtual TTG Club',
  subtitle:
    'Приложение бесплатное. Ставит его только Мастер — игроки заходят по ссылке в браузере.',
};

/** Тексты блока загрузок на лендинге. */
export const VTTG_DOWNLOAD_TEXT = {
  recommendedTitlePrefix: 'Virtual TTG Club для',
  detectedBadge: 'Ваша система',
  unknownTitle: 'Выберите сборку для своей системы',
  unknownIcon: 'tabler:device-desktop-down',
  unknownDescription:
    'Приложение Мастера работает на компьютере: Windows, macOS или Linux. Все сборки — в списке ниже.',
  comingSoonDescription:
    'Сборка для этой системы скоро появится. А пока можно открыть демо-стол в браузере.',
} as const;

export const FEATURE_ITEMS: FeatureItem[] = [
  {
    badge: 'Мощно',
    badgeVariant: 'new',
    title: 'Редактор стен',
    description:
      'Удобный инструмент для создания геометрии комнат, настройки дверей и невидимых препятствий.',
    img: '/s3/vttgw/blocks/walls.webm',
    icon: 'tabler:wall',
  },
  {
    badge: 'Атмосферно',
    badgeVariant: 'new',
    title: 'Система освещения',
    description:
      'Динамические источники света, направленное освещение и учёт радиуса видимости.',
    img: '/s3/vttgw/blocks/lighting.webm',
    icon: 'tabler:bulb',
  },
  {
    badge: 'Тактика',
    badgeVariant: 'new',
    title: 'Туман войны',
    description:
      'Автоматическое скрытие неизведанных областей. Игроки видят только то, что видят их персонажи.',
    img: '/s3/vttgw/blocks/fog.webm',
    icon: 'tabler:cloud-fog',
  },
  {
    badge: 'Удобно',
    badgeVariant: 'new',
    title: 'Токены',
    description:
      'Свободное размещение, масштабирование, привязка к сетке, статусы и отслеживание Хитов.',
    img: '/s3/vttgw/blocks/tokens.webm',
    icon: 'tabler:chess-knight',
  },
  {
    badge: 'Синхронизация',
    badgeVariant: 'new',
    title: 'Лист персонажа',
    description:
      'Полная интеграция с базой ttg.club, автоматический подсчет характеристик и броски навыков.',
    img: '/s3/vttgw/blocks/list.webm',
    icon: 'tabler:clipboard-list',
  },
  {
    badge: 'Автоматизация',
    badgeVariant: 'new',
    title: 'Трекер инициативы',
    description:
      'Удобное отслеживание ходов, передача инициативы, начало и конец боя.',
    img: '/s3/vttgw/blocks/tracker.webm',
    icon: 'tabler:list-numbers',
  },
  {
    badge: 'Рандом',
    badgeVariant: 'new',
    title: 'Кубики',
    description:
      '3D-кубики с физикой, история бросков, скрытые броски Мастера и поддержка сложных формул.',
    img: '/s3/vttgw/blocks/dice.webm',
    icon: 'tabler:dice-5',
  },
  {
    badge: 'Масштаб',
    badgeVariant: 'new',
    title: 'Карта и сцены',
    description:
      'Бесшовный переход между локациями, поддержка анимации, слоев и видео-фонов.',
    img: '/s3/vttgw/blocks/scenes.webm',
    icon: 'tabler:map-2',
  },
  {
    badge: 'Погружение',
    badgeVariant: 'new',
    title: 'Система эффектов',
    description:
      'Временные модификаторы характеристик без перезаписи базы. Накладывайте состояния, ауры и бонусы экипировки.',
    img: '/s3/vttgw/blocks/effects.webm',
    icon: 'tabler:wand',
  },
];

export const VTTG_FEATURES_HEADING: VttgHeading = {
  title: 'Богатый инструментарий',
  subtitle: 'Созданный для Мастеров, которые ценят своё время',
};

export const VTTG_FEATURES_MORE: VttgHighlight = {
  icon: 'tabler:apps',
  title: 'И многое другое',
  description:
    'Система плейлистов, готовая система пресетов звуковых эффектов, система освещения, система заклинаний, автоматизация и многое другое.',
};

/** Ключ данных настройки продажи подписки — общий у кнопки покупки и админки. */
export const SUBSCRIPTION_SALES_DATA_KEY = 'subscription-sales';
