import type { Graphics } from 'pixi.js';

import type {
  PlanCell,
  PlanCircle,
  PlanOccupancy,
  PlanRoom,
  PlanSegment,
  PlanTheme,
} from '../model';

import {
  getBoundarySegments,
  getCellKey,
  getCircleCells,
  getInkNoise,
  getRockHatch,
  getTowerApothem,
  getWallShade,
  mixPlanColors,
  PLAN_ALPHA,
  PLAN_CELL_PIXELS,
  PLAN_GRASS,
  PLAN_INK,
  PLAN_INK_ALPHA,
  PLAN_INK_MIX,
  PLAN_INK_NOISE,
  PLAN_INK_WIDTH,
  PLAN_ROCK_TAPER,
  PLAN_SHAPES,
} from '../model';

const CELL = PLAN_CELL_PIXELS;

/** Цвета рисунка тушью, смешанные из цветов темы. */
export interface PlanInk {
  /** Чистый лист: зазор у стены, кладка башен, углубления мебели. */
  sheet: number;
  floor: number;
  /** Корпус мебели и колонн. */
  object: number;
  /** Створка двери. */
  door: number;
}

/** Что нужно, чтобы нарисовать бумагу этажа. */
export interface PlanPaper {
  rooms: ReadonlyArray<PlanRoom>;
  occupancy: PlanOccupancy;
  level: number;
  facilityColors: ReadonlyMap<string, number>;
  theme: PlanTheme;
  /** Рисует тень нижнего этажа: она лежит на скале, но под полом. */
  drawBelow: () => void;
}

/**
 * Цвета рисунка тушью: линии и лист берутся из темы сайта, остальное — их
 * смесь, поэтому рисунок подходит и светлой, и тёмной теме.
 *
 * @param theme Цвета темы.
 * @returns Цвета рисунка.
 */
export function getPlanInk(theme: PlanTheme): PlanInk {
  const floor = mixPlanColors(theme.background, theme.text, PLAN_INK_MIX.floor);

  return {
    sheet: theme.background,
    floor,
    object: mixPlanColors(theme.background, theme.text, PLAN_INK_MIX.object),
    door: mixPlanColors(floor, theme.accent, PLAN_INK_MIX.door),
  };
}

/**
 * Кладёт отрезки в контур слоя; обводит их вызывающий.
 *
 * @param graphics Слой.
 * @param segments Отрезки в клетках.
 */
export function traceSegments(
  graphics: Graphics,
  segments: ReadonlyArray<PlanSegment>,
): void {
  for (const segment of segments) {
    graphics
      .moveTo(segment.fromX * CELL, segment.fromY * CELL)
      .lineTo(segment.toX * CELL, segment.toY * CELL);
  }
}

/**
 * Скала вокруг помещений: пучки штрихов, которые тают от стены наружу. Тает
 * цвет, а не прозрачность: чёрточки одного штриха касаются друг друга, и
 * полупрозрачные давали бы тёмные точки на стыках.
 *
 * @param graphics Слой.
 * @param paper Этаж.
 */
function drawRock(graphics: Graphics, paper: PlanPaper): void {
  const { theme } = paper;

  const dashes = getRockHatch(
    paper.rooms,
    paper.occupancy,
    PLAN_SHAPES.towerWallWidth,
  );

  for (let tone = 0; tone < PLAN_INK.rockTones; tone++) {
    const segments = dashes.filter((dash) => dash.tone === tone);

    if (!segments.length) {
      continue;
    }

    const strength = 1 - tone / PLAN_INK.rockTones;

    traceSegments(graphics, segments);

    graphics.stroke({
      color: mixPlanColors(
        theme.background,
        theme.text,
        PLAN_INK_ALPHA.rock * strength,
      ),
      width:
        PLAN_INK_WIDTH.rock * (1 - (1 - strength) * PLAN_ROCK_TAPER) * CELL,
      cap: 'round',
    });
  }
}

/**
 * Тонкая линия снаружи стен. Рисуется по обе стороны от стены: внутреннюю
 * половину потом закрывает пол.
 *
 * @param graphics Слой.
 * @param paper Этаж.
 * @param ink Цвета рисунка.
 */
function drawContour(graphics: Graphics, paper: PlanPaper, ink: PlanInk): void {
  const walls = getBoundarySegments(paper.occupancy, paper.level, 'wall');

  if (!walls.length) {
    return;
  }

  const inner = PLAN_SHAPES.wallWidth + PLAN_INK.contourGap * 2;

  traceSegments(graphics, walls);

  graphics.stroke({
    color: mixPlanColors(ink.sheet, paper.theme.text, PLAN_INK_ALPHA.contour),
    width: (inner + PLAN_INK_WIDTH.contour * 2) * CELL,
    cap: 'square',
  });

  traceSegments(graphics, walls);
  graphics.stroke({ color: ink.sheet, width: inner * CELL, cap: 'square' });
}

