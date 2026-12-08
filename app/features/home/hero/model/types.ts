import type { CSSProperties } from 'vue';

/**
 * Повозка и дым на карте шапки:
 * - `static` — анимации нет вовсе (телефон, «меньше движения» или посетитель
 *   выключил её ещё до захода на страницу): повозка стоит, дыма нет;
 * - `running` — едет и дымит;
 * - `paused` — замерла на месте: выключена кнопкой или шапка за экраном.
 */
export type HomeHeroMotionState = 'static' | 'running' | 'paused';

/** Точка на карте деревни в шапке, в единицах карты */
export interface HomeMapPoint {
  x: number;
  y: number;
}

/** Размер фигуры на карте, в единицах карты */
export interface HomeMapSize {
  width: number;
  height: number;
}

/** Где стоит фигура на карте: точка привязки (центр фигуры) и поворот */
export type HomeMapPlacement = HomeMapPoint & {
  /** Поворот по часовой стрелке, градусы */
  angle: number;
};

/** Наряженная ёлка на зимней карте: центр и радиус кроны, единицы карты */
export type HomeMapFestiveTree = HomeMapPoint & {
  radius: number;
};

/** Огонёк на ёлке: точка от центра ёлки, цвет и свой ритм мигания */
export type HomeMapFestiveLight = HomeMapPoint & {
  color: string;
  /** Период мигания, секунды */
  duration: number;
  /** Сдвиг начала (отрицательный — огонёк уже «в пути»), секунды */
  delay: number;
};

/** Пределы величины: от и до */
export interface HomeMapRange {
  min: number;
  max: number;
}

/** Звезда на макушке ёлки: доли радиуса кроны и цвета */
export interface HomeMapFestiveStar {
  /** Концы лучей */
  outerRatio: number;
  /** Впадины между лучами — доля от концов */
  innerRatio: number;
  /** Свечение вокруг звезды */
  haloRatio: number;
  fill: string;
  stroke: string;
}

/** Огонёк, готовый к показу: свой слой с местом, размером и ритмом */
export interface HomeMapFestiveLightView {
  key: string;
  color: string;
  style: CSSProperties;
}

/** Ёлка, готовая к показу: слой над нарисованной ёлкой и всё, что в нём */
export interface HomeMapFestiveTreeView {
  key: string;
  style: CSSProperties;
  /** `viewBox` слоя ёлки: начало координат — в центре кроны */
  viewBox: string;
  starPath: string;
  starHaloRadius: number;
  lights: HomeMapFestiveLightView[];
  /** `viewBox` слоя огонька: огонёк в его центре */
  lightViewBox: string;
  lightGlowRadius: number;
  lightCoreRadius: number;
}
