import type { PlanOccupancy, PlanSegment } from './plan-geometry';
import type { PlanCell, PlanCircle, PlanRoom } from './plan-schema';

import { PLAN_INK, PLAN_INK_NOISE, PLAN_LIMITS } from './plan-constants';
import {
  getBoundaryKind,
  getCellKey,
  getTowerApothem,
  getTowerPolygon,
  getTowerSideAngles,
} from './plan-geometry';

/** Полный оборот, радианы. */
const FULL_TURN = Math.PI * 2;

/** Прямая: точка на ней и единичное направление. */
interface InkLine {
  x: number;
  y: number;
  alongX: number;
  alongY: number;
}

/** Чёрточка скалы: чем дальше от стены, тем она бледнее. */
export interface PlanRockDash extends PlanSegment {
  /** Ступень таяния: 0 — у стены, `rockTones - 1` — у края каймы. */
  tone: number;
}

/** Часть прямой: от какого до какого расстояния от её точки. */
interface InkRange {
  from: number;
  to: number;
}

/**
 * Псевдослучайное число от места на плане. Рисунок обязан быть одинаковым при
 * каждой перерисовке и у всех соавторов, поэтому `Math.random` не подходит.
 *
 * @param column Первая координата, целая.
 * @param row Вторая координата, целая.
 * @param salt Номер величины: одно место даёт несколько независимых чисел.
 * @returns Число в [0, 1).
 */
export function getInkNoise(column: number, row: number, salt: number): number {
  let hash =
    Math.imul(column, 374761393)
    ^ Math.imul(row, 668265263)
    ^ Math.imul(salt + 1, 2147483647);

  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  hash ^= hash >>> 16;

  return (hash >>> 0) / 4294967296;
}

/**
 * Смешивает два цвета.
 *
 * @param base Основной цвет, 0xRRGGBB.
 * @param tint Подмешиваемый цвет, 0xRRGGBB.
 * @param share Доля подмешиваемого цвета, 0–1.
 * @returns Цвет 0xRRGGBB.
 */
export function mixPlanColors(
  base: number,
  tint: number,
  share: number,
): number {
  return [16, 8, 0].reduce((mixed, shift) => {
    const from = (base >> shift) & 0xff;
    const to = (tint >> shift) & 0xff;

    return mixed | (Math.round(from + (to - from) * share) << shift);
  }, 0);
}

/**
 * Оставляет от прямой часть по нужную сторону от границы.
 *
 * @param line Прямая.
 * @param range Часть прямой до отсечения.
 * @param normalX Нормаль наружу, x.
 * @param normalY Нормаль наружу, y.
 * @param limit Где проходит граница вдоль нормали.
 * @returns Часть прямой или undefined, если ничего не осталось.
 */
function clipToHalfPlane(
  line: InkLine,
  range: InkRange,
  normalX: number,
  normalY: number,
  limit: number,
): InkRange | undefined {
  const slope = line.alongX * normalX + line.alongY * normalY;
  const rest = limit - (line.x * normalX + line.y * normalY);

  if (Math.abs(slope) < 1e-9) {
    return rest >= 0 ? range : undefined;
  }

  const cut = rest / slope;

  const clipped =
    slope > 0
      ? { from: range.from, to: Math.min(range.to, cut) }
      : { from: Math.max(range.from, cut), to: range.to };

  return clipped.from < clipped.to ? clipped : undefined;
}

/**
 * Часть прямой внутри выпуклого многоугольника.
 *
 * @param line Прямая.
 * @param polygon Вершины по часовой стрелке в осях холста.
 * @returns Часть прямой или undefined, если она проходит мимо.
 */
function clipToPolygon(
  line: InkLine,
  polygon: ReadonlyArray<PlanCell>,
): InkRange | undefined {
  let range: InkRange | undefined = { from: -Infinity, to: Infinity };

  for (let index = 0; index < polygon.length && range; index++) {
    const from = polygon[index];
    const to = polygon[(index + 1) % polygon.length];

    if (!from || !to) {
      continue;
    }

    const normalX = to.y - from.y;
    const normalY = from.x - to.x;

    range = clipToHalfPlane(
      line,
      range,
      normalX,
      normalY,
      from.x * normalX + from.y * normalY,
    );
  }

  return range;
}

