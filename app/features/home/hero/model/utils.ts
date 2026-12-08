import type { CSSProperties } from 'vue';

import type {
  HomeMapFestiveLight,
  HomeMapFestiveTree,
  HomeMapFestiveTreeView,
  HomeMapPlacement,
  HomeMapPoint,
  HomeMapSize,
} from './types';

import {
  HOME_HERO_FESTIVE_COORDINATE_DIGITS,
  HOME_HERO_FESTIVE_LIGHT_ATTEMPTS,
  HOME_HERO_FESTIVE_LIGHT_COLORS,
  HOME_HERO_FESTIVE_LIGHT_CORE_RATIO,
  HOME_HERO_FESTIVE_LIGHT_DURATION,
  HOME_HERO_FESTIVE_LIGHT_FALLBACK_COLOR,
  HOME_HERO_FESTIVE_LIGHT_GLOW_RATIO,
  HOME_HERO_FESTIVE_LIGHT_SPACING,
  HOME_HERO_FESTIVE_LIGHT_SPREAD,
  HOME_HERO_FESTIVE_LIGHTS_PER_TREE,
  HOME_HERO_FESTIVE_PERCENT_DIGITS,
  HOME_HERO_FESTIVE_SEED_MULTIPLIER,
  HOME_HERO_FESTIVE_STAR,
  HOME_HERO_FESTIVE_STAR_RAYS,
  HOME_HERO_FESTIVE_TIMING_DIGITS,
  HOME_HERO_FESTIVE_TREE_BOX_RATIO,
  HOME_HERO_MAP_VIEWBOX,
  HOME_HERO_PERCENT_SCALE,
  HOME_HERO_WINTER_MONTHS,
} from './constants';

/**
 * Поток случайных чисел с зерном (алгоритм mulberry32; числа внутри —
 * константы самого алгоритма). У ёлки всегда один и тот же узор, и на
 * сервере, и в браузере — разметка при гидратации совпадает.
 *
 * @param seed - зерно
 * @returns функция, дающая числа от 0 до 1
 */
