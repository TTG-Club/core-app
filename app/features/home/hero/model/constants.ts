import type {
  HomeMapFestiveStar,
  HomeMapFestiveTree,
  HomeMapPlacement,
  HomeMapPoint,
  HomeMapRange,
  HomeMapSize,
} from './types';

/** Первая строка заголовка главной — светлая, несёт суть проекта */
export const HOME_HERO_TITLE = 'Справочник и инструменты D&D 2024';

/** Вторая строка заголовка — приглушённая, про происхождение проекта */
export const HOME_HERO_SUBTITLE = 'Создан сообществом — для сообщества';

/** Роут настройки фона шапки: своя картинка или видео вместо карты */
export const HOME_HERO_API_URL = '/api/home/hero';

/** Ключ `useAsyncData` настройки фона — общий у шапки и админки */
export const HOME_HERO_DATA_KEY = 'home-hero-settings';

/**
 * Месяцы зимней карты в шапке (номера `Date#getMonth`: декабрь, январь,
 * февраль). В эти месяцы деревня под снегом — `hero-map-ТЕМА-winter.webp`
 */
export const HOME_HERO_WINTER_MONTHS: ReadonlySet<number> = new Set([11, 0, 1]);

/** Ключ `useState` сезона карты: сервер решает, клиент берёт его ответ */
export const HOME_HERO_WINTER_STATE_KEY = 'home-hero-winter';

/**
 * Наряженные ёлки зимней карты: слева у домов и справа за рекой, под дорогой. Сами ёлки
 * нарисованы в `hero-map-ТЕМА-winter.svg` (генератор берёт те же центры и
 * радиусы), а огоньки и звезда горят над картой отдельным слоем —
 * не бледнеют вместе с ней
 */
export const HOME_HERO_FESTIVE_TREES: ReadonlyArray<HomeMapFestiveTree> = [
  { x: 470, y: 378, radius: 52 },
  { x: 2962, y: 592, radius: 58 },
];

/**
 * Красный огонёк. Он же запасной цвет на случай, если номер цвета выйдет за
 * список (на деле номер берётся по модулю длины списка)
 */
export const HOME_HERO_FESTIVE_LIGHT_FALLBACK_COLOR = 'oklch(0.7 0.21 27)';

/** Цвета огоньков: красный, золотой, синий, зелёный, розовый */
export const HOME_HERO_FESTIVE_LIGHT_COLORS: ReadonlyArray<string> = [
  HOME_HERO_FESTIVE_LIGHT_FALLBACK_COLOR,
  'oklch(0.87 0.16 88)',
  'oklch(0.72 0.15 250)',
  'oklch(0.8 0.19 148)',
  'oklch(0.74 0.17 345)',
];

/**
 * Огоньков на одной ёлке. Каждый мигает своим слоем, поэтому их немного:
 * слои крошечные, но всё же слои
 */
export const HOME_HERO_FESTIVE_LIGHTS_PER_TREE = 14;

/** Период мигания огонька, секунды: у каждого свой в этих пределах */
export const HOME_HERO_FESTIVE_LIGHT_DURATION: HomeMapRange = {
  min: 3,
  max: 6,
};

/**
 * Где на кроне стоят огоньки, доли радиуса: у самой макушки — звезда, за
 * краем — уже не ёлка
 */
export const HOME_HERO_FESTIVE_LIGHT_SPREAD: HomeMapRange = {
  min: 0.3,
  max: 0.88,
};

/** Огоньки не ближе этой доли радиуса друг к другу — не слипаются в кучки */
export const HOME_HERO_FESTIVE_LIGHT_SPACING = 0.26;

/** Попыток найти место огоньку, прежде чем сдаться */
export const HOME_HERO_FESTIVE_LIGHT_ATTEMPTS = 400;

/** Свечение огонька и его яркое ядро, доли радиуса кроны */
export const HOME_HERO_FESTIVE_LIGHT_GLOW_RATIO = 0.18;

export const HOME_HERO_FESTIVE_LIGHT_CORE_RATIO = 0.065;

/** Слой ёлки шире кроны: свечение огоньков выходит за лапы */
export const HOME_HERO_FESTIVE_TREE_BOX_RATIO = 1.4;

/**
 * Множитель зерна узора огоньков: из центра ёлки получается своё зерно, и у
 * двух ёлок узоры разные (простое число — зёрна не совпадают)
 */
export const HOME_HERO_FESTIVE_SEED_MULTIPLIER = 7919;

/** Знаков после запятой: у координат огоньков и у их ритма (секунды) */
export const HOME_HERO_FESTIVE_COORDINATE_DIGITS = 1;

export const HOME_HERO_FESTIVE_TIMING_DIGITS = 2;