/**
 * Номер плиты пола, в которую входит клетка: ряды плит сдвинуты друг
 * относительно друга, как кладка.
 *
 * @param cell Клетка.
 * @returns Столбец и строка плиты.
 */
function getSlab(cell: PlanCell): { column: number; row: number } {
  const size = PLAN_INK.slabSize;
  const row = Math.floor(cell.y / size);

  const shift = Math.floor(
    getInkNoise(row, 0, PLAN_INK_NOISE.slabShift) * size,
  );

  return { column: Math.floor((cell.x + shift) / size), row };
}

/**
 * Пол: плиты чуть разного оттенка, у комнат с сооружением — с его цветом, у
 * двора — земля с травой.
 *
 * @param graphics Слой.
 * @param paper Этаж.
 */
function drawFloor(graphics: Graphics, paper: PlanPaper): void {
  const { rooms, theme, facilityColors } = paper;
  const grounded = rooms.filter((room) => room.kind !== 'TOWER');
  const tones = new Map<number, Array<number>>();

  for (const room of grounded) {
    const tint = room.facilityId
      ? facilityColors.get(room.facilityId)
      : undefined;

    for (const cell of room.cells) {
      const slab = getSlab(cell);

      const tone =
        room.kind === 'COURTYARD'
          ? 0
          : Math.floor(
              getInkNoise(slab.column, slab.row, PLAN_INK_NOISE.slabTone)
                * PLAN_INK.slabTones,
            ) / PLAN_INK.slabTones;

      const stone = mixPlanColors(
        theme.background,
        theme.text,
        room.kind === 'COURTYARD'
          ? PLAN_INK_MIX.yard
          : PLAN_INK_MIX.floor + (tone - 0.5) * PLAN_INK_MIX.slab,
      );

      const color =
        tint === undefined
          ? stone
          : mixPlanColors(stone, tint, PLAN_ALPHA.facilityTint);

      tones.set(color, [...(tones.get(color) ?? []), cell.x, cell.y]);
    }
  }

  for (const [color, cells] of tones) {
    for (let index = 0; index < cells.length; index += 2) {
      graphics.rect(
        (cells[index] ?? 0) * CELL,
        (cells[index + 1] ?? 0) * CELL,
        CELL,
        CELL,
      );
    }

    graphics.fill({ color });
  }

  for (const room of grounded) {
    for (const cell of room.cells) {
      graphics.rect(cell.x * CELL, cell.y * CELL, CELL, CELL);
    }
  }

  // Сетка нужна для рисования, но на полу она тише, чем на пустом листе.
  graphics.stroke({
    color: theme.grid,
    width: 1,
    pixelLine: true,
    alpha: PLAN_ALPHA.grid,
  });
}

/**
 * Мазки кисти на клетке пола: не выходят за её края, поэтому не заезжают на
 * стены.
 *
 * @param cell Клетка.
 * @returns Мазки в клетках.
 */
function getBrushStrokes(cell: PlanCell): Array<PlanSegment> {
  const { brushAngle, brushLength, brushStrokes } = PLAN_INK;
  const [shortest, longest] = brushLength;

  /**
   * Случайное число мазка.
   *
   * @param salt Номер величины.
   * @returns Число в [0, 1).
   */
  const getNoise = (salt: number): number => getInkNoise(cell.x, cell.y, salt);

  return Array.from({ length: brushStrokes }, (_, index) => {
    const length =
      shortest
      + getNoise(PLAN_INK_NOISE.brushLength + index) * (longest - shortest);

    const runX = Math.cos(brushAngle) * length;
    const runY = Math.sin(brushAngle) * length;

    const fromX = cell.x + getNoise(PLAN_INK_NOISE.brushX + index) * (1 - runX);

    const fromY =
      cell.y - runY + getNoise(PLAN_INK_NOISE.brushY + index) * (1 + runY);

    return { fromX, fromY, toX: fromX + runX, toY: fromY + runY };
  });
}

/**
 * Пучок травы во дворе.
 *
 * @param cell Клетка.
 * @returns Травинки в клетках.
 */
