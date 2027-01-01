import type { PlanBounds } from './plan-geometry';
import type { PlanCell, PlanDocument, PlanRoom } from './plan-schema';

import { PLAN_LABEL_PLACEMENT, PLAN_SHAPES } from './plan-constants';
import {
  getCellKey,
  getFurnitureSize,
  getRoomLabelPoint,
  getTowerApothem,
  isFloorFurniture,
} from './plan-geometry';

/** Размер подписи на плане, клеток: на другом масштабе он другой. */
export interface PlanLabelSize {
  width: number;
  height: number;
}

/** Где встанет подпись. */
export interface PlanLabelPlace {
  /** Середина подписи в клетках. */
  point: PlanCell;
  /** Во сколько раз её уменьшить, 0–1. */
  shrink: number;
  /**
   * Сколько клеток мебели и лестниц она закрывает: 0 — ничего. У подписи,
   * которая не поместилась в комнату, сюда входит надбавка и её ширина:
   * из двух таких лучше та, что уже.
   */
  overlap: number;
}

/**
 * Что на этаже закрывать подписью нельзя: лестницы, колонны и предметы. Ковёр
 * не мешает — он лежит на полу, и подпись на нём читается.
 *
 * @param document План.
 * @param level Этаж.
 * @returns Прямоугольники в клетках.
 */
export function getLabelObstacles(
  document: PlanDocument,
  level: number,
): Array<PlanBounds> {
  const radius = PLAN_SHAPES.columnRadius;

  return [
    ...document.stairs
      .filter((stair) => stair.level === level || stair.toLevel === level)
      .map((stair) => ({
        left: stair.x,
        top: stair.y,
        right: stair.x + stair.width,
        bottom: stair.y + stair.height,
      })),
    ...document.furniture
      .filter((piece) => piece.level === level && !isFloorFurniture(piece.kind))
      .map((piece) => {
        const { width, depth } = getFurnitureSize(piece);

        return {
          left: piece.x,
          top: piece.y,
          right: piece.x + width,
          bottom: piece.y + depth,
        };
      }),
    ...document.columns
      .filter((column) => column.level === level)
      .map((column) => ({
        left: column.x - radius,
        top: column.y - radius,
        right: column.x + radius,
        bottom: column.y + radius,
      })),
  ];
}

/**
 * Площадь, на которую два прямоугольника накрывают друг друга.
 *
 * @param first Один прямоугольник.
 * @param second Другой прямоугольник.
 * @returns Площадь в клетках; 0 — не пересекаются.
 */
function getOverlap(first: PlanBounds, second: PlanBounds): number {
  const width =
    Math.min(first.right, second.right) - Math.max(first.left, second.left);

  const height =
    Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);

  return width > 0 && height > 0 ? width * height : 0;
}

/**
 * Прямоугольник подписи вокруг её середины.
 *
 * @param point Середина.
 * @param size Размер подписи.
 * @returns Прямоугольник в клетках.
 */
export function getLabelBounds(
  point: PlanCell,
  size: PlanLabelSize,
): PlanBounds {
  return {
    left: point.x - size.width / 2,
    top: point.y - size.height / 2,
    right: point.x + size.width / 2,
    bottom: point.y + size.height / 2,
  };
}

/**
 * Проверка, что прямоугольник целиком лежит на полу комнаты.
 *
 * @param room Комната.
 * @returns Функция проверки.
 */
function createFloorCheck(room: PlanRoom): (bounds: PlanBounds) => boolean {
  const { shape } = room;
  const { inset } = PLAN_LABEL_PLACEMENT;

  if (shape) {
    const reach = getTowerApothem(shape) - inset;

    return ({ left, top, right, bottom }) =>
      [
        { x: left, y: top },
        { x: right, y: top },
        { x: right, y: bottom },
        { x: left, y: bottom },
      ].every(
        (corner) =>
          Math.hypot(corner.x - shape.cx, corner.y - shape.cy) <= reach,
      );
  }

  const cells = new Set(room.cells.map((cell) => getCellKey(cell.x, cell.y)));

  return (bounds) => {
    for (
      let column = Math.floor(bounds.left - inset);
      column < bounds.right + inset;
      column++
    ) {
      for (
        let row = Math.floor(bounds.top - inset);
        row < bounds.bottom + inset;
        row++
      ) {
        if (!cells.has(getCellKey(column, row))) {
          return false;
        }
      }
    }

    return true;
  };
}