/**
 * Отрезок прямой между двумя расстояниями от её точки.
 *
 * @param line Прямая.
 * @param range Часть прямой.
 * @returns Отрезок в клетках.
 */
function toSegment(line: InkLine, range: InkRange): PlanSegment {
  return {
    fromX: line.x + line.alongX * range.from,
    fromY: line.y + line.alongY * range.from,
    toX: line.x + line.alongX * range.to,
    toY: line.y + line.alongY * range.to,
  };
}

/**
 * Тень: косые штрихи внутри фигуры там, где её не закрывает другая. Штрихи
 * всех теней лежат на общих прямых, поэтому у соседних фигур они сходятся без
 * швов.
 *
 * @param area Фигура с тенью: выпуклая, вершины по часовой.
 * @param hole Что тень не закрывает: выпуклая фигура.
 * @returns Штрихи в клетках.
 */
export function getShadeHatch(
  area: ReadonlyArray<PlanCell>,
  hole: ReadonlyArray<PlanCell> = [],
): Array<PlanSegment> {
  const step = PLAN_INK.shadeStep * Math.SQRT2;
  const sums = area.map((point) => point.x + point.y);
  const last = Math.floor(Math.max(...sums) / step);
  const segments: Array<PlanSegment> = [];

  for (
    let index = Math.ceil(Math.min(...sums) / step);
    index <= last;
    index++
  ) {
    const line: InkLine = {
      x: index * step,
      y: 0,
      alongX: -Math.SQRT1_2,
      alongY: Math.SQRT1_2,
    };

    const inside = clipToPolygon(line, area);

    if (!inside) {
      continue;
    }

    const hidden = hole.length ? clipToPolygon(line, hole) : undefined;

    const visible = hidden
      ? [
          { from: inside.from, to: Math.min(inside.to, hidden.from) },
          { from: Math.max(inside.from, hidden.to), to: inside.to },
        ]
      : [inside];

    for (const range of visible) {
      if (range.to - range.from > PLAN_INK.minStroke) {
        segments.push(toSegment(line, range));
      }
    }
  }

  return segments;
}

/**
 * Прямоугольник вершинами по часовой стрелке.
 *
 * @param left Левый край.
 * @param top Верхний край.
 * @param width Ширина.
 * @param height Высота.
 * @returns Вершины в клетках.
 */
export function getRectPolygon(
  left: number,
  top: number,
  width: number,
  height: number,
): Array<PlanCell> {
  return [
    { x: left, y: top },
    { x: left + width, y: top },
    { x: left + width, y: top + height },
    { x: left, y: top + height },
  ];
}

/**
 * Овал, вписанный в прямоугольник, многоугольником.
 *
 * @param left Левый край.
 * @param top Верхний край.
 * @param width Ширина.
 * @param height Высота.
 * @returns Вершины в клетках по часовой.
 */
export function getEllipsePolygon(
  left: number,
  top: number,
  width: number,
  height: number,
): Array<PlanCell> {
  return Array.from({ length: PLAN_INK.ellipseSides }, (_, index) => {
    const angle = (index / PLAN_INK.ellipseSides) * FULL_TURN;

    return {
      x: left + (width / 2) * (1 + Math.cos(angle)),
      y: top + (height / 2) * (1 + Math.sin(angle)),
    };
  });
}

/**
 * Пол башни многоугольником: круглая — почти окружность.
 *
 * @param circle Окружность башни.
 * @returns Вершины в клетках по часовой.
 */
export function getTowerFloorPolygon(circle: PlanCircle): Array<PlanCell> {
  return circle.sides
    ? getTowerPolygon(circle, getTowerApothem(circle))
    : getEllipsePolygon(
        circle.cx - circle.r,
        circle.cy - circle.r,
        circle.r * 2,
        circle.r * 2,
      );
}

/**
 * Сдвигает фигуру.
 *
 * @param polygon Вершины.
 * @param shift Сдвиг вправо и вниз, клеток.
 * @returns Сдвинутые вершины.
 */
export function shiftPolygon(
  polygon: ReadonlyArray<PlanCell>,
  shift: number,
): Array<PlanCell> {
  return polygon.map((point) => ({ x: point.x + shift, y: point.y + shift }));
}