function getGrassTuft(cell: PlanCell): Array<PlanSegment> {
  const rootX =
    cell.x
    + PLAN_GRASS.left
    + getInkNoise(cell.x, cell.y, PLAN_INK_NOISE.grassX) * PLAN_GRASS.spreadX;

  const rootY =
    cell.y
    + PLAN_GRASS.top
    + getInkNoise(cell.x, cell.y, PLAN_INK_NOISE.grassY) * PLAN_GRASS.spreadY;

  return PLAN_GRASS.leans.map((lean) => ({
    fromX: rootX + lean * PLAN_GRASS.rootLean,
    fromY: rootY,
    toX: rootX + lean * PLAN_GRASS.tipLean,
    // Крайние травинки ниже средней.
    toY: rootY - PLAN_GRASS.height + Math.abs(lean),
  }));
}

/**
 * Мазки кисти на полу башни: её пол лежит поверх бумаги, вместе с кольцом
 * стены.
 *
 * @param graphics Слой.
 * @param theme Цвета темы.
 * @param circle Окружность башни.
 */
export function drawTowerBrush(
  graphics: Graphics,
  theme: PlanTheme,
  circle: PlanCircle,
): void {
  const reach = getTowerApothem(circle);

  const segments = getCircleCells({ ...circle, sides: undefined })
    .filter(
      (cell) =>
        Math.hypot(cell.x + 0.5 - circle.cx, cell.y + 0.5 - circle.cy)
          + Math.SQRT1_2
        <= reach,
    )
    .flatMap(getBrushStrokes);

  if (segments.length) {
    traceSegments(graphics, segments);

    graphics.stroke({
      color: theme.text,
      width: PLAN_INK_WIDTH.brush * CELL,
      alpha: PLAN_INK_ALPHA.brush,
      cap: 'round',
    });
  }
}

/**
 * Швы плит по правому и нижнему краю клетки.
 *
 * @param cell Клетка.
 * @param room Её комната: на чужом полу шва нет, там стена.
 * @param occupancy Клетки этажа.
 * @returns Швы в клетках.
 */
function getSlabSeams(
  cell: PlanCell,
  room: PlanRoom,
  occupancy: PlanOccupancy,
): Array<PlanSegment> {
  const slab = getSlab(cell);

  return [
    { x: cell.x + 1, y: cell.y },
    { x: cell.x, y: cell.y + 1 },
  ].flatMap((neighbour) => {
    const next = getSlab(neighbour);
    const isSameSlab = next.column === slab.column && next.row === slab.row;

    return isSameSlab
      || occupancy.get(getCellKey(neighbour.x, neighbour.y)) !== room
      ? []
      : [
          {
            fromX: neighbour.x,
            fromY: neighbour.y,
            toX: cell.x + 1,
            toY: cell.y + 1,
          },
        ];
  });
}

/**
 * Фактура пола: швы плит, мазки кисти, во дворах — пучки травы.
 *
 * @param graphics Слой.
 * @param paper Этаж.
 */
function drawFloorTexture(graphics: Graphics, paper: PlanPaper): void {
  const seams: Array<PlanSegment> = [];
  const brush: Array<PlanSegment> = [];
  const grass: Array<PlanSegment> = [];

  for (const room of paper.rooms) {
    if (room.kind === 'TOWER') {
      continue;
    }

    for (const cell of room.cells) {
      if (room.kind === 'COURTYARD') {
        grass.push(...getGrassTuft(cell));
      } else {
        seams.push(...getSlabSeams(cell, room, paper.occupancy));
        brush.push(...getBrushStrokes(cell));
      }
    }
  }

  for (const [kind, segments] of [
    ['slab', seams],
    ['brush', brush],
    ['grass', grass],
  ] as const) {
    if (segments.length) {
      traceSegments(graphics, segments);

      graphics.stroke({
        color: paper.theme.text,
        width: PLAN_INK_WIDTH[kind] * CELL,
        alpha: PLAN_INK_ALPHA[kind],
        cap: 'round',
      });
    }
  }
}

/**
 * Рисует бумагу этажа: скалу вокруг помещений, пол и тени стен. Всё в
 * размерах плана, а не экрана, поэтому при смене масштаба перерисовывать её не
 * нужно — только когда меняются комнаты, этаж или тема.
 *
 * @param graphics Слой бумаги.
 * @param paper Этаж.
 */
export function drawPaper(graphics: Graphics, paper: PlanPaper): void {
  const ink = getPlanInk(paper.theme);

  graphics.clear();
  drawRock(graphics, paper);
  paper.drawBelow();
  drawContour(graphics, paper, ink);
  drawFloor(graphics, paper);
  drawFloorTexture(graphics, paper);

  const shade = getWallShade(paper.occupancy, paper.level);

  if (shade.length) {
    traceSegments(graphics, shade);

    graphics.stroke({
      color: paper.theme.text,
      width: PLAN_INK_WIDTH.shade * CELL,
      alpha: PLAN_INK_ALPHA.shade,
    });
  }
}