/**
 * Точки комнаты, где может стоять середина подписи, — от привычного места
 * подписи к краям.
 *
 * @param room Комната.
 * @param home Привычное место — середина комнаты.
 * @returns Точки по удалению от привычного места.
 */
function getLabelSpots(room: PlanRoom, home: PlanCell): Array<PlanCell> {
  const { step } = PLAN_LABEL_PLACEMENT;
  const spots = new Map<string, PlanCell>();

  for (const cell of room.cells) {
    for (let shiftX = 0; shiftX <= 1; shiftX += step) {
      for (let shiftY = 0; shiftY <= 1; shiftY += step) {
        const spot = { x: cell.x + shiftX, y: cell.y + shiftY };

        spots.set(getCellKey(spot.x, spot.y), spot);
      }
    }
  }

  return [
    home,
    ...[...spots.values()].sort(
      (first, second) =>
        Math.hypot(first.x - home.x, first.y - home.y)
        - Math.hypot(second.x - home.x, second.y - home.y),
    ),
  ];
}

/**
 * Ищет место подписи комнаты: ближайшее к середине, где она лежит на полу и
 * ничего не закрывает. Если свободного места нет, подпись понемногу
 * уменьшается. Не помогло и это — встаёт там, где закроет меньше всего.
 *
 * @param room Комната.
 * @param size Размер подписи при обычном масштабе текста.
 * @param obstacles Что закрывать нельзя.
 * @returns Место или undefined у пустой комнаты.
 */
export function placeRoomLabel(
  room: PlanRoom,
  size: PlanLabelSize,
  obstacles: ReadonlyArray<PlanBounds>,
): PlanLabelPlace | undefined {
  const home = getRoomLabelPoint(room);

  if (!home) {
    return undefined;
  }

  const { shrinks, tolerance, oversized } = PLAN_LABEL_PLACEMENT;
  const spots = getLabelSpots(room, home);
  const isOnFloor = createFloorCheck(room);

  let best: PlanLabelPlace | undefined;

  for (const shrink of shrinks) {
    const scaled = { width: size.width * shrink, height: size.height * shrink };

    for (const point of spots) {
      const bounds = getLabelBounds(point, scaled);

      if (!isOnFloor(bounds)) {
        continue;
      }

      const overlap = obstacles.reduce(
        (sum, obstacle) => sum + getOverlap(bounds, obstacle),
        0,
      );

      if (overlap <= tolerance) {
        return { point, shrink, overlap: 0 };
      }

      if (!best || overlap < best.overlap) {
        best = { point, shrink, overlap };
      }
    }
  }

  // Комната меньше самой мелкой подписи: остаётся середина.
  return (
    best ?? {
      point: home,
      shrink: Math.min(...shrinks),
      overlap: oversized + size.width,
    }
  );
}

/**
 * Переносит название на две строки по пробелу, ближайшему к середине.
 *
 * @param name Название комнаты.
 * @returns Название в две строки или undefined, если оно из одного слова.
 */
export function wrapRoomName(name: string): string | undefined {
  const words = name.trim().split(/\s+/);

  if (words.length < 2) {
    return undefined;
  }

  return words
    .slice(1)
    .map((_, index) => [
      words.slice(0, index + 1).join(' '),
      words.slice(index + 1).join(' '),
    ])
    .reduce((best, lines) =>
      getLongestLine(lines) < getLongestLine(best) ? lines : best,
    )
    .join('\n');
}

/**
 * Длина самой длинной строки.
 *
 * @param lines Строки.
 * @returns Число символов.
 */
function getLongestLine(lines: ReadonlyArray<string>): number {
  return Math.max(...lines.map((line) => line.length));
}
