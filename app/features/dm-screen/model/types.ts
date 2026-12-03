import type { SheetKeySource } from '~character-sheet/model';

import type {
  ScreenLinkColor,
  ScreenLinkStyle,
  ScreenPickerPlacement,
  ScreenSide,
} from './schemas';

/**
 * Точка в px: на бесконечном поле ширмы (место окон) либо на холсте — его
 * видимой части, от её левого верхнего угла.
 */
export interface ScreenPoint {
  x: number;
  y: number;
}

/** Размер окна или холста, px. */
export interface ScreenSize {
  width: number;
  height: number;
}

/** Прямоугольник на холсте, px. */
export interface ScreenRect extends ScreenPoint, ScreenSize {}

/** Прямоугольник окна вместе с его идентификатором. */
export interface ScreenTile extends ScreenRect {
  id: string;
}

/**
 * Сетка окон: сколько в ней колонок и рядов. Тем же видом записана клетка
 * поля выбора сетки — её колонка и ряд, считая с единицы.
 */
export interface ScreenGrid {
  columns: number;
  rows: number;
}

/** Направление по одной оси: `-1` — к началу, `1` — к концу, `0` — нет. */
export type ScreenDirection = -1 | 0 | 1;

/** За какие стороны окна тянут, меняя его размер. */
export interface ScreenResizeEdges {
  horizontal: ScreenDirection;
  vertical: ScreenDirection;
}

/** Ручка растягивания окна: сторона или угол. */
export interface ScreenResizeHandle {
  key: string;
  edges: ScreenResizeEdges;
  /** Классы места, размера и курсора ручки. */
  class: string;
}