/**
 * Тень стен на полу: свет падает слева сверху, поэтому тень лежит вдоль
 * верхних и левых стен.
 *
 * @param occupancy Клетки этажа.
 * @param level Этаж.
 * @returns Штрихи в клетках.
 */
export function getWallShade(
  occupancy: PlanOccupancy,
  level: number,
): Array<PlanSegment> {
  const depth = PLAN_INK.shadeDepth;

  return [...occupancy].flatMap(([key, room]) => {
    if (room.kind === 'TOWER') {
      return [];
    }

    const [column = 0, row = 0] = key.split(':').map(Number);

    const hasTop =
      getBoundaryKind(occupancy, { level, x: column, y: row, side: 'N' })
      === 'wall';

    const hasLeft =
      getBoundaryKind(occupancy, { level, x: column, y: row, side: 'W' })
      === 'wall';

    // В углу обе тени накрыли бы одно место дважды: левая начинается ниже.
    const leftTop = hasTop ? depth : 0;

    return [
      ...(hasTop ? getShadeHatch(getRectPolygon(column, row, 1, depth)) : []),
      ...(hasLeft
        ? getShadeHatch(
            getRectPolygon(column, row + leftTop, depth, 1 - leftTop),
          )
        : []),
    ];
  });
}

/**
 * Расстояние от точки до внешнего края стены башни.
 *
 * @param circle Окружность башни.
 * @param point Точка в клетках.
 * @param wall Толщина стены.
 * @returns Расстояние; внутри башни отрицательное.
 */
function getTowerDistance(
  circle: PlanCircle,
  point: PlanCell,
  wall: number,
): number {
  const offsetX = point.x - circle.cx;
  const offsetY = point.y - circle.cy;

  if (!circle.sides) {
    return Math.hypot(offsetX, offsetY) - circle.r - wall;
  }

  const reach = getTowerApothem(circle) + wall;

  return Math.max(
    ...getTowerSideAngles(circle).map((angle) => {
      const radians = (angle * Math.PI) / 180;

      return offsetX * Math.cos(radians) + offsetY * Math.sin(radians) - reach;
    }),
  );
}

/**
 * Номер клетки одним числом: множество чисел ищет быстрее, чем строки.
 *
 * @param column Столбец; может уходить за край участка.
 * @param row Строка; может уходить за край участка.
 * @returns Номер, свой у каждой клетки.
 */
function getCellNumber(column: number, row: number): number {
  return column * PLAN_LIMITS.gridSize * 2 + row;
}

/**
 * Центр пучка штрихов: узел сетки пучков со случайным сдвигом.
 *
 * @param column Столбец сетки пучков.
 * @param row Строка сетки пучков.
 * @returns Точка в клетках.
 */
function getTuftCenter(column: number, row: number): PlanCell {
  const { tuftStep, tuftJitter } = PLAN_INK;

  return {
    x:
      (column
        + 0.5
        + (getInkNoise(column, row, PLAN_INK_NOISE.tuftX) - 0.5) * tuftJitter)
      * tuftStep,
    y:
      (row
        + 0.5
        + (getInkNoise(column, row, PLAN_INK_NOISE.tuftY) - 0.5) * tuftJitter)
      * tuftStep,
  };
}

/**
 * Штрихи одного пучка: параллельные линии под случайным углом, обрезанные
 * посередине между соседними пучками. Поэтому пучки прилегают друг к другу, как
 * щепки, и не пересекаются.
 *
 * @param column Столбец сетки пучков.
 * @param row Строка сетки пучков.
 * @returns Штрихи в клетках.
 */