/** Знаков после запятой у процентов положения слоёв */
export const HOME_HERO_FESTIVE_PERCENT_DIGITS = 3;

/** Целое в процентах: доля 1 — это 100% */
export const HOME_HERO_PERCENT_SCALE = 100;

/** Звезда на макушке: пять лучей, золото с тёмной обводкой */
export const HOME_HERO_FESTIVE_STAR: HomeMapFestiveStar = {
  outerRatio: 0.2,
  innerRatio: 0.45,
  haloRatio: 0.36,
  fill: 'oklch(0.88 0.15 88)',
  stroke: 'oklch(0.55 0.1 70)',
};

/** Лучей у звезды */
export const HOME_HERO_FESTIVE_STAR_RAYS = 5;

/* --- Живой фон карты ---------------------------------------------------- */

/**
 * Когда на карте шапки едет повозка и дымят трубы: устройство с мышью и без
 * системной просьбы «меньше движения». На телефонах и планшетах живого фона
 * нет — там он греет слабую графику и садит батарею.
 */
export const HOME_HERO_MOTION_QUERY =
  '(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)';

/**
 * Ключ localStorage: посетитель выключил повозку и дым кнопкой в углу шапки.
 * По умолчанию живой фон включён.
 */
export const HOME_HERO_MOTION_STORAGE_KEY = 'home:hero-motion';

/**
 * Ключ выбора «живой фон в режиме производительности»: там фон по умолчанию
 * стоит, а включённый кнопкой — остаётся включённым. Свой ключ нужен потому,
 * что обычный хранит «включено» у всех, кто кнопку не трогал.
 */
export const HOME_HERO_MOTION_PERFORMANCE_STORAGE_KEY =
  'home:hero-motion-performance';

export const HOME_HERO_MOTION_PLAY_ICON = 'tabler:player-play-filled';

export const HOME_HERO_MOTION_PAUSE_ICON = 'tabler:player-pause-filled';

export const HOME_HERO_MOTION_PLAY_LABEL = 'Запустить анимацию фона';

export const HOME_HERO_MOTION_PAUSE_LABEL = 'Остановить анимацию фона';

/** Холст карты — `viewBox` рисунков `public/img/home/hero-map-*.svg` */
export const HOME_HERO_MAP_VIEWBOX: HomeMapPoint & HomeMapSize = {
  x: 0,
  y: -100,
  width: 3200,
  height: 1100,
};

/** Дорога повозки: идёт между колеями, начало и конец скрыты за холстом */
export const HOME_HERO_WAGON_ROUTE =
  'M-130 504C120 495 350 470 550 475S800 494 930 487S1160 466 1300 471S1510 487 1630 484S1900 459 2010 462S2200 473 2330 470S2530 467 2660 469S2920 499 3080 494S3260 490 3330 486';

/**
 * Шаг ключевых кадров вдоль дороги, единицы карты. Между кадрами фигура идёт
 * по прямой, а на таком шаге хорда от кривой дороги не отходит и на пиксель.
 */
export const HOME_HERO_ROUTE_SAMPLE_STEP = 20;

/** Один проезд повозки по дороге, мс */
export const HOME_HERO_WAGON_LAP = 65_000;

/** Лошадь опережает телегу на длину упряжи, единицы карты */
export const HOME_HERO_HORSE_LEAD = 74;

/** Телега: слой с запасом под оглобли и обводку */
export const HOME_HERO_WAGON_SIZE: HomeMapSize = { width: 132, height: 52 };

export const HOME_HERO_HORSE_SIZE: HomeMapSize = { width: 72, height: 24 };

/** Где телега стоит, пока анимация выключена, — там же, где на исходной карте */
export const HOME_HERO_WAGON_PARKING: HomeMapPlacement = {
  x: 1150,
  y: 486,
  angle: -4,
};

export const HOME_HERO_HORSE_PARKING: HomeMapPlacement = {
  x: 1223.82,
  y: 480.84,
  angle: -4,
};

/** Устья труб в координатах карты: ветер не зависит от поворота крыши */
export const HOME_HERO_CHIMNEYS: Array<HomeMapPoint> = [
  { x: 349.36, y: 249.57 },
  { x: 2781.95, y: 329.98 },
  { x: 2688, y: 732 },
];

/** Клуб дыма: слой с запасом под сдвиг формы от устья трубы */
export const HOME_HERO_SMOKE_PUFF_SIZE: HomeMapSize = { width: 40, height: 40 };

/** Клубов на трубу: они идут друг за другом со сдвигом в треть цикла */
export const HOME_HERO_SMOKE_PUFFS_PER_CHIMNEY = 3;
