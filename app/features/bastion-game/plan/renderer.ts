import type { Container, Graphics, Text } from 'pixi.js';

import type {
  CellSide,
  DoorKind,
  FurnitureKind,
  PlanBounds,
  PlanCell,
  PlanCircle,
  PlanDocument,
  PlanEdge,
  PlanFurniture,
  PlanLabelPlace,
  PlanOccupancy,
  PlanPoint,
  PlanPreview,
  PlanRoom,
  PlanSegment,
  PlanSelection,
  PlanStair,
  PlanTheme,
  PlanTool,
} from '../model';
import type { PlanInk } from './paper';

import { fillTemplate } from '~bastions/model';

import {
  findFurnitureAt,
  findTowerRing,
  getBoundarySegments,
  getCanonicalEdge,
  getCellAt,
  getCellKey,
  getEdgeCells,
  getEllipsePolygon,
  getFurnitureSize,
  getLabelBounds,
  getLabelObstacles,
  getNearestEdge,
  getOccupancy,
  getRectPolygon,
  getSelectedIds,
  getShadeHatch,
  getTowerApothem,
  getTowerFloorPolygon,
  getTowerPolygon,
  getTowerRingPoint,
  getTowerStairFrame,
  isDefenseWallCell,
  isFloorFurniture,
  isWallEdge,
  placeRoomLabel,
  PLAN_ALPHA,
  PLAN_CELL_PIXELS,
  PLAN_CURSOR,
  PLAN_FEET_PER_CELL,
  PLAN_FURNITURE_SIZES,
  PLAN_GATE_LEAF,
  PLAN_GRID_MAJOR_STEP,
  PLAN_GROUND_LEVEL,
  PLAN_HIT_TOLERANCE,
  PLAN_HOVER,
  PLAN_INK,
  PLAN_INK_ALPHA,
  PLAN_INK_WIDTH,
  PLAN_LABEL_LINE_HEIGHT,
  PLAN_LABEL_MIN_SIZE,
  PLAN_LABELS,
  PLAN_LIMITS,
  PLAN_OPENING_WIDTHS,
  PLAN_PORTCULLIS_BAR,
  PLAN_PORTCULLIS_BARS,
  PLAN_PORTCULLIS_INSET,
  PLAN_SHAPES,
  PLAN_SPIRAL,
  PLAN_STAIR_ARROW,
  PLAN_STAIR_INSET,
  PLAN_STAIR_LABEL_OFFSET,
  PLAN_STROKE,
  PLAN_WALL_MIN_PIXELS,
  shiftPolygon,
  snapToHalf,
  sortFurnitureByLayer,
  wrapRoomName,
} from '../model';
import { drawPaper, drawTowerBrush, getPlanInk, traceSegments } from './paper';

const CELL = PLAN_CELL_PIXELS;

/** Шаг штриховки стен башни и защитной стены, доля клетки. */
const HATCH_STEP = 0.22;
/** Пунктир: длина штриха и промежутка, доля клетки. */
const DASH = { dash: 0.18, gap: 0.14 } as const;
/** Точки края двора: шаг и радиус, доля клетки. */
const DOTS = { step: 0.2, radius: 0.035 } as const;