function getTuftStrokes(column: number, row: number): Array<PlanSegment> {
  const center = getTuftCenter(column, row);
  const angle = getInkNoise(column, row, PLAN_INK_NOISE.tuftAngle) * Math.PI;
  const alongX = Math.cos(angle);
  const alongY = Math.sin(angle);
  const half = Math.floor(PLAN_INK.tuftStrokes / 2);
  const neighbours: Array<PlanCell> = [];

  for (let stepX = -2; stepX <= 2; stepX++) {
    for (let stepY = -2; stepY <= 2; stepY++) {
      if (stepX || stepY) {
        neighbours.push(getTuftCenter(column + stepX, row + stepY));
      }
    }
  }

  const strokes: Array<PlanSegment> = [];

  for (let index = -half; index <= half; index++) {
    const line: InkLine = {
      x: center.x - alongY * index * PLAN_INK.tuftGap,
      y: center.y + alongX * index * PLAN_INK.tuftGap,
      alongX,
      alongY,
    };

    let range: InkRange | undefined = {
      from: -PLAN_INK.tuftReach,
      to: PLAN_INK.tuftReach,
    };

    for (const neighbour of neighbours) {
      const normalX = neighbour.x - center.x;
      const normalY = neighbour.y - center.y;
      const length = Math.hypot(normalX, normalY);

      range =
        range
        && clipToHalfPlane(
          line,
          range,
          normalX / length,
          normalY / length,
          (((neighbour.x + center.x) / 2) * normalX
            + ((neighbour.y + center.y) / 2) * normalY)
            / length
            - PLAN_INK.tuftInset,
        );
    }

    if (range && range.to - range.from > PLAN_INK.minStroke * 2) {
      // Концы чуть разной длины: рука не проводит линии по линейке.
      const slack = (range.to - range.from) * PLAN_INK.tuftRagged;

      strokes.push(
        toSegment(line, {
          from:
            range.from
            + slack
              * getInkNoise(column, row, PLAN_INK_NOISE.strokeStart + index),
          to:
            range.to
            - slack
              * getInkNoise(column, row, PLAN_INK_NOISE.strokeEnd + index),
        }),
      );
    }
  }

  return strokes;
}

/**
 * Разбивает штрих скалы на чёрточки: у стены они идут вплотную, к краю каймы
 * становятся короче, реже и бледнее, за краем пропадают.
 *
 * @param stroke Штрих в клетках.
 * @param getDistance Расстояние от точки до ближайшего помещения.
 * @returns Чёрточки.
 */
function splitRockStroke(
  stroke: PlanSegment,
  getDistance: (point: PlanCell) => number,
): Array<PlanRockDash> {
  const { rockDepth, rockSolid, rockDash, rockDashGap, rockTones } = PLAN_INK;
  const [longest, shortest] = rockDash;

  const length = Math.hypot(
    stroke.toX - stroke.fromX,
    stroke.toY - stroke.fromY,
  );

  const alongX = (stroke.toX - stroke.fromX) / length;
  const alongY = (stroke.toY - stroke.fromY) / length;
  const dashes: Array<PlanRockDash> = [];

  for (let offset = 0, index = 0; offset < length; index++) {
    const fromX = stroke.fromX + alongX * offset;
    const fromY = stroke.fromY + alongY * offset;

    // Доля пути от стены до края каймы.
    const share = Math.max(0, getDistance({ x: fromX, y: fromY })) / rockDepth;

    // За краем каймы рисовать нечего: шаг до места, где она может вернуться.
    if (share >= 1) {
      offset += longest;

      continue;
    }

    // Насколько штрих уже распался: у стены ноль, у края единица.
    const decay = Math.min(1, Math.max(0, share - rockSolid) / (1 - rockSolid));

    const noise = getInkNoise(
      Math.round(fromX * 100),
      Math.round(fromY * 100),
      index,
    );

    const dash =
      (longest + (shortest - longest) * Math.sqrt(decay))
      * (1 + (noise - 0.5) * PLAN_INK.dashRagged);

    const end = Math.min(length, offset + dash);

    dashes.push({
      fromX,
      fromY,
      toX: stroke.fromX + alongX * end,
      toY: stroke.fromY + alongY * end,
      tone: Math.min(rockTones - 1, Math.floor(share * rockTones)),
    });

    offset =
      end + rockDashGap * decay * (1 + (noise - 0.5) * PLAN_INK.dashGapRagged);
  }

  return dashes;
}

/**
 * Скала вокруг помещений: пучки штрихов каймой снаружи стен. У стены штрих
 * сплошной, дальше распадается на всё более короткие чёрточки и тает. Вокруг
 * двора скалы нет — он под открытым небом.
 *
 * @param rooms Комнаты этажа.
 * @param occupancy Клетки этажа.
 * @param towerWall Толщина стены башни, клеток.
 * @returns Чёрточки в клетках.
 */