/** Место в раскладке: доли холста от 0 до 1. */
export interface ScreenLayoutZone {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Раскладка окон: на какие места делится холст. */
export interface ScreenLayout {
  key: string;
  zones: ReadonlyArray<ScreenLayoutZone>;
}

/** Место раскладки, которое займёт окно, если его отпустить. */
export interface ScreenLayoutTarget {
  layout: ScreenLayout;
  zoneIndex: number;
}

/** Общая граница соседних окон: за неё тянут, меняя оба размера разом. */
export interface ScreenSplitter {
  key: string;
  /** Граница вертикальная: окна стоят слева и справа от неё. */
  isVertical: boolean;
  /** Где начинается промежуток между окнами вдоль оси движения, px. */
  position: number;
  /** Начало границы поперёк оси движения, px. */
  from: number;
  /** Конец границы поперёк оси движения, px. */
  to: number;
  /** Окна перед границей: слева или сверху. */
  beforeIds: ReadonlyArray<string>;
  /** Окна за границей: справа или снизу. */
  afterIds: ReadonlyArray<string>;
}

/** Лист персонажа в списке «Персонаж»: его можно поставить на ширму. */
export interface ScreenSheetOption {
  /** Путь окна: адрес страницы листа на сайте. */
  path: string;
  /** Свой лист или чужой, доступный по ссылке. */
  source: SheetKeySource;
  name: string;
  /** Классы с уровнями и вид. */
  subtitle: string;
  /** Портрет персонажа; без него — значок. */
  avatarUrl?: string;
}

/** Просьба положить на ширму запись сайта или заметку. */
export interface ScreenWindowRequest {
  /** Адрес записи на сайте (`/spells/fireball`) или путь заметки. */
  path: string;
  /** Название в шапке окна. */
  title: string;
  /** Точка на холсте, рядом с которой встаёт окно; без неё — по центру. */
  origin?: ScreenPoint;
  /** Желаемый размер окна; без него — обычный. */
  size?: ScreenSize;
}

/** Раздел сайта, чьи записи открываются в окнах ширмы. */
export interface ScreenSection {
  /** Первый сегмент адреса записей раздела: `spells` у `/spells/fireball`. */
  path: string;
  /** Название раздела: подпись записи в поиске ширмы. */
  label: string;
  /** Откуда грузится запись; к адресу добавляется её `url`. */
  apiPath: string;
  /** Начало ключа кеша записи — то же, что у дровера раздела. */
  cacheKey: string;
  /** Иконка раздела, как в меню сайта. */
  icon: string;
  /** Имя пропа, в котором карточка раздела принимает запись. */
  bodyProp: string;
}

/**
 * Чем кончилась просьба положить запись на ширму: появилось новое окно,
 * запись уже была на ширме или окон слишком много.
 */
export type ScreenAddOutcome = 'added' | 'existing' | 'rejected';

/** Найденная поиском запись, которую ширма умеет показать. */
export interface ScreenSearchEntry {
  /** Адрес записи на сайте. */
  path: string;
  name: string;
  englishName?: string;
  sectionLabel: string;
  icon: string;
}

/** Запись сайта, разобранная по адресу: её раздел и `url` в нём. */
export interface ScreenEntryLocation {
  section: ScreenSection;
  url: string;
}

/** Вариант настройки панели раскладок в меню ширмы. */
export interface ScreenPickerOption {
  /** Где панель показывается при этом выборе. */
  placement: ScreenPickerPlacement;
  label: string;
  icon: string;
}

/** Конец линии соединения: окно или область и её сторона. */
export interface ScreenLinkEnd {
  /** Идентификатор окна или области. */
  id: string;
  side: ScreenSide;
}

/** Соединение: линия между сторонами двух окон или областей. */
export interface ScreenLink {
  id: string;
  from: ScreenLinkEnd;
  to: ScreenLinkEnd;
  style: ScreenLinkStyle;
  color: ScreenLinkColor;
}

/** Что меняют во внешности линии: стиль, цвет или оба сразу. */
export interface ScreenLinkLook {
  style?: ScreenLinkStyle;
  color?: ScreenLinkColor;
}

/** Точка крепления линии: середина стороны окна или области. */
export interface ScreenAnchor extends ScreenLinkEnd {
  /** Где точка стоит на поле. */
  point: ScreenPoint;
}

/**
 * Конец кривой: точка на поле и сторона, из которой линия выходит. Без
 * стороны конец свободный — его тянут, и он просто идёт за указателем.
 */
export interface ScreenCurveEnd {
  point: ScreenPoint;
  side?: ScreenSide;
}

/** Оба конца линии на поле. */
export interface ScreenLinkEnds {
  from: ScreenCurveEnd;
  to: ScreenCurveEnd;
}

/** Какой из концов линии: начало или тот, куда она приходит. */
export type ScreenLinkEndName = 'from' | 'to';

/** Конец линии переставляют: какой и где сейчас указатель на поле. */
export interface ScreenLinkReroute {
  linkId: string;
  endName: ScreenLinkEndName;
  pointer: ScreenPoint;
}

/** Точка крепления на холсте: где её рисовать и как она выглядит. */
export interface ScreenAnchorDot {
  key: string;
  anchor: ScreenAnchor;
  style: Record<'left' | 'top', string>;
  /** Класс вида: обычная точка или та, на которую линия сейчас сядет. */
  stateClass: string;
}

/**
 * Опора всплывающего окна без своего элемента на странице: окно спрашивает
 * у неё, где встать.
 */
export interface ScreenPointReference {
  getBoundingClientRect: () => DOMRect;
}

/** Обводка линии соединения для SVG. */
export interface ScreenLinkStroke {
  /** Толщина линии на поле. */
  width: number;
  /** Толщина подсветки под выделенной линией. */
  selectedWidth: number;
  /** Длина усов стрелки на конце линии. */
  arrowSize: number;
  /** Толщина невидимой полосы вокруг линии: по ней линию ловит указатель. */
  hitWidth: number;
  /** Длины штрихов и промежутков через пробел; у сплошной линии — пусто. */
  dashes: string;
}

/** Вариант стиля линии в окне её настройки. */
export interface ScreenLinkStyleOption {
  style: ScreenLinkStyle;
  label: string;
  icon: string;
}

/** Вариант цвета линии в окне её настройки. */
export interface ScreenLinkColorOption {
  color: ScreenLinkColor;
  label: string;
  /** Класс заливки кружка-образца. */
  swatchClass: string;
}