function createSeededRandom(seed: number): () => number {
  let seedState = seed;

  return () => {
    seedState = (seedState + 0x6d2b79f5) | 0;

    let mixedBits = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);

    mixedBits =
      (mixedBits + Math.imul(mixedBits ^ (mixedBits >>> 7), 61 | mixedBits))
      ^ mixedBits;

    return ((mixedBits ^ (mixedBits >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Округление до заданного числа знаков после запятой.
 *
 * @param amount - число
 * @param digits - знаков после запятой
 * @returns округлённое число
 */
function roundTo(amount: number, digits: number): number {
  return Number(amount.toFixed(digits));
}

/**
 * Огоньки ёлки вразброс по всей кроне: не ближе
 * `HOME_HERO_FESTIVE_LIGHT_SPACING` друг к другу, цвет случайный, но не как у
 * предыдущего огонька. У каждого свой период и сдвиг мигания — гаснут и
 * загораются по одному, без общего такта.
 *
 * @param tree - ёлка
 * @returns огоньки от центра ёлки
 */
export function getFestiveTreeLights(
  tree: HomeMapFestiveTree,
): HomeMapFestiveLight[] {
  const nextRandom = createSeededRandom(
    Math.round(tree.x * HOME_HERO_FESTIVE_SEED_MULTIPLIER + tree.y),
  );

  const lightSpacing = tree.radius * HOME_HERO_FESTIVE_LIGHT_SPACING;
  const lights: HomeMapFestiveLight[] = [];
  const colorCount = HOME_HERO_FESTIVE_LIGHT_COLORS.length;
  const spread = HOME_HERO_FESTIVE_LIGHT_SPREAD;
  const period = HOME_HERO_FESTIVE_LIGHT_DURATION;

  let colorIndex = Math.floor(nextRandom() * colorCount);

  for (
    let attempt = 0;
    attempt < HOME_HERO_FESTIVE_LIGHT_ATTEMPTS
    && lights.length < HOME_HERO_FESTIVE_LIGHTS_PER_TREE;
    attempt++
  ) {
    // Корень — чтобы огоньки ложились по площади кроны ровно, а не жались
    // к центру
    const distance =
      tree.radius
      * (spread.min + (spread.max - spread.min) * Math.sqrt(nextRandom()));

    const angle = nextRandom() * Math.PI * 2;

    const offsetX = roundTo(
      Math.cos(angle) * distance,
      HOME_HERO_FESTIVE_COORDINATE_DIGITS,
    );

    const offsetY = roundTo(
      Math.sin(angle) * distance,
      HOME_HERO_FESTIVE_COORDINATE_DIGITS,
    );

    const isCrowded = lights.some(
      (placedLight) =>
        Math.hypot(placedLight.x - offsetX, placedLight.y - offsetY)
        < lightSpacing,
    );

    if (isCrowded) {
      continue;
    }

    // Сдвиг на 1…(число цветов − 1): цвет не повторяет предыдущий
    colorIndex =
      (colorIndex + 1 + Math.floor(nextRandom() * (colorCount - 1)))
      % colorCount;

    const duration = roundTo(
      period.min + nextRandom() * (period.max - period.min),
      HOME_HERO_FESTIVE_TIMING_DIGITS,
    );

    lights.push({
      x: offsetX,
      y: offsetY,
      color:
        HOME_HERO_FESTIVE_LIGHT_COLORS[colorIndex]
        ?? HOME_HERO_FESTIVE_LIGHT_FALLBACK_COLOR,
      duration,
      delay: roundTo(-nextRandom() * duration, HOME_HERO_FESTIVE_TIMING_DIGITS),
    });
  }

  return lights;
}

/**
 * Доля в процентах для CSS.
 *
 * @param part - часть
 * @param total - целое
 * @returns строка вида `12.5%`
 */
function toPercent(part: number, total: number): string {
  return `${roundTo((part / total) * HOME_HERO_PERCENT_SCALE, HOME_HERO_FESTIVE_PERCENT_DIGITS)}%`;
}

/**
 * `viewBox` квадрата с центром в начале координат.
 *
 * @param halfSide - половина стороны
 * @returns строка `viewBox`
 */
function getCenteredViewBox(halfSide: number): string {
  return getHomeMapViewBox({
    x: -halfSide,
    y: -halfSide,
    width: halfSide * 2,
    height: halfSide * 2,
  });
}

/**
 * Звезда на макушке ёлки — путь SVG от центра кроны.
 *
 * @param radius - радиус кроны
 * @returns атрибут `d`
 */
export function getFestiveStarPath(radius: number): string {
  const outerRadius = radius * HOME_HERO_FESTIVE_STAR.outerRatio;
  const innerRadius = outerRadius * HOME_HERO_FESTIVE_STAR.innerRatio;
  const cornerCount = HOME_HERO_FESTIVE_STAR_RAYS * 2;

  const corners = Array.from({ length: cornerCount }, (_, cornerIndex) => {
    const distance = cornerIndex % 2 === 0 ? outerRadius : innerRadius;

    // Первый луч смотрит вверх
    const angle = (cornerIndex * Math.PI * 2) / cornerCount - Math.PI / 2;

    const cornerX = roundTo(
      Math.cos(angle) * distance,
      HOME_HERO_FESTIVE_COORDINATE_DIGITS,
    );

    const cornerY = roundTo(
      Math.sin(angle) * distance,
      HOME_HERO_FESTIVE_COORDINATE_DIGITS,
    );

    return `${cornerX} ${cornerY}`;
  });

  return `M${corners.join('L')}Z`;
}

/**
 * Ёлка, готовая к показу над картой: слой ёлки в процентах холста (холст
 * совпадает с картой, поэтому слой лежит ровно на нарисованной ёлке на любой
 * ширине шапки), звезда и огоньки — каждый своим слоем в процентах слоя ёлки,
 * со своим периодом и сдвигом мигания.
 *
 * @param tree - ёлка
 * @returns всё, что нужно разметке
 */
export function getFestiveTreeView(
  tree: HomeMapFestiveTree,
): HomeMapFestiveTreeView {
  const boxHalf = tree.radius * HOME_HERO_FESTIVE_TREE_BOX_RATIO;
  const boxSide = boxHalf * 2;
  const glowRadius = tree.radius * HOME_HERO_FESTIVE_LIGHT_GLOW_RATIO;

  const lights = getFestiveTreeLights(tree).map((festiveLight) => ({
    key: `${festiveLight.x}:${festiveLight.y}`,
    color: festiveLight.color,
    style: {
      left: toPercent(festiveLight.x - glowRadius + boxHalf, boxSide),
      top: toPercent(festiveLight.y - glowRadius + boxHalf, boxSide),
      width: toPercent(glowRadius * 2, boxSide),
      animationDuration: `${festiveLight.duration}s`,
      animationDelay: `${festiveLight.delay}s`,
    },
  }));

  return {
    key: `${tree.x}:${tree.y}`,
    style: {
      left: toPercent(
        tree.x - boxHalf - HOME_HERO_MAP_VIEWBOX.x,
        HOME_HERO_MAP_VIEWBOX.width,
      ),
      top: toPercent(
        tree.y - boxHalf - HOME_HERO_MAP_VIEWBOX.y,
        HOME_HERO_MAP_VIEWBOX.height,
      ),
      width: toPercent(boxSide, HOME_HERO_MAP_VIEWBOX.width),
    },
    viewBox: getCenteredViewBox(boxHalf),
    starPath: getFestiveStarPath(tree.radius),
    starHaloRadius: tree.radius * HOME_HERO_FESTIVE_STAR.haloRatio,
    lights,
    lightViewBox: getCenteredViewBox(glowRadius),
    lightGlowRadius: glowRadius,
    lightCoreRadius: tree.radius * HOME_HERO_FESTIVE_LIGHT_CORE_RATIO,
  };
}

/**
 * Зимний ли сезон для карты шапки.
 *
 * @param date - дата, по которой решаем
 * @returns `true` в декабре, январе и феврале
 */
export function isHomeHeroWinter(date: Date): boolean {
  return HOME_HERO_WINTER_MONTHS.has(date.getMonth());
}

/**
 * Длина в единицах карты. Фигуры карты шапки стоят на сцене, где единица карты
 * — ровно пиксель, а под ширину холста масштабируется сцена целиком.
 *
 * @param units - единицы карты
 * @returns длина в пикселях сцены
 */
function toMapPixels(units: number): string {
  return `${Number(units.toFixed(3))}px`;
}

/**
 * Прямоугольник на сцене карты шапки.
 *
 * @param point - левый верхний угол, единицы карты
 * @param size - размер, единицы карты
 * @returns положение и размер слоя
 */
export function getHomeMapBoxStyle(
  point: HomeMapPoint,
  size: HomeMapSize,
): CSSProperties {
  return {
    left: toMapPixels(point.x - HOME_HERO_MAP_VIEWBOX.x),
    top: toMapPixels(point.y - HOME_HERO_MAP_VIEWBOX.y),
    width: toMapPixels(size.width),
    height: toMapPixels(size.height),
  };
}

/**
 * Сдвиг и поворот фигуры, которая стоит на карте в точке `placement`, — для
 * слоя фигуры в левом верхнем углу сцены. Сдвиг в пикселях, а не в процентах
 * от фигуры: анимацию `transform`, зависящую от размера элемента, браузер не
 * отдаёт композитору и ведёт в основном потоке.
 *
 * @param placement - точка привязки (центр фигуры) и поворот
 * @param size - размер слоя фигуры, единицы карты
 * @returns значения `translate` и `rotate`
 */
export function getHomeMapFigureTransform(
  placement: HomeMapPlacement,
  size: HomeMapSize,
): { translate: string; rotate: string } {
  const left = placement.x - HOME_HERO_MAP_VIEWBOX.x - size.width / 2;
  const top = placement.y - HOME_HERO_MAP_VIEWBOX.y - size.height / 2;

  return {
    translate: `${toMapPixels(left)} ${toMapPixels(top)}`,
    rotate: `${Number(placement.angle.toFixed(3))}deg`,
  };
}

/**
 * Слой фигуры в левом верхнем углу сцены, сдвинутый на стоянку.
 *
 * @param size - размер фигуры
 * @param parking - где она стоит без анимации
 * @returns положение, размер и сдвиг слоя
 */
export function getHomeMapFigureStyle(
  size: HomeMapSize,
  parking: HomeMapPlacement,
): CSSProperties {
  return {
    ...getHomeMapBoxStyle(HOME_HERO_MAP_VIEWBOX, size),
    ...getHomeMapFigureTransform(parking, size),
  };
}

/**
 * Слой клубов над трубой: устье трубы — в центре слоя.
 *
 * @param chimney - устье трубы
 * @param puffSize - размер клуба дыма
 * @returns положение и размер слоя
 */
export function getHomeMapChimneyStyle(
  chimney: HomeMapPoint,
  puffSize: HomeMapSize,
): CSSProperties {
  return getHomeMapBoxStyle(
    {
      x: chimney.x - puffSize.width / 2,
      y: chimney.y - puffSize.height / 2,
    },
    puffSize,
  );
}

/**
 * Атрибут `viewBox` прямоугольника в единицах карты.
 *
 * @param box - левый верхний угол и размер
 * @returns строка `viewBox`
 */
export function getHomeMapViewBox(box: HomeMapPoint & HomeMapSize): string {
  return [box.x, box.y, box.width, box.height].join(' ');
}

/**
 * `viewBox` слоя фигуры: начало координат рисунка — в центре слоя.
 *
 * @param size - размер фигуры
 * @returns строка `viewBox`
 */
export function getHomeMapFigureViewBox(size: HomeMapSize): string {
  return getHomeMapViewBox({
    x: -size.width / 2,
    y: -size.height / 2,
    ...size,
  });
}