export function getRockHatch(
  rooms: ReadonlyArray<PlanRoom>,
  occupancy: PlanOccupancy,
  towerWall: number,
): Array<PlanRockDash> {
  const { rockDepth, tuftStep } = PLAN_INK;
  // Пучок задевает кайму, даже если его центр за её краем.
  const reach = rockDepth + tuftStep / 2;
  const towers = rooms.flatMap((room) => (room.shape ? [room.shape] : []));
  const tufts = new Map<string, { column: number; row: number }>();

  /**
   * Запоминает пучки вокруг прямоугольника.
   *
   * @param left Левый край.
   * @param top Верхний край.
   * @param right Правый край.
   * @param bottom Нижний край.
   */
  const collect = (
    left: number,
    top: number,
    right: number,
    bottom: number,
  ): void => {
    for (
      let column = Math.floor((left - reach) / tuftStep);
      column <= Math.floor((right + reach) / tuftStep);
      column++
    ) {
      for (
        let row = Math.floor((top - reach) / tuftStep);
        row <= Math.floor((bottom + reach) / tuftStep);
        row++
      ) {
        tufts.set(getCellKey(column, row), { column, row });
      }
    }
  };

  // Расстояние считается сотни тысяч раз, поэтому клетки помещений заранее
  // собраны в множество с числовым ключом: строковые ключи тут медленные.
  const indoorCells = new Set<number>();

  for (const [key, room] of occupancy) {
    if (room.kind !== 'COURTYARD' && room.kind !== 'TOWER') {
      const [column = 0, row = 0] = key.split(':').map(Number);

      indoorCells.add(getCellNumber(column, row));
    }
  }

  /**
   * Клетка помещения со скалой вокруг.
   *
   * @param column Столбец.
   * @param row Строка.
   * @returns true для комнаты и коридора, но не для двора и башни с кольцом.
   */
  const isIndoor = (column: number, row: number): boolean =>
    indoorCells.has(getCellNumber(column, row));

  for (const room of rooms) {
    for (const cell of room.cells) {
      // Середина большой комнаты до скалы не дотягивается.
      const isBorder =
        isIndoor(cell.x, cell.y)
        && !(
          isIndoor(cell.x - 1, cell.y)
          && isIndoor(cell.x + 1, cell.y)
          && isIndoor(cell.x, cell.y - 1)
          && isIndoor(cell.x, cell.y + 1)
        );

      if (isBorder) {
        collect(cell.x, cell.y, cell.x + 1, cell.y + 1);
      }
    }
  }

  for (const tower of towers) {
    const radius = tower.r + towerWall;

    collect(
      tower.cx - radius,
      tower.cy - radius,
      tower.cx + radius,
      tower.cy + radius,
    );
  }

  /**
   * Расстояние от точки до ближайшего помещения.
   *
   * @param point Точка в клетках.
   * @param span На сколько клеток вокруг искать.
   * @returns Расстояние; внутри помещения ноль или меньше, дальше поиска —
   * бесконечность.
   */
  const getDistance = (point: PlanCell, span: number): number => {
    const middleColumn = Math.floor(point.x);
    const middleRow = Math.floor(point.y);

    let distance = Math.min(
      Infinity,
      ...towers.map((tower) => getTowerDistance(tower, point, towerWall)),
    );

    for (
      let column = middleColumn - span;
      column <= middleColumn + span;
      column++
    ) {
      for (let row = middleRow - span; row <= middleRow + span; row++) {
        if (isIndoor(column, row)) {
          distance = Math.min(
            distance,
            Math.hypot(
              Math.max(column - point.x, 0, point.x - column - 1),
              Math.max(row - point.y, 0, point.y - row - 1),
            ),
          );
        }
      }
    }

    return distance;
  };

  return [...tufts.values()].flatMap(({ column, row }) =>
    getDistance(getTuftCenter(column, row), Math.ceil(reach)) <= reach
      ? getTuftStrokes(column, row).flatMap((stroke) =>
          splitRockStroke(stroke, (point) =>
            getDistance(point, Math.ceil(rockDepth)),
          ),
        )
      : [],
  );
}