/** Направление подъёма лестницы как единичный вектор. */
const DIRECTION_VECTORS: Record<CellSide, [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

/** Подписи на холсте держат размер на экране, пикселей. */
const LABEL_SIZES = { room: 13, note: 11, mark: 12 } as const;

/** Что рисуется на холсте. */
export interface PlanScene {
  document: PlanDocument;
  level: number;
  tool: PlanTool;
  /** Выбранные объекты плана. */
  selection: PlanSelection;
  facilityColors: ReadonlyMap<string, number>;
  facilityAreas: ReadonlyMap<string, { used: number; squares: number }>;
  preview: PlanPreview | undefined;
  hoverPoint: PlanPoint | undefined;
  /** Указатели соавторов на этом этаже. */
  cursors: ReadonlyArray<PlanCursor>;
  /** Какую мебель ставит инструмент «Мебель». */
  furnitureKind: FurnitureKind;
  /** Поворот, с которым инструмент «Мебель» поставит новый предмет. */
  furnitureRotation: number;
  /** Заданная сторона винтовой лестницы; undefined — наибольшая. */
  spiralSide: number | undefined;
}

/** Указатель соавтора. */
export interface PlanCursor {
  point: PlanPoint;
  name: string;
  color: number;
}

/**
 * Слои холста снизу вверх. Миллиметровка перерисовывается при смене темы,
 * бумага — при правке комнат, содержимое — ещё и при смене масштаба, подсказки
 * — на каждое движение указателя.
 */
export interface PlanLayers {
  grid: Graphics;
  paper: Graphics;
  content: Graphics;
  labels: Container;
  overlay: Graphics;
  overlayLabels: Container;
}

/** Оформление подписи. */
export interface PlanTextStyle {
  color: number;
  size: number;
  isBold: boolean;
}

/** Конструктор подписи: PixiJS загружается динамически, класс приходит снаружи. */
export type TextFactory = (text: string, style: PlanTextStyle) => Text;

/** Название комнаты, готовое встать на план. */
interface RoomCaption {
  label: Text;
  place: PlanLabelPlace;
  lineCount: number;
}

/** Всё, что нужно функциям рисования одного кадра. */
interface DrawContext {
  graphics: Graphics;
  theme: PlanTheme;
  ink: PlanInk;
  scale: number;
  /** Толщина стены в пикселях мира: не тоньше 3 пикселей экрана. */
  wallWidth: number;
  /** Линия в один пиксель экрана. */
  hairline: number;
  /** Где уже стоят подписи, клетки: новая не должна лечь на них. */
  labelBounds: Array<PlanBounds>;
  /** Создаёт подпись, не ставя её: так известен её размер. */
  createLabel: (text: string, style: PlanTextStyle) => Text;
  /** Ставит созданную подпись. */
  putLabel: (label: Text, point: PlanCell, shrink: number) => void;
  /** Создаёт и сразу ставит подпись. */
  addLabel: (text: string, point: PlanCell, style: PlanTextStyle) => void;
}

/**
 * Рисует миллиметровку участка: тонкие линии каждой клетки, заметнее —
 * каждые `PLAN_GRID_MAJOR_STEP` клеток (25 футов).
 *
 * @param grid Слой сетки.
 * @param theme Цвета темы.
 */
export function drawGrid(grid: Graphics, theme: PlanTheme): void {
  const size = PLAN_LIMITS.gridSize;
  const length = size * CELL;

  grid.clear();
  grid.rect(0, 0, length, length).fill({ color: theme.background });

  for (let index = 0; index <= size; index++) {
    grid.moveTo(index * CELL, 0).lineTo(index * CELL, length);
    grid.moveTo(0, index * CELL).lineTo(length, index * CELL);
  }

  grid.stroke({
    color: theme.grid,
    width: 1,
    pixelLine: true,
    alpha: PLAN_ALPHA.grid,
  });

  for (let index = 0; index <= size; index += PLAN_GRID_MAJOR_STEP) {
    grid.moveTo(index * CELL, 0).lineTo(index * CELL, length);
    grid.moveTo(0, index * CELL).lineTo(length, index * CELL);
  }

  grid.stroke({
    color: theme.gridMajor,
    width: 1,
    pixelLine: true,
    alpha: PLAN_ALPHA.grid,
  });
}

/**
 * Пунктирная линия: PixiJS не умеет пунктир, штрихи строятся вручную.
 *
 * @param graphics Слой.
 * @param segment Отрезок в клетках.
 */
function traceDashedLine(graphics: Graphics, segment: PlanSegment): void {
  const length = Math.hypot(
    segment.toX - segment.fromX,
    segment.toY - segment.fromY,
  );

  const unitX = (segment.toX - segment.fromX) / length;
  const unitY = (segment.toY - segment.fromY) / length;

  for (let start = 0; start < length; start += DASH.dash + DASH.gap) {
    const end = Math.min(length, start + DASH.dash);

    graphics
      .moveTo(
        (segment.fromX + unitX * start) * CELL,
        (segment.fromY + unitY * start) * CELL,
      )
      .lineTo(
        (segment.fromX + unitX * end) * CELL,
        (segment.fromY + unitY * end) * CELL,
      );
  }
}

/**
 * Пунктирная окружность — тень башни с другого этажа.
 *
 * @param graphics Слой.
 * @param circle Окружность в клетках.
 */
function traceDashedCircle(graphics: Graphics, circle: PlanCircle): void {
  const length = 2 * Math.PI * circle.r;
  const count = Math.max(8, Math.round(length / (DASH.dash + DASH.gap)));
  const sweep = (2 * Math.PI) / count;
  const share = DASH.dash / (DASH.dash + DASH.gap);

  for (let index = 0; index < count; index++) {
    const from = index * sweep;

    graphics
      .moveTo(
        (circle.cx + Math.cos(from) * circle.r) * CELL,
        (circle.cy + Math.sin(from) * circle.r) * CELL,
      )
      .arc(
        circle.cx * CELL,
        circle.cy * CELL,
        circle.r * CELL,
        from,
        from + sweep * share,
      );
  }
}

/**
 * Полигон прямоугольника, повёрнутого вдоль стены.
 *
 * @param center Середина в клетках.
 * @param angle Угол оси вдоль стены, радианы.
 * @param length Длина вдоль стены, клеток.
 * @param thickness Толщина поперёк стены, клеток.
 * @returns Вершины в пикселях мира.
 */
function getRotatedRect(
  center: PlanCell,
  angle: number,
  length: number,
  thickness: number,
): Array<number> {
  const alongX = Math.cos(angle);
  const alongY = Math.sin(angle);
  const acrossX = -alongY;
  const acrossY = alongX;
  const halfLength = length / 2;
  const halfThickness = thickness / 2;

  return [
    [-halfLength, -halfThickness],
    [halfLength, -halfThickness],
    [halfLength, halfThickness],
    [-halfLength, halfThickness],
  ].flatMap(([along = 0, across = 0]) => [
    (center.x + alongX * along + acrossX * across) * CELL,
    (center.y + alongY * along + acrossY * across) * CELL,
  ]);
}

/**
 * Тень предмета или стены косыми штрихами: внутри фигуры там, где её не
 * закрывает другая.
 *
 * @param context Кадр.
 * @param area Фигура с тенью, вершины в клетках.
 * @param hole Что тень не закрывает.
 */
function drawShade(
  context: DrawContext,
  area: ReadonlyArray<PlanCell>,
  hole: ReadonlyArray<PlanCell>,
): void {
  const segments = getShadeHatch(area, hole);

  if (segments.length) {
    traceSegments(context.graphics, segments);

    context.graphics.stroke({
      color: context.theme.text,
      width: PLAN_INK_WIDTH.shade * CELL,
      alpha: PLAN_INK_ALPHA.shade,
    });
  }
}

/**
 * Рисует дверь поперёк стены.
 *
 * @param context Кадр.
 * @param center Середина двери в клетках.
 * @param angle Угол оси вдоль стены, радианы.
 * @param kind Вид двери.
 */
function drawDoor(
  context: DrawContext,
  center: PlanCell,
  angle: number,
  kind: DoorKind,
): void {
  const { graphics, theme, ink, hairline } = context;
  const wall = context.wallWidth / CELL;
  const length = PLAN_SHAPES.doorLength;

  const thickness = Math.max(
    PLAN_SHAPES.doorThickness,
    wall + PLAN_SHAPES.doorJamb,
  );

  if (kind === 'SECRET') {
    graphics
      .circle(
        center.x * CELL,
        center.y * CELL,
        thickness * PLAN_SHAPES.secretDoorShare * CELL,
      )
      .fill({ color: ink.floor });

    context.addLabel(PLAN_LABELS.secretDoorMark, center, {
      color: theme.text,
      size: LABEL_SIZES.mark,
      isBold: true,
    });

    return;
  }

  if (kind === 'ARCH' || kind === 'PORTCULLIS') {
    graphics
      .poly(
        getRotatedRect(center, angle, length, wall * PLAN_OPENING_WIDTHS.arch),
      )
      .fill({ color: ink.floor });

    if (kind === 'ARCH') {
      for (const end of [-1, 1]) {
        const tip = {
          x: center.x + (Math.cos(angle) * end * length) / 2,
          y: center.y + (Math.sin(angle) * end * length) / 2,
        };

        graphics.poly(
          getRotatedRect(
            tip,
            angle + Math.PI / 2,
            wall * PLAN_OPENING_WIDTHS.archPost,
            wall,
          ),
        );
      }

      graphics.fill({ color: theme.text });

      return;
    }

    for (let index = 0; index < PLAN_PORTCULLIS_BARS; index++) {
      const offset =
        -length / 2
        + PLAN_PORTCULLIS_INSET
        + (index * (length - PLAN_PORTCULLIS_INSET * 2))
          / (PLAN_PORTCULLIS_BARS - 1);

      graphics.circle(
        (center.x + Math.cos(angle) * offset) * CELL,
        (center.y + Math.sin(angle) * offset) * CELL,
        Math.max(PLAN_PORTCULLIS_BAR * CELL, hairline * PLAN_STROKE.medium),
      );
    }

    graphics.fill({ color: theme.text });

    return;
  }

  // Проём, косяки по его краям и тонкая створка между ними.
  const jamb = PLAN_SHAPES.doorJamb;
  const outline = { color: theme.text, width: hairline * PLAN_STROKE.medium };

  graphics
    .poly(
      getRotatedRect(center, angle, length, wall * PLAN_OPENING_WIDTHS.door),
    )
    .fill({ color: ink.floor });

  graphics
    .poly(getRotatedRect(center, angle, length - jamb, PLAN_SHAPES.doorLeaf))
    .fill({ color: ink.door })
    .stroke(outline);

  for (const end of [-1, 1]) {
    const shift = (end * (length - jamb)) / 2;

    graphics
      .poly(
        getRotatedRect(
          {
            x: center.x + Math.cos(angle) * shift,
            y: center.y + Math.sin(angle) * shift,
          },
          angle,
          jamb,
          thickness,
        ),
      )
      .fill({ color: ink.object })
      .stroke(outline);
  }

  if (kind === 'LOCKED') {
    graphics
      .poly(
        getRotatedRect(
          center,
          angle,
          PLAN_SHAPES.doorLock,
          PLAN_SHAPES.doorLock,
        ),
      )
      .fill({ color: theme.text });
  }
}

/**
 * Рисует окно в стене: просвет с рамой и стеклом посередине.
 *
 * @param context Кадр.
 * @param center Середина окна в клетках.
 * @param angle Угол оси вдоль стены, радианы.
 */
function drawWindow(
  context: DrawContext,
  center: PlanCell,
  angle: number,
): void {
  const { graphics, theme, ink, hairline } = context;
  const wall = context.wallWidth / CELL;
  const length = PLAN_SHAPES.windowLength;

  graphics
    .poly(
      getRotatedRect(center, angle, length, wall * PLAN_OPENING_WIDTHS.window),
    )
    .fill({ color: ink.floor });

  graphics
    .poly(
      getRotatedRect(
        center,
        angle,
        length,
        Math.max(PLAN_SHAPES.windowThickness, wall),
      ),
    )
    .stroke({ color: theme.text, width: hairline * PLAN_STROKE.window });

  graphics
    .moveTo(
      (center.x - (Math.cos(angle) * length) / 2) * CELL,
      (center.y - (Math.sin(angle) * length) / 2) * CELL,
    )
    .lineTo(
      (center.x + (Math.cos(angle) * length) / 2) * CELL,
      (center.y + (Math.sin(angle) * length) / 2) * CELL,
    )
    .stroke({ color: theme.text, width: hairline });
}

/**
 * Середина ребра и угол стены на нём.
 *
 * @param edge Ребро.
 * @returns Точка в клетках и угол оси вдоль стены.
 */
function getEdgePlacement(edge: PlanEdge): { center: PlanCell; angle: number } {
  const canonical = getCanonicalEdge(edge);

  return canonical.side === 'N'
    ? { center: { x: canonical.x + 0.5, y: canonical.y }, angle: 0 }
    : { center: { x: canonical.x, y: canonical.y + 0.5 }, angle: Math.PI / 2 };
}

/**
 * Фактура пола башни и тень кольца стены на нём — полумесяцем сверху слева.
 *
 * @param context Кадр.
 * @param circle Окружность башни.
 */
function drawTowerFloor(context: DrawContext, circle: PlanCircle): void {
  const floor = getTowerFloorPolygon(circle);

  drawTowerBrush(context.graphics, context.theme, circle);
  drawShade(context, floor, shiftPolygon(floor, PLAN_INK.shadeDepth));
}

/**
 * Рисует круглую башню: штрихованное кольцо стены, пол с сеткой внутри.
 *
 * @param context Кадр.
 * @param circle Окружность пола.
 * @param isSelected Выбрана ли башня.
 */
function drawTower(
  context: DrawContext,
  circle: PlanCircle,
  isSelected: boolean,
): void {
  if (circle.sides) {
    drawPolygonTower(context, circle, isSelected);

    return;
  }

  const { graphics, theme, ink, hairline } = context;
  const centerX = circle.cx * CELL;
  const centerY = circle.cy * CELL;
  const inner = circle.r;
  const outer = circle.r + PLAN_SHAPES.towerWallWidth;

  graphics.circle(centerX, centerY, outer * CELL).fill({ color: ink.sheet });

  // Штриховка кольца: короткие косые штрихи от внутренней окружности к
  // внешней со сдвигом по углу — как каменная кладка на картах.
  const count = Math.round((2 * Math.PI * outer) / HATCH_STEP);

  for (let index = 0; index < count; index++) {
    const angle = (index / count) * 2 * Math.PI;
    const skew = HATCH_STEP / outer;

    graphics
      .moveTo(
        centerX + Math.cos(angle) * inner * CELL,
        centerY + Math.sin(angle) * inner * CELL,
      )
      .lineTo(
        centerX + Math.cos(angle + skew) * outer * CELL,
        centerY + Math.sin(angle + skew) * outer * CELL,
      );
  }

  graphics.stroke({
    color: theme.text,
    width: hairline,
    alpha: PLAN_ALPHA.hatch,
  });

  graphics.circle(centerX, centerY, inner * CELL).fill({ color: ink.floor });

  if (isSelected) {
    graphics
      .circle(centerX, centerY, inner * CELL)
      .fill({ color: theme.accent, alpha: PLAN_ALPHA.selected });
  }

  // Сетка пола внутри окружности: концы хорд считаются, маска не нужна.
  for (
    let line = Math.ceil(circle.cx - inner);
    line <= circle.cx + inner;
    line++
  ) {
    const half = Math.sqrt(
      Math.max(0, inner * inner - (line - circle.cx) ** 2),
    );

    graphics
      .moveTo(line * CELL, (circle.cy - half) * CELL)
      .lineTo(line * CELL, (circle.cy + half) * CELL);
  }

  for (
    let line = Math.ceil(circle.cy - inner);
    line <= circle.cy + inner;
    line++
  ) {
    const half = Math.sqrt(
      Math.max(0, inner * inner - (line - circle.cy) ** 2),
    );

    graphics
      .moveTo((circle.cx - half) * CELL, line * CELL)
      .lineTo((circle.cx + half) * CELL, line * CELL);
  }

  graphics.stroke({
    color: theme.grid,
    width: 1,
    pixelLine: true,
    alpha: PLAN_ALPHA.grid,
  });

  drawTowerFloor(context, circle);

  graphics
    .circle(centerX, centerY, inner * CELL)
    .stroke({ color: theme.text, width: context.wallWidth })
    .circle(centerX, centerY, outer * CELL)
    .stroke({ color: theme.text, width: hairline * PLAN_STROKE.wall });
}

/**
 * Стороны многоугольника отрезками.
 *
 * @param vertices Вершины по порядку.
 * @returns Отрезки от каждой вершины к следующей.
 */
function getPolygonSegments(
  vertices: ReadonlyArray<PlanCell>,
): Array<PlanSegment> {
  return vertices.flatMap((from, index) => {
    const to = vertices[(index + 1) % vertices.length];

    return to ? [{ fromX: from.x, fromY: from.y, toX: to.x, toY: to.y }] : [];
  });
}

/**
 * Где линия сетки пересекает выпуклый многоугольник.
 *
 * @param vertices Вершины многоугольника.
 * @param axis Вдоль какой оси идёт линия: 'x' — вертикальная `x = value`.
 * @param value Положение линии.
 * @returns Отрезок внутри многоугольника по другой оси или undefined.
 */
function getPolygonChord(
  vertices: ReadonlyArray<PlanCell>,
  axis: 'x' | 'y',
  value: number,
): { from: number; to: number } | undefined {
  const other = axis === 'x' ? 'y' : 'x';
  const hits: Array<number> = [];

  for (const segment of getPolygonSegments(vertices)) {
    const start = axis === 'x' ? segment.fromX : segment.fromY;
    const end = axis === 'x' ? segment.toX : segment.toY;

    if (start === end || (value - start) * (value - end) > 0) {
      continue;
    }

    const share = (value - start) / (end - start);
    const from = other === 'x' ? segment.fromX : segment.fromY;
    const to = other === 'x' ? segment.toX : segment.toY;

    hits.push(from + (to - from) * share);
  }

  return hits.length < 2
    ? undefined
    : { from: Math.min(...hits), to: Math.max(...hits) };
}

/**
 * Многоугольная башня: стена полосой вокруг пола со штриховкой, как у
 * круглой, и сетка пола внутри.
 *
 * @param context Кадр.
 * @param circle Окружность многоугольной башни.
 * @param isSelected Выбрана ли башня.
 */
function drawPolygonTower(
  context: DrawContext,
  circle: PlanCircle,
  isSelected: boolean,
): void {
  const { graphics, theme, ink, hairline } = context;
  const apothem = getTowerApothem(circle);
  const wall = PLAN_SHAPES.towerWallWidth;
  const inner = getTowerPolygon(circle, apothem);
  const outer = getTowerPolygon(circle, apothem + wall);

  /**
   * Вершины многоугольника в пикселях холста подряд, как ждёт `poly`.
   *
   * @param points Вершины в клетках.
   * @returns Координаты x и y по очереди.
   */
  const toPixels = (points: ReadonlyArray<PlanCell>): Array<number> =>
    points.flatMap((point) => [point.x * CELL, point.y * CELL]);

  graphics.poly(toPixels(outer)).fill({ color: ink.sheet });

  // Штриховка полосы: косые штрихи от внутренней стороны к внешней.
  for (const segment of getPolygonSegments(inner)) {
    const length = Math.hypot(
      segment.toX - segment.fromX,
      segment.toY - segment.fromY,
    );

    const alongX = (segment.toX - segment.fromX) / length;
    const alongY = (segment.toY - segment.fromY) / length;
    // Вершины идут по часовой, наружу смотрит левая нормаль в осях холста.
    const outX = alongY;
    const outY = -alongX;

    for (let offset = 0; offset < length; offset += HATCH_STEP) {
      const pointX = segment.fromX + alongX * offset;
      const pointY = segment.fromY + alongY * offset;

      graphics
        .moveTo(pointX * CELL, pointY * CELL)
        .lineTo(
          (pointX + alongX * HATCH_STEP + outX * wall) * CELL,
          (pointY + alongY * HATCH_STEP + outY * wall) * CELL,
        );
    }
  }

  graphics.stroke({
    color: theme.text,
    width: hairline,
    alpha: PLAN_ALPHA.hatch,
  });

  graphics.poly(toPixels(inner)).fill({ color: ink.floor });

  if (isSelected) {
    graphics
      .poly(toPixels(inner))
      .fill({ color: theme.accent, alpha: PLAN_ALPHA.selected });
  }

  for (const axis of ['x', 'y'] as const) {
    const center = axis === 'x' ? circle.cx : circle.cy;

    for (
      let line = Math.ceil(center - circle.r);
      line <= center + circle.r;
      line++
    ) {
      const chord = getPolygonChord(inner, axis, line);

      if (!chord) {
        continue;
      }

      if (axis === 'x') {
        graphics
          .moveTo(line * CELL, chord.from * CELL)
          .lineTo(line * CELL, chord.to * CELL);
      } else {
        graphics
          .moveTo(chord.from * CELL, line * CELL)
          .lineTo(chord.to * CELL, line * CELL);
      }
    }
  }

  graphics.stroke({
    color: theme.grid,
    width: 1,
    pixelLine: true,
    alpha: PLAN_ALPHA.grid,
  });

  drawTowerFloor(context, circle);

  graphics
    .poly(toPixels(inner))
    .stroke({ color: theme.text, width: context.wallWidth })
    .poly(toPixels(outer))
    .stroke({ color: theme.text, width: hairline * PLAN_STROKE.wall });
}

/**
 * Толстая стена квадратной башни по её краю: полоса толщиной со стену
 * круглой башни, с обводкой и той же штриховкой, что у кольца. Полоса идёт
 * по рёбрам клеток, как обычная стена, — двери и окна встают в неё так же.
 *
 * @param context Кадр.
 * @param room Квадратная башня.
 * @param level Этаж.
 */
function drawSquareTowerWall(
  context: DrawContext,
  room: PlanRoom,
  level: number,
): void {
  const { graphics, theme, ink, hairline } = context;
  const band = PLAN_SHAPES.towerWallWidth;
  const outline = hairline * PLAN_STROKE.wall;

  const segments = getBoundarySegments(
    new Map(room.cells.map((cell) => [getCellKey(cell.x, cell.y), room])),
    level,
    'wall',
  );

  // Квадратные концы закрывают углы: обводка — широкой линией цвета стен,
  // полоса — линией цвета бумаги поверх неё.
  traceSegments(graphics, segments);

  graphics.stroke({
    color: theme.text,
    width: band * CELL + outline * 2,
    cap: 'square',
  });

  traceSegments(graphics, segments);

  graphics.stroke({
    color: ink.sheet,
    width: band * CELL,
    cap: 'square',
  });

  for (const segment of segments) {
    const length = Math.hypot(
      segment.toX - segment.fromX,
      segment.toY - segment.fromY,
    );

    const alongX = (segment.toX - segment.fromX) / length;
    const alongY = (segment.toY - segment.fromY) / length;

    for (let offset = 0; offset < length; offset += HATCH_STEP) {
      const pointX = segment.fromX + alongX * offset;
      const pointY = segment.fromY + alongY * offset;

      // Поперёк полосы со сдвигом вдоль неё — как штрихи кольца башни.
      graphics
        .moveTo(
          (pointX - alongY * (band / 2)) * CELL,
          (pointY + alongX * (band / 2)) * CELL,
        )
        .lineTo(
          (pointX + alongX * HATCH_STEP + alongY * (band / 2)) * CELL,
          (pointY + alongY * HATCH_STEP - alongX * (band / 2)) * CELL,
        );
    }
  }

  graphics.stroke({
    color: theme.text,
    width: hairline,
    alpha: PLAN_ALPHA.hatch,
  });
}

/** Сколько ступеней в витке винтовой лестницы. */
const SPIRAL_STEPS = 10;
/** Какую долю круга занимают ступени винтовой лестницы, радианы. */
const SPIRAL_SWEEP = (Math.PI * 5) / 3;

/**
 * Рисует винтовую лестницу: круг, центральный столб, ступени-клинья на
 * пять шестых витка (остаток — площадка) и дугу со стрелкой по ходу подъёма.
 * Первая ступень смотрит в сторону `direction`, подъём идёт по часовой.
 *
 * @param context Кадр.
 * @param stair Лестница.
 */
function drawSpiralStair(context: DrawContext, stair: PlanStair): void {
  const { graphics, theme, ink, hairline } = context;
  const centerX = (stair.x + stair.width / 2) * CELL;
  const centerY = (stair.y + stair.height / 2) * CELL;

  const radius =
    (Math.min(stair.width, stair.height) / 2 - PLAN_STAIR_INSET) * CELL;

  const newel = Math.min(
    PLAN_SPIRAL.newel * CELL,
    radius * PLAN_SPIRAL.newelShare,
  );

  const [unitX, unitY] = DIRECTION_VECTORS[stair.direction];
  const start = Math.atan2(unitY, unitX);

  graphics
    .circle(centerX, centerY, radius)
    .fill({ color: ink.floor })
    .stroke({ color: theme.text, width: hairline * PLAN_STROKE.detail });

  for (let index = 0; index <= SPIRAL_STEPS; index++) {
    const angle = start + (index / SPIRAL_STEPS) * SPIRAL_SWEEP;

    graphics
      .moveTo(
        centerX + Math.cos(angle) * newel,
        centerY + Math.sin(angle) * newel,
      )
      .lineTo(
        centerX + Math.cos(angle) * radius,
        centerY + Math.sin(angle) * radius,
      );
  }

  graphics.stroke({ color: theme.text, width: hairline });

  const path = radius * PLAN_SPIRAL.path;
  const end = start + SPIRAL_SWEEP;
  const tipX = centerX + Math.cos(end) * path;
  const tipY = centerY + Math.sin(end) * path;
  // Касательная по часовой стрелке и нормаль к ней — для наконечника.
  const alongX = -Math.sin(end);
  const alongY = Math.cos(end);

  const wing = Math.min(
    PLAN_SPIRAL.wing * CELL,
    radius * PLAN_SPIRAL.wingShare,
  );

  graphics
    .moveTo(centerX + Math.cos(start) * path, centerY + Math.sin(start) * path)
    .arc(centerX, centerY, path, start, end)
    .moveTo(
      tipX - alongX * wing + Math.cos(end) * wing * PLAN_SPIRAL.wingSpread,
      tipY - alongY * wing + Math.sin(end) * wing * PLAN_SPIRAL.wingSpread,
    )
    .lineTo(tipX, tipY)
    .lineTo(
      tipX - alongX * wing - Math.cos(end) * wing * PLAN_SPIRAL.wingSpread,
      tipY - alongY * wing - Math.sin(end) * wing * PLAN_SPIRAL.wingSpread,
    )
    .stroke({ color: theme.text, width: hairline * PLAN_STROKE.spiralArrow });

  graphics.circle(centerX, centerY, newel).fill({ color: theme.text });
}

/**
 * Рисует лестницу: ступени поперёк подъёма и стрелку, у винтовой — круг со
 * ступенями-клиньями. Подпись «Вверх» или «Вниз» — у нижнего конца.
 *
 * @param context Кадр.
 * @param stair Лестница.
 */
function drawStair(context: DrawContext, stair: PlanStair): void {
  const { graphics, theme, ink, hairline } = context;
  const left = stair.x * CELL;
  const top = stair.y * CELL;
  const width = stair.width * CELL;
  const height = stair.height * CELL;
  const isVertical = stair.direction === 'N' || stair.direction === 'S';
  const centerX = stair.x + stair.width / 2;
  const centerY = stair.y + stair.height / 2;

  const caption =
    stair.toLevel > stair.level ? PLAN_LABELS.stairUp : PLAN_LABELS.stairDown;

  const note = { color: theme.text, size: LABEL_SIZES.note, isBold: true };

  if (stair.kind === 'SPIRAL') {
    drawSpiralStair(context, stair);

    context.addLabel(
      caption,
      {
        x: centerX,
        y: stair.y + stair.height + PLAN_STAIR_LABEL_OFFSET.spiral,
      },
      note,
    );

    return;
  }

  graphics
    .rect(left, top, width, height)
    .fill({ color: ink.floor })
    .stroke({ color: theme.text, width: hairline * PLAN_STROKE.detail });

  const along = isVertical ? stair.height : stair.width;
  const steps = Math.max(3, Math.round(along * PLAN_SHAPES.stepsPerCell));

  for (let index = 1; index < steps; index++) {
    const share = index / steps;

    if (isVertical) {
      graphics
        .moveTo(left, top + share * height)
        .lineTo(left + width, top + share * height);
    } else {
      graphics
        .moveTo(left + share * width, top)
        .lineTo(left + share * width, top + height);
    }
  }

  graphics.stroke({ color: theme.text, width: hairline });

  const [unitX, unitY] = DIRECTION_VECTORS[stair.direction];
  const reach = (along / 2) * PLAN_STAIR_ARROW.reach;
  const tipX = centerX + unitX * reach;
  const tipY = centerY + unitY * reach;
  const wing = PLAN_STAIR_ARROW.wing;

  graphics
    .moveTo((centerX - unitX * reach) * CELL, (centerY - unitY * reach) * CELL)
    .lineTo(tipX * CELL, tipY * CELL)
    .moveTo(
      (tipX - unitX * wing - unitY * wing) * CELL,
      (tipY - unitY * wing + unitX * wing) * CELL,
    )
    .lineTo(tipX * CELL, tipY * CELL)
    .lineTo(
      (tipX - unitX * wing + unitY * wing) * CELL,
      (tipY - unitY * wing - unitX * wing) * CELL,
    )
    .stroke({ color: theme.text, width: hairline * PLAN_STROKE.outline });

  context.addLabel(
    caption,
    {
      x: centerX - unitX * (stair.width / 2 + PLAN_STAIR_LABEL_OFFSET.alongX),
      y: centerY - unitY * (stair.height / 2 + PLAN_STAIR_LABEL_OFFSET.alongY),
    },
    note,
  );
}

/**
 * Лестница с другого этажа, которая приходит сюда: пунктирная рамка, у
 * винтовой — пунктирный круг.
 *
 * @param context Кадр.
 * @param stair Лестница.
 */
function drawArrivingStair(context: DrawContext, stair: PlanStair): void {
  const { graphics, theme, hairline } = context;

  if (stair.kind === 'SPIRAL') {
    traceDashedCircle(graphics, {
      cx: stair.x + stair.width / 2,
      cy: stair.y + stair.height / 2,
      r: Math.min(stair.width, stair.height) / 2 - PLAN_STAIR_INSET,
    });

    graphics.stroke({
      color: theme.muted,
      width: hairline * PLAN_STROKE.detail,
    });

    context.addLabel(
      stair.toLevel > stair.level ? PLAN_LABELS.stairDown : PLAN_LABELS.stairUp,
      { x: stair.x + stair.width / 2, y: stair.y + stair.height / 2 },
      { color: theme.muted, size: LABEL_SIZES.note, isBold: true },
    );

    return;
  }

  const inset = PLAN_STAIR_INSET;
  const right = stair.x + stair.width - inset;
  const bottom = stair.y + stair.height - inset;
  const left = stair.x + inset;
  const top = stair.y + inset;

  for (const segment of [
    { fromX: left, fromY: top, toX: right, toY: top },
    { fromX: right, fromY: top, toX: right, toY: bottom },
    { fromX: right, fromY: bottom, toX: left, toY: bottom },
    { fromX: left, fromY: bottom, toX: left, toY: top },
  ]) {
    traceDashedLine(graphics, segment);
  }

  graphics.stroke({ color: theme.muted, width: hairline * PLAN_STROKE.detail });

  context.addLabel(
    stair.toLevel > stair.level ? PLAN_LABELS.stairDown : PLAN_LABELS.stairUp,
    { x: stair.x + stair.width / 2, y: stair.y + stair.height / 2 },
    { color: theme.muted, size: LABEL_SIZES.note, isBold: true },
  );
}

/**
 * Защитная стена: клетки с косой штриховкой и обводкой по краю. Ворота —
 * проём без штриховки с косяками по краям и двумя створками поперёк прохода.
 *
 * @param context Кадр.
 * @param document План.
 */
function drawDefenseWalls(context: DrawContext, document: PlanDocument): void {
  const { graphics, theme, hairline } = context;

  const gates = new Set(
    document.defenseGates.map((cell) => getCellKey(cell.x, cell.y)),
  );

  const solid = document.defenseWalls.filter(
    (cell) => !gates.has(getCellKey(cell.x, cell.y)),
  );

  const cells = new Set(solid.map((cell) => getCellKey(cell.x, cell.y)));

  for (const cell of solid) {
    graphics.rect(cell.x * CELL, cell.y * CELL, CELL, CELL);
  }

  graphics.fill({ color: theme.shade, alpha: PLAN_ALPHA.shade });

  for (const cell of solid) {
    for (let offset = HATCH_STEP * 2; offset < 2; offset += HATCH_STEP * 2) {
      const startX = Math.max(0, offset - 1);
      const startY = Math.min(1, offset);
      const endX = Math.min(1, offset);
      const endY = Math.max(0, offset - 1);

      graphics
        .moveTo((cell.x + startX) * CELL, (cell.y + startY) * CELL)
        .lineTo((cell.x + endX) * CELL, (cell.y + endY) * CELL);
    }
  }

  graphics.stroke({
    color: theme.text,
    width: hairline,
    alpha: PLAN_ALPHA.solidHatch,
  });

  for (const cell of solid) {
    const sides: Array<[boolean, number, number, number, number]> = [
      [!cells.has(getCellKey(cell.x, cell.y - 1)), 0, 0, 1, 0],
      [!cells.has(getCellKey(cell.x, cell.y + 1)), 0, 1, 1, 1],
      [!cells.has(getCellKey(cell.x - 1, cell.y)), 0, 0, 0, 1],
      [!cells.has(getCellKey(cell.x + 1, cell.y)), 1, 0, 1, 1],
    ];

    for (const [isOuter, fromX, fromY, toX, toY] of sides) {
      if (isOuter) {
        graphics
          .moveTo((cell.x + fromX) * CELL, (cell.y + fromY) * CELL)
          .lineTo((cell.x + toX) * CELL, (cell.y + toY) * CELL);
      }
    }
  }

  graphics.stroke({ color: theme.text, width: hairline * PLAN_STROKE.outline });

  const walls = new Set(
    document.defenseWalls.map((cell) => getCellKey(cell.x, cell.y)),
  );

  for (const gate of document.defenseGates) {
    drawDefenseGate(context, gate, walls, gates);
  }
}

/**
 * Ворота в клетке защитной стены. Стена идёт вдоль соседних клеток стены,
 * проход — поперёк неё; створки сходятся посередине клетки.
 *
 * @param context Кадр.
 * @param gate Клетка ворот.
 * @param walls Ключи всех клеток стены, с воротами.
 * @param gates Ключи клеток с воротами.
 */
function drawDefenseGate(
  context: DrawContext,
  gate: PlanCell,
  walls: ReadonlySet<string>,
  gates: ReadonlySet<string>,
): void {
  const { graphics, theme, ink, hairline } = context;

  const isAlongX =
    walls.has(getCellKey(gate.x - 1, gate.y))
    || walls.has(getCellKey(gate.x + 1, gate.y))
    || !(
      walls.has(getCellKey(gate.x, gate.y - 1))
      || walls.has(getCellKey(gate.x, gate.y + 1))
    );

  const left = gate.x * CELL;
  const top = gate.y * CELL;
  const middle = 0.5 * CELL;
  const leaf = PLAN_GATE_LEAF * CELL;
  const outline = { color: theme.text, width: hairline * PLAN_STROKE.outline };

  graphics
    .rect(left, top, CELL, CELL)
    .fill({ color: ink.floor, alpha: PLAN_ALPHA.gateBackground });

  if (isAlongX) {
    graphics
      .rect(left + hairline, top + middle - leaf, middle - hairline, leaf)
      .rect(left + middle, top + middle - leaf, middle - hairline, leaf)
      .fill({ color: theme.shade })
      .stroke(outline);
  } else {
    graphics
      .rect(left + middle - leaf, top + hairline, leaf, middle - hairline)
      .rect(left + middle - leaf, top + middle, leaf, middle - hairline)
      .fill({ color: theme.shade })
      .stroke(outline);
  }

  // Косяки — везде, кроме стыка с соседними воротами: широкие ворота из
  // нескольких клеток читаются одним проёмом.
  const sides: Array<[number, number, number, number, number, number]> =
    isAlongX
      ? [
          [-1, 0, 0, 0, 0, 1],
          [1, 0, 1, 0, 1, 1],
        ]
      : [
          [0, -1, 0, 0, 1, 0],
          [0, 1, 0, 1, 1, 1],
        ];

  for (const [stepX, stepY, fromX, fromY, toX, toY] of sides) {
    if (!gates.has(getCellKey(gate.x + stepX, gate.y + stepY))) {
      graphics
        .moveTo((gate.x + fromX) * CELL, (gate.y + fromY) * CELL)
        .lineTo((gate.x + toX) * CELL, (gate.y + toY) * CELL);
    }
  }

  graphics.stroke({ color: theme.text, width: hairline * PLAN_STROKE.bold });
}

/**
 * Тень ближайшего нижнего этажа пунктиром — чтобы совмещать стены и лестницы.
 *
 * @param graphics Слой бумаги.
 * @param theme Цвета темы.
 * @param document План.
 * @param level Текущий этаж.
 */
function drawLevelBelow(
  graphics: Graphics,
  theme: PlanTheme,
  document: PlanDocument,
  level: number,
): void {
  const below = document.levels
    .filter((planLevel) => planLevel < level)
    .sort((first, second) => second - first)[0];

  if (below === undefined) {
    return;
  }

  const occupancy = getOccupancy(document, below);

  for (const segment of getBoundarySegments(occupancy, below, 'wall')) {
    traceDashedLine(graphics, segment);
  }

  for (const room of document.rooms) {
    if (room.level !== below || !room.shape) {
      continue;
    }

    const { shape } = room;

    if (shape.sides) {
      const ring = getTowerApothem(shape) + PLAN_SHAPES.towerWallWidth / 2;

      for (const segment of getPolygonSegments(getTowerPolygon(shape, ring))) {
        traceDashedLine(graphics, segment);
      }
    } else {
      traceDashedCircle(graphics, {
        ...shape,
        r: shape.r + PLAN_SHAPES.towerWallWidth / 2,
      });
    }
  }

  graphics.stroke({
    color: theme.muted,
    width: PLAN_STROKE.medium,
    alpha: PLAN_ALPHA.shade,
  });
}

/**
 * Подсветка выбранных комнат поверх пола: сам пол лежит на слое бумаги.
 *
 * @param context Кадр.
 * @param rooms Комнаты этажа.
 * @param selectedRooms Выбранные комнаты.
 */
function drawSelectedFloors(
  context: DrawContext,
  rooms: ReadonlyArray<PlanRoom>,
  selectedRooms: ReadonlySet<string>,
): void {
  for (const room of rooms) {
    if (room.kind === 'TOWER' || !selectedRooms.has(room.id)) {
      continue;
    }

    for (const cell of room.cells) {
      context.graphics.rect(cell.x * CELL, cell.y * CELL, CELL, CELL);
    }

    context.graphics.fill({
      color: context.theme.accent,
      alpha: PLAN_ALPHA.selected,
    });
  }
}

/**
 * Стены по границам комнат и пунктир по краю дворов.
 *
 * @param context Кадр.
 * @param occupancy Клетки этажа.
 * @param level Этаж.
 */
function drawWalls(
  context: DrawContext,
  occupancy: PlanOccupancy,
  level: number,
): void {
  const { graphics, theme } = context;

  for (const segment of getBoundarySegments(occupancy, level, 'wall')) {
    graphics
      .moveTo(segment.fromX * CELL, segment.fromY * CELL)
      .lineTo(segment.toX * CELL, segment.toY * CELL);
  }

  graphics.stroke({
    color: theme.text,
    width: context.wallWidth,
    cap: 'square',
  });

  for (const segment of getBoundarySegments(occupancy, level, 'edge')) {
    const length = Math.hypot(
      segment.toX - segment.fromX,
      segment.toY - segment.fromY,
    );

    for (let offset = DOTS.step / 2; offset < length; offset += DOTS.step) {
      const share = offset / length;

      graphics.circle(
        (segment.fromX + (segment.toX - segment.fromX) * share) * CELL,
        (segment.fromY + (segment.toY - segment.fromY) * share) * CELL,
        Math.max(DOTS.radius * CELL, context.hairline),
      );
    }
  }

  graphics.fill({ color: theme.text });
}

/**
 * Подписи комнат: название и, если стоит сооружение, его площадь. Каждая
 * ищет в комнате место, свободное от мебели, лестниц и других подписей.
 *
 * @param context Кадр.
 * @param rooms Комнаты этажа.
 * @param scene Сцена.
 */
function drawRoomLabels(
  context: DrawContext,
  rooms: ReadonlyArray<PlanRoom>,
  scene: PlanScene,
): void {
  const { theme, scale } = context;
  const obstacles = getLabelObstacles(scene.document, scene.level);
  // Сколько клеток занимает пиксель экрана: подпись держит размер на экране.
  const pixel = 1 / (CELL * scale);
  const line = LABEL_SIZES.room * PLAN_LABEL_LINE_HEIGHT * pixel;

  /**
   * Название комнаты одной строкой, а если ей тесно — двумя.
   *
   * @param room Комната.
   * @param findPlace Ищет место подписи с таким числом строк.
   * @returns Подпись и её место или undefined у пустой комнаты.
   */
  const createRoomCaption = (
    room: PlanRoom,
    findPlace: (label: Text, lineCount: number) => PlanLabelPlace | undefined,
  ): RoomCaption | undefined => {
    const style = {
      color: theme.text,
      size: LABEL_SIZES.room,
      isBold: true,
    };

    const label = context.createLabel(room.name, style);
    const place = findPlace(label, 1);

    if (!place) {
      label.destroy();

      return undefined;
    }

    const wrappedName = place.overlap > 0 ? wrapRoomName(room.name) : undefined;

    if (wrappedName) {
      const wrappedLabel = context.createLabel(wrappedName, style);
      const wrappedPlace = findPlace(wrappedLabel, 2);

      if (wrappedPlace && wrappedPlace.overlap < place.overlap) {
        label.destroy();

        return { label: wrappedLabel, place: wrappedPlace, lineCount: 2 };
      }

      wrappedLabel.destroy();
    }

    return { label, place, lineCount: 1 };
  };

  for (const room of rooms) {
    if (room.kind === 'CORRIDOR' && !room.facilityId) {
      continue;
    }

    const facilityArea = room.facilityId
      ? scene.facilityAreas.get(room.facilityId)
      : undefined;

    const area = facilityArea
      ? context.createLabel(
          fillTemplate(PLAN_LABELS.areaLabel, {
            used: facilityArea.used,
            max: facilityArea.squares,
          }),
          {
            color:
              facilityArea.used > facilityArea.squares
                ? theme.error
                : theme.muted,
            size: LABEL_SIZES.note,
            isBold: false,
          },
        )
      : undefined;

    const areaHeight = area ? line : 0;

    const caption = createRoomCaption(room, (label, lineCount) =>
      placeRoomLabel(
        room,
        {
          width: Math.max(label.width, area?.width ?? 0) * pixel,
          height: line * lineCount + areaHeight,
        },
        [...obstacles, ...context.labelBounds],
      ),
    );

    if (!caption) {
      area?.destroy();

      continue;
    }

    const { label, place, lineCount } = caption;
    const { point, shrink } = place;

    // Название и площадь вместе стоят по середине места: название сдвинуто
    // вверх на половину строки площади, площадь вниз — на половину названия.
    context.putLabel(
      label,
      { x: point.x, y: point.y - (areaHeight * shrink) / 2 },
      shrink,
    );

    if (area) {
      context.putLabel(
        area,
        { x: point.x, y: point.y + (line * lineCount * shrink) / 2 },
        Math.max(shrink, PLAN_LABEL_MIN_SIZE / LABEL_SIZES.note),
      );
    }
  }
}

/**
 * Кадр для функций рисования.
 *
 * @param graphics Слой линий.
 * @param labels Слой подписей.
 * @param theme Цвета темы.
 * @param scale Текущий масштаб холста.
 * @param createText Конструктор подписей.
 * @returns Кадр.
 */
function createContext(
  graphics: Graphics,
  labels: Container,
  theme: PlanTheme,
  scale: number,
  createText: TextFactory,
): DrawContext {
  graphics.clear();

  for (const label of labels.removeChildren()) {
    label.destroy();
  }

  const labelBounds: Array<PlanBounds> = [];

  /**
   * Создаёт подпись, не ставя её на холст.
   *
   * @param text Текст.
   * @param style Цвет, размер и начертание.
   * @returns Подпись; её размер — в пикселях экрана.
   */
  const createLabel = (text: string, style: PlanTextStyle): Text => {
    const label = createText(text, style);

    label.anchor.set(0.5);

    return label;
  };

  /**
   * Ставит подпись. Она держит размер на экране при любом масштабе: масштаб
   * слоя компенсируется обратным масштабом самой подписи.
   *
   * @param label Подпись.
   * @param point Середина в клетках.
   * @param shrink Во сколько раз уменьшить.
   */
  const putLabel = (label: Text, point: PlanCell, shrink: number): void => {
    const size = {
      width: (label.width * shrink) / (CELL * scale),
      height: (label.height * shrink) / (CELL * scale),
    };

    labelBounds.push(getLabelBounds(point, size));
    label.scale.set(shrink / scale);
    label.position.set(point.x * CELL, point.y * CELL);
    labels.addChild(label);
  };

  return {
    graphics,
    theme,
    ink: getPlanInk(theme),
    scale,
    wallWidth: Math.max(
      PLAN_SHAPES.wallWidth * CELL,
      PLAN_WALL_MIN_PIXELS / scale,
    ),
    hairline: 1 / scale,
    labelBounds,
    createLabel,
    putLabel,
    addLabel: (text, point, style) =>
      putLabel(createLabel(text, style), point, 1),
  };
}

/**
 * Рисует бумагу этажа: скалу, пол и тени стен. Штрихов много, поэтому слой
 * перерисовывается, только когда меняются комнаты, этаж или тема.
 *
 * @param layers Слои холста.
 * @param scene Что рисовать.
 * @param theme Цвета темы.
 */
export function drawPlanPaper(
  layers: PlanLayers,
  scene: PlanScene,
  theme: PlanTheme,
): void {
  const { document, level } = scene;

  drawPaper(layers.paper, {
    rooms: document.rooms.filter((room) => room.level === level),
    occupancy: getOccupancy(document, level),
    level,
    facilityColors: scene.facilityColors,
    theme,
    drawBelow: () => drawLevelBelow(layers.paper, theme, document, level),
  });
}

/**
 * Рисует содержимое этажа поверх бумаги: стены, башни, лестницы, мебель,
 * двери и подписи.
 *
 * @param layers Слои холста.
 * @param scene Что рисовать.
 * @param theme Цвета темы.
 * @param scale Текущий масштаб холста — толщина линий не должна от него зависеть.
 * @param createText Конструктор подписей.
 */
export function drawPlan(
  layers: PlanLayers,
  scene: PlanScene,
  theme: PlanTheme,
  scale: number,
  createText: TextFactory,
): void {
  const { content, labels } = layers;
  const { document, level } = scene;
  const context = createContext(content, labels, theme, scale, createText);
  const rooms = document.rooms.filter((room) => room.level === level);
  const occupancy = getOccupancy(document, level);
  const selectedRooms = getSelectedIds(scene.selection, 'room');

  if (level === PLAN_GROUND_LEVEL) {
    drawDefenseWalls(context, document);
  }

  drawSelectedFloors(context, rooms, selectedRooms);
  drawWalls(context, occupancy, level);

  for (const room of rooms) {
    if (room.kind === 'SQUARE_TOWER') {
      drawSquareTowerWall(context, room, level);
    } else if (room.shape) {
      drawTower(context, room.shape, selectedRooms.has(room.id));
    }
  }

  for (const stair of document.stairs) {
    if (stair.toLevel === level) {
      drawArrivingStair(context, stair);
    }
  }

  for (const stair of document.stairs) {
    if (stair.level === level) {
      drawStair(context, stair);
    }
  }

  for (const column of document.columns) {
    if (column.level === level) {
      drawColumn(context, column);
    }
  }

  for (const furniture of sortFurnitureByLayer(document.furniture)) {
    if (furniture.level === level) {
      drawFurniture(context, furniture);
    }
  }

  const towerWallContext = {
    ...context,
    wallWidth: PLAN_SHAPES.towerWallWidth * CELL,
  };

  /**
   * Кадр для двери или окна: в стене квадратной башни они шире, по её
   * толщине.
   *
   * @param edge Ребро.
   * @returns Кадр.
   */
  const getEdgeContext = (edge: PlanEdge): DrawContext =>
    getEdgeCells(edge).some(
      (cell) =>
        occupancy.get(getCellKey(cell.x, cell.y))?.kind === 'SQUARE_TOWER',
    )
      ? towerWallContext
      : context;

  for (const door of document.doors) {
    if (door.level === level) {
      const { center, angle } = getEdgePlacement(door);

      drawDoor(getEdgeContext(door), center, angle, door.kind);
    }
  }

  for (const window of document.windows) {
    if (window.level === level) {
      const { center, angle } = getEdgePlacement(window);

      drawWindow(getEdgeContext(window), center, angle);
    }
  }

  for (const opening of document.towerOpenings) {
    const tower = rooms.find((room) => room.id === opening.roomId);

    if (!tower?.shape) {
      continue;
    }

    const center = getTowerRingPoint(tower.shape, opening.angle);
    const angle = (opening.angle * Math.PI) / 180 + Math.PI / 2;

    if (opening.type === 'WINDOW') {
      drawWindow(towerWallContext, center, angle);
    } else if (opening.kind) {
      drawDoor(towerWallContext, center, angle, opening.kind);
    }
  }

  drawRoomLabels(context, rooms, scene);
}

/**
 * Рисует подсказки поверх плана: выбранное, черновик жеста, место под
 * указателем и указатели соавторов. Меняется на каждое движение мыши, поэтому
 * живёт отдельно от самого плана.
 *
 * @param layers Слои холста.
 * @param scene Что рисовать.
 * @param theme Цвета темы.
 * @param scale Текущий масштаб холста.
 * @param createText Конструктор подписей.
 */
export function drawPlanHints(
  layers: PlanLayers,
  scene: PlanScene,
  theme: PlanTheme,
  scale: number,
  createText: TextFactory,
): void {
  const context = createContext(
    layers.overlay,
    layers.overlayLabels,
    theme,
    scale,
    createText,
  );

  drawSelection(context, scene);
  drawOverlay(context, scene, getOccupancy(scene.document, scene.level));
  drawCursors(context, scene.cursors);
}

/**
 * Рисует колонну с тенью.
 *
 * @param context Кадр.
 * @param column Середина колонны в клетках.
 */
function drawColumn(context: DrawContext, column: PlanCell): void {
  const radius = PLAN_SHAPES.columnRadius;

  const shape = getEllipsePolygon(
    column.x - radius,
    column.y - radius,
    radius * 2,
    radius * 2,
  );

  drawShade(context, shiftPolygon(shape, PLAN_INK.objectShade), shape);

  context.graphics
    .circle(column.x * CELL, column.y * CELL, radius * CELL)
    .fill({ color: context.ink.object })
    .stroke({
      color: context.theme.text,
      width: context.hairline * PLAN_STROKE.outline,
    });
}

/**
 * Подсветка выбранного: контур комнат цветом акцента поверх стен (круглые и
 * многоугольные башни подсвечивает их кольцо), рамки лестниц, предметов
 * интерьера и колонн.
 *
 * @param context Кадр со слоем подсказок.
 * @param scene Сцена.
 */
function drawSelection(context: DrawContext, scene: PlanScene): void {
  const { graphics, theme, hairline } = context;
  const { document, level, selection } = scene;
  const roomIds = getSelectedIds(selection, 'room');

  for (const room of document.rooms) {
    if (room.level !== level || !roomIds.has(room.id) || room.shape) {
      continue;
    }

    // Комната отдельно от соседей: контур идёт по всей её границе, у двора
    // тоже — поэтому вид для расчёта границы обычный.
    const outlined: PlanRoom = { ...room, kind: 'ROOM' };

    const alone = new Map(
      room.cells.map((cell) => [getCellKey(cell.x, cell.y), outlined]),
    );

    for (const segment of getBoundarySegments(alone, level, 'wall')) {
      graphics
        .moveTo(segment.fromX * CELL, segment.fromY * CELL)
        .lineTo(segment.toX * CELL, segment.toY * CELL);
    }
  }

  graphics.stroke({
    color: theme.accent,
    width: hairline * PLAN_STROKE.bold,
    cap: 'square',
  });

  const stairIds = getSelectedIds(selection, 'stair');
  const furnitureIds = getSelectedIds(selection, 'furniture');
  const columnIds = getSelectedIds(selection, 'column');
  const frame = { color: theme.accent, width: hairline * PLAN_STROKE.outline };
  const fill = { color: theme.accent, alpha: PLAN_ALPHA.selected };

  for (const stair of document.stairs) {
    if (stair.level === level && stairIds.has(stair.id)) {
      graphics
        .rect(
          stair.x * CELL,
          stair.y * CELL,
          stair.width * CELL,
          stair.height * CELL,
        )
        .fill(fill)
        .stroke(frame);
    }
  }

  for (const furniture of document.furniture) {
    if (furniture.level === level && furnitureIds.has(furniture.id)) {
      const { width, depth } = getFurnitureSize(furniture);

      graphics
        .rect(
          furniture.x * CELL,
          furniture.y * CELL,
          width * CELL,
          depth * CELL,
        )
        .fill(fill)
        .stroke(frame);
    }
  }

  for (const column of document.columns) {
    if (column.level === level && columnIds.has(column.id)) {
      graphics
        .circle(
          column.x * CELL,
          column.y * CELL,
          PLAN_SHAPES.columnRadius * CELL + hairline * PLAN_STROKE.bold,
        )
        .stroke(frame);
    }
  }
}

/**
 * Указатели соавторов: точка их цвета и имя рядом.
 *
 * @param context Кадр со слоем подсказок.
 * @param cursors Указатели.
 */
function drawCursors(
  context: DrawContext,
  cursors: ReadonlyArray<PlanCursor>,
): void {
  const { graphics, hairline, theme } = context;

  for (const { point, name, color } of cursors) {
    graphics
      .circle(point.x * CELL, point.y * CELL, hairline * PLAN_CURSOR.dotRadius)
      .fill({ color })
      .stroke({
        color: theme.background,
        width: hairline * PLAN_STROKE.outline,
      });

    // Имя — под точкой, чтобы не закрывать место, куда указывают. Отступ
    // задан в пикселях экрана и переведён в клетки.
    context.addLabel(
      name,
      { x: point.x, y: point.y + (hairline * PLAN_CURSOR.nameOffset) / CELL },
      { color, size: LABEL_SIZES.note, isBold: true },
    );
  }
}

/**
 * Подсказки поверх плана: черновик жеста и место под указателем.
 *
 * @param context Кадр со слоем подсказок.
 * @param scene Сцена.
 * @param occupancy Клетки этажа.
 */
function drawOverlay(
  context: DrawContext,
  scene: PlanScene,
  occupancy: PlanOccupancy,
): void {
  const { graphics, theme, hairline } = context;
  const { preview, hoverPoint } = scene;
  const accent = { color: theme.accent, width: hairline * PLAN_STROKE.outline };

  if (preview?.kind === 'rect') {
    const left = Math.min(preview.from.x, preview.to.x);
    const top = Math.min(preview.from.y, preview.to.y);
    const width = Math.abs(preview.to.x - preview.from.x) + 1;
    const height = Math.abs(preview.to.y - preview.from.y) + 1;

    graphics
      .rect(left * CELL, top * CELL, width * CELL, height * CELL)
      .fill({ color: theme.accent, alpha: PLAN_ALPHA.preview })
      .stroke(accent);

    if (preview.label) {
      context.addLabel(
        preview.label,
        { x: left + width / 2, y: top - 0.5 },
        {
          color: theme.accent,
          size: LABEL_SIZES.note,
          isBold: true,
        },
      );
    }

    return;
  }

  if (preview?.kind === 'circle') {
    const { circle } = preview;

    if (circle.sides) {
      graphics.poly(
        getTowerPolygon(circle, getTowerApothem(circle)).flatMap((point) => [
          point.x * CELL,
          point.y * CELL,
        ]),
      );
    } else {
      graphics.circle(circle.cx * CELL, circle.cy * CELL, circle.r * CELL);
    }

    graphics
      .fill({ color: theme.accent, alpha: PLAN_ALPHA.preview })
      .stroke(accent);

    context.addLabel(
      preview.label,
      { x: circle.cx, y: circle.cy },
      {
        color: theme.accent,
        size: LABEL_SIZES.note,
        isBold: true,
      },
    );

    return;
  }

  if (preview?.kind === 'move') {
    for (const cell of preview.cells) {
      graphics.rect(cell.x * CELL, cell.y * CELL, CELL, CELL);
    }

    graphics.fill({
      color: preview.isValid ? theme.accent : theme.error,
      alpha: PLAN_ALPHA.moveGhost,
    });

    return;
  }

  if (hoverPoint) {
    drawHover(context, scene, occupancy, hoverPoint);
  }
}

/**
 * Подсвечивает клетку под указателем: с неё начнётся жест.
 *
 * @param context Кадр со слоем подсказок.
 * @param point Точка под указателем.
 */
function drawHoverCell(context: DrawContext, point: PlanPoint): void {
  context.graphics
    .rect(Math.floor(point.x) * CELL, Math.floor(point.y) * CELL, CELL, CELL)
    .stroke({
      color: context.theme.accent,
      width: context.hairline * PLAN_STROKE.medium,
      alpha: PLAN_ALPHA.hover,
    });
}

/**
 * Где сработает инструмент: ребро стены, кольцо башни, точка колонны или
 * клетка.
 *
 * @param context Кадр со слоем подсказок.
 * @param scene Сцена.
 * @param occupancy Клетки этажа.
 * @param point Точка под указателем.
 */
function drawHover(
  context: DrawContext,
  scene: PlanScene,
  occupancy: PlanOccupancy,
  point: PlanPoint,
): void {
  const { graphics, theme, hairline } = context;

  switch (scene.tool) {
    case 'select':
    case 'pan':
      return;
    case 'door':
    case 'window': {
      const cell = getCellAt(point);

      // Дверь в защитной стене становится воротами — подсвечивается клетка.
      if (
        scene.tool === 'door'
        && scene.level === PLAN_GROUND_LEVEL
        && isDefenseWallCell(scene.document, cell)
      ) {
        graphics.rect(cell.x * CELL, cell.y * CELL, CELL, CELL).stroke({
          color: theme.accent,
          width: hairline * PLAN_STROKE.outline,
        });

        return;
      }

      const ring = findTowerRing(
        scene.document,
        scene.level,
        point,
        PLAN_HIT_TOLERANCE.tower,
      );

      if (ring?.room.shape) {
        const center = getTowerRingPoint(ring.room.shape, ring.angle);

        graphics
          .circle(
            center.x * CELL,
            center.y * CELL,
            PLAN_HOVER.ringRadius * CELL,
          )
          .stroke({
            color: theme.accent,
            width: hairline * PLAN_STROKE.outline,
          });

        return;
      }

      const edge = getNearestEdge(scene.level, point);
      const { center, angle } = getEdgePlacement(edge);

      graphics
        .poly(
          getRotatedRect(
            center,
            angle,
            PLAN_HOVER.markerLength,
            PLAN_HOVER.markerThickness,
          ),
        )
        .stroke({
          color: isWallEdge(occupancy, edge) ? theme.accent : theme.error,
          width: hairline * PLAN_STROKE.outline,
        });

      return;
    }
    case 'column':
      graphics
        .circle(
          snapToHalf(point.x) * CELL,
          snapToHalf(point.y) * CELL,
          PLAN_SHAPES.columnRadius * CELL,
        )
        .stroke({ color: theme.accent, width: hairline * PLAN_STROKE.outline });

      return;
    case 'furniture': {
      const existing = findFurnitureAt(scene.document, scene.level, point);
      const cell = getCellAt(point);

      const footprint = existing ?? {
        ...cell,
        id: '',
        level: scene.level,
        kind: scene.furnitureKind,
        rotation: scene.furnitureRotation,
      };

      // Новый предмет виден целиком — так понятно, как он встанет.
      if (!existing) {
        drawFurniture(context, footprint);
      }

      const { width, depth } = getFurnitureSize(footprint);

      graphics
        .rect(
          footprint.x * CELL,
          footprint.y * CELL,
          width * CELL,
          depth * CELL,
        )
        .stroke({ color: theme.accent, width: hairline * PLAN_STROKE.outline });

      return;
    }
    case 'stairs': {
      const frame = getTowerStairFrame(
        scene.document,
        scene.level,
        point,
        scene.spiralSide,
      );

      if (frame) {
        graphics
          .circle(
            (frame.x + frame.width / 2) * CELL,
            (frame.y + frame.height / 2) * CELL,
            (Math.min(frame.width, frame.height) / 2) * CELL,
          )
          .stroke({
            color: theme.accent,
            width: hairline * PLAN_STROKE.outline,
          });

        context.addLabel(
          fillTemplate(PLAN_LABELS.feet, {
            feet: Math.min(frame.width, frame.height) * PLAN_FEET_PER_CELL,
          }),
          {
            x: frame.x + frame.width / 2,
            y: frame.y + frame.height / 2,
          },
          { color: theme.accent, size: LABEL_SIZES.note, isBold: true },
        );

        return;
      }

      drawHoverCell(context, point);

      return;
    }
    case 'room':
    case 'tower':
    case 'corridor':
    case 'eraser':
    case 'wall':
      drawHoverCell(context, point);
  }
}

/** Прямоугольник в долях клетки внутри предмета мебели без поворота. */
interface FurniturePart {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Круг или овал, вписанный в прямоугольник части. */
  isRound?: boolean;
  /** Углубление: очаг, вода в колодце — темнее корпуса, с тенью внутри. */
  isHollow?: boolean;
}

/**
 * Круглая часть предмета.
 *
 * @param left Левый край.
 * @param top Верхний край.
 * @param size Поперечник.
 * @returns Часть.
 */
function roundPart(left: number, top: number, size: number): FurniturePart {
  return { x: left, y: top, width: size, height: size, isRound: true };
}

/**
 * Тонкая черта поперёк или вдоль предмета.
 *
 * @param left Левый край.
 * @param top Верхний край.
 * @param width Ширина.
 * @param height Высота.
 * @returns Часть.
 */
function linePart(
  left: number,
  top: number,
  width: number,
  height: number,
): FurniturePart {
  return { x: left, y: top, width, height };
}

/**
 * Переводит часть предмета из его собственных координат (без поворота) в
 * координаты холста с учётом поворота по часовой стрелке.
 *
 * @param furniture Предмет.
 * @param part Часть в клетках от угла предмета.
 * @returns Прямоугольник на холсте, пикселей.
 */
function placeFurniturePart(
  furniture: PlanFurniture,
  part: FurniturePart,
): FurniturePart {
  const size = PLAN_FURNITURE_SIZES[furniture.kind];

  const corners = [
    { x: part.x, y: part.y },
    { x: part.x + part.width, y: part.y + part.height },
  ].map((corner) => {
    switch (furniture.rotation) {
      case 90:
        return { x: size.depth - corner.y, y: corner.x };
      case 180:
        return { x: size.width - corner.x, y: size.depth - corner.y };
      case 270:
        return { x: corner.y, y: size.width - corner.x };
      default:
        return corner;
    }
  });

  const [first = { x: 0, y: 0 }, second = { x: 0, y: 0 }] = corners;

  return {
    x: (furniture.x + Math.min(first.x, second.x)) * CELL,
    y: (furniture.y + Math.min(first.y, second.y)) * CELL,
    width: Math.abs(second.x - first.x) * CELL,
    height: Math.abs(second.y - first.y) * CELL,
    isRound: part.isRound,
    isHollow: part.isHollow,
  };
}

/**
 * Части предмета мебели в его собственных координатах: корпус и детали,
 * по которым предмет узнаётся на плане. Спинка дивана и стула и изголовье
 * кровати — у верхней стороны (y = 0).
 *
 * @param kind Вид мебели.
 * @returns Корпус и детали.
 */
function getFurnitureParts(kind: FurnitureKind): {
  body: FurniturePart;
  details: Array<FurniturePart>;
} {
  const { width, depth } = PLAN_FURNITURE_SIZES[kind];
  const inset = 0.12;

  const body = {
    x: inset,
    y: inset,
    width: width - inset * 2,
    height: depth - inset * 2,
  };

  switch (kind) {
    case 'CHAIR':
      return {
        body: { x: 0.22, y: 0.22, width: 0.56, height: 0.56 },
        details: [{ x: 0.22, y: 0.22, width: 0.56, height: 0.12 }],
      };
    case 'SOFA':
      return {
        body,
        details: [
          { x: inset, y: inset, width: width - inset * 2, height: 0.25 },
          { x: inset, y: inset, width: 0.2, height: depth - inset * 2 },
          {
            x: width - inset - 0.2,
            y: inset,
            width: 0.2,
            height: depth - inset * 2,
          },
        ],
      };
    case 'BED':
      return {
        body,
        details: [
          { x: 0.25, y: 0.22, width: width - 0.5, height: 0.3 },
          { x: inset, y: 0.75, width: width - inset * 2, height: 0.01 },
        ],
      };
    case 'WARDROBE':
      return {
        body: { x: inset, y: inset, width: width - inset * 2, height: 0.6 },
        details: [{ x: width / 2, y: inset, width: 0.01, height: 0.6 }],
      };
    case 'CHEST':
      return {
        body: { x: 0.15, y: 0.25, width: 0.7, height: 0.5 },
        details: [
          { x: 0.15, y: 0.25, width: 0.7, height: 0.16 },
          { x: 0.44, y: 0.41, width: 0.12, height: 0.12 },
        ],
      };
    default:
      return getPremiumFurnitureParts(kind, body);
  }
}

/**
 * Части предметов интерьера по подписке: статуи, фонтаны, мастерские и сад.
 *
 * @param kind Вид предмета.
 * @param body Корпус по умолчанию — прямоугольник с отступом.
 * @returns Корпус и детали.
 */
function getPremiumFurnitureParts(
  kind: FurnitureKind,
  body: FurniturePart,
): { body: FurniturePart; details: Array<FurniturePart> } {
  switch (kind) {
    case 'STATUE':
      return {
        body: { x: 0.15, y: 0.15, width: 0.7, height: 0.7 },
        details: [roundPart(0.3, 0.3, 0.4)],
      };
    case 'FOUNTAIN':
      return {
        body: roundPart(0.1, 0.1, 1.8),
        details: [
          { ...roundPart(0.45, 0.45, 1.1), isHollow: true },
          roundPart(0.85, 0.85, 0.3),
        ],
      };
    case 'ALTAR':
      return {
        body: { x: 0.15, y: 0.25, width: 1.7, height: 0.5 },
        details: [roundPart(0.85, 0.35, 0.3)],
      };
    case 'THRONE':
      return {
        body: { x: 0.15, y: 0.15, width: 0.7, height: 0.7 },
        details: [
          linePart(0.15, 0.15, 0.7, 0.2),
          linePart(0.15, 0.15, 0.12, 0.7),
          linePart(0.73, 0.15, 0.12, 0.7),
        ],
      };
    case 'BOOKSHELF':
      return {
        body: { x: 0.12, y: 0.12, width: 1.76, height: 0.4 },
        details: [
          linePart(0.7, 0.12, 0.01, 0.4),
          linePart(1.3, 0.12, 0.01, 0.4),
        ],
      };
    case 'FIREPLACE':
      return {
        body: { x: 0.12, y: 0.12, width: 1.76, height: 0.6 },
        details: [{ ...linePart(0.5, 0.12, 1, 0.4), isHollow: true }],
      };
    case 'DINING_TABLE':
      return {
        body: { x: 0.3, y: 0.4, width: 3.4, height: 1.2 },
        details: [0.6, 1.75, 2.9].flatMap((offsetX) => [
          linePart(offsetX, 0.05, 0.5, 0.3),
          linePart(offsetX, 1.65, 0.5, 0.3),
        ]),
      };
    case 'BARREL':
      return {
        body: roundPart(0.15, 0.15, 0.7),
        details: [roundPart(0.35, 0.35, 0.3)],
      };
    case 'PANTRY_RACK':
      return {
        body: { x: 0.12, y: 0.12, width: 1.76, height: 0.5 },
        details: [
          linePart(0.12, 0.37, 1.76, 0.01),
          linePart(1, 0.12, 0.01, 0.5),
        ],
      };
    case 'WORKBENCH':
      return {
        body: { x: 0.12, y: 0.2, width: 1.76, height: 0.6 },
        details: [linePart(0.2, 0.2, 0.3, 0.15), linePart(1, 0.5, 0.6, 0.01)],
      };
    case 'ANVIL':
      return {
        body: { x: 0.3, y: 0.35, width: 0.5, height: 0.3 },
        details: [
          linePart(0.12, 0.42, 0.18, 0.16),
          linePart(0.4, 0.65, 0.3, 0.15),
        ],
      };
    case 'ALCHEMY_TABLE':
      return {
        body,
        details: [
          roundPart(0.3, 0.35, 0.25),
          roundPart(0.75, 0.4, 0.2),
          roundPart(1.3, 0.32, 0.35),
        ],
      };
    case 'WEAPON_RACK':
      return {
        body: { x: 0.12, y: 0.35, width: 1.76, height: 0.3 },
        details: [0.55, 1, 1.45].map((offsetX) =>
          linePart(offsetX, 0.2, 0.01, 0.6),
        ),
      };
    case 'TRAINING_DUMMY':
      return {
        body: roundPart(0.3, 0.3, 0.4),
        details: [linePart(0.12, 0.45, 0.76, 0.1)],
      };
    case 'CAGE':
      return {
        body,
        details: [0.55, 1, 1.45].map((offsetX) =>
          linePart(offsetX, 0.12, 0.01, 1.76),
        ),
      };
    case 'RUG':
      return {
        body: { x: 0.1, y: 0.1, width: 2.8, height: 1.8 },
        details: [linePart(0.3, 0.3, 2.4, 1.4)],
      };
    case 'TAPESTRY':
      return {
        body: { x: 0.12, y: 0.05, width: 1.76, height: 0.18 },
        details: [linePart(0.12, 0.3, 1.76, 0.01)],
      };
    case 'WELL':
      return {
        body: roundPart(0.1, 0.1, 0.8),
        details: [{ ...roundPart(0.25, 0.25, 0.5), isHollow: true }],
      };
    case 'TREE':
      return {
        body: roundPart(0.05, 0.05, 1.9),
        details: [roundPart(0.8, 0.8, 0.4)],
      };
    case 'FLOWERBED':
      return {
        body: { x: 0.12, y: 0.15, width: 1.76, height: 0.7 },
        details: [
          roundPart(0.3, 0.35, 0.3),
          roundPart(0.85, 0.35, 0.3),
          roundPart(1.4, 0.35, 0.3),
        ],
      };
    case 'TELESCOPE':
      return {
        body: roundPart(0.3, 0.3, 0.4),
        details: [linePart(0.44, 0.06, 0.12, 0.6)],
      };
    case 'MAGIC_CIRCLE':
      return {
        body: roundPart(0.1, 0.1, 2.8),
        details: [roundPart(0.4, 0.4, 2.2), linePart(0.85, 0.85, 1.3, 1.3)],
      };
    default:
      return { body, details: [] };
  }
}

/**
 * Обводит часть предмета: прямоугольник или вписанный овал.
 *
 * @param graphics Слой.
 * @param part Часть в пикселях.
 * @returns Тот же слой для заливки и обводки.
 */
function tracePart(graphics: Graphics, part: FurniturePart): Graphics {
  return part.isRound
    ? graphics.ellipse(
        part.x + part.width / 2,
        part.y + part.height / 2,
        part.width / 2,
        part.height / 2,
      )
    : graphics.rect(part.x, part.y, part.width, part.height);
}

/**
 * Контур части предмета вершинами — по нему строится тень.
 *
 * @param part Часть в пикселях.
 * @returns Вершины в клетках по часовой.
 */
function getPartPolygon(part: FurniturePart): Array<PlanCell> {
  return (part.isRound ? getEllipsePolygon : getRectPolygon)(
    part.x / CELL,
    part.y / CELL,
    part.width / CELL,
    part.height / CELL,
  );
}

/**
 * Рисует предмет мебели: корпус цветом листа с тонкой обводкой и детали.
 *
 * @param context Кадр.
 * @param furniture Предмет.
 */
function drawFurniture(context: DrawContext, furniture: PlanFurniture): void {
  const { graphics, theme, ink, hairline } = context;
  const { body, details } = getFurnitureParts(furniture.kind);
  const outline = { color: theme.text, width: hairline * PLAN_STROKE.detail };
  const placedBody = placeFurniturePart(furniture, body);

  // Ковёр лежит на полу и тени не бросает.
  if (!isFloorFurniture(furniture.kind)) {
    const shape = getPartPolygon(placedBody);

    drawShade(context, shiftPolygon(shape, PLAN_INK.objectShade), shape);
  }

  tracePart(graphics, placedBody).fill({ color: ink.object }).stroke(outline);

  for (const detail of details) {
    const part = placeFurniturePart(furniture, detail);

    if (part.isHollow) {
      tracePart(graphics, part).fill({ color: ink.sheet });
      drawShade(context, getPartPolygon(part), []);
    }

    tracePart(graphics, part).stroke(outline);
  }
}
