import type { PlanCell, PlanRoom, RoomKind } from '~bastion-game/model';

import { describe, expect, it } from 'vitest';

import {
  getCellKey,
  getInkNoise,
  getRectCells,
  getRectPolygon,
  getRockHatch,
  getRoomLabelWidth,
  getShadeHatch,
  getWallShade,
  mixPlanColors,
  PLAN_INK,
  shiftPolygon,
} from '~bastion-game/model';

/**
 * Прямоугольная комната первого этажа.
 *
 * @param kind Вид комнаты.
 * @param from Угол.
 * @param to Противоположный угол.
 * @returns комната.
 */
function createRoom(kind: RoomKind, from: PlanCell, to: PlanCell): PlanRoom {
  return {
    id: kind,
    name: kind,
    kind,
    level: 0,
    facilityId: undefined,
    cells: getRectCells(from, to),
    shape: undefined,
  };
}

/**
 * Клетки комнат по ключу.
 *
 * @param rooms Комнаты.
 * @returns занятые клетки.
 */
function occupy(rooms: ReadonlyArray<PlanRoom>): Map<string, PlanRoom> {
  return new Map(
    rooms.flatMap((room) =>
      room.cells.map((cell) => [getCellKey(cell.x, cell.y), room] as const),
    ),
  );
}

describe('цвета рисунка', () => {
  it('смешиваются по каналам', () => {
    expect(mixPlanColors(0x000000, 0xffffff, 0)).toBe(0x000000);
    expect(mixPlanColors(0x000000, 0xffffff, 1)).toBe(0xffffff);
    expect(mixPlanColors(0x204060, 0x406080, 0.5)).toBe(0x305070);
  });
});

describe('случайность рисунка', () => {
  it('зависит только от места: у соавторов одинаковый рисунок', () => {
    expect(getInkNoise(3, 7, 1)).toBe(getInkNoise(3, 7, 1));
    expect(getInkNoise(3, 7, 1)).not.toBe(getInkNoise(7, 3, 1));

    for (let index = -20; index < 20; index++) {
      const noise = getInkNoise(index, -index, index + 20);

      expect(noise).toBeGreaterThanOrEqual(0);
      expect(noise).toBeLessThan(1);
    }
  });
});

describe('скала вокруг помещений', () => {
  it('держится каймы вокруг комнаты', () => {
    const room = createRoom('ROOM', { x: 10, y: 10 }, { x: 13, y: 13 });
    const hatch = getRockHatch([room], occupy([room]), 0.5);
    // Чёрточка начинается внутри каймы, но может чуть выйти за её край.
    const reach = PLAN_INK.rockDepth + PLAN_INK.rockDash[0];

    expect(hatch.length).toBeGreaterThan(50);

    for (const { fromX, fromY } of hatch) {
      expect(fromX).toBeGreaterThan(10 - reach);
      expect(fromX).toBeLessThan(14 + reach);
      expect(fromY).toBeGreaterThan(10 - reach);
      expect(fromY).toBeLessThan(14 + reach);
    }
  });

  it('дальше от стены чёрточки короче и бледнее', () => {
    const room = createRoom('ROOM', { x: 0, y: 0 }, { x: 19, y: 19 });
    const hatch = getRockHatch([room], occupy([room]), 0.5);

    /**
     * Средняя длина чёрточек одной ступени.
     *
     * @param tone Ступень таяния.
     * @returns длина в клетках.
     */
    const getLength = (tone: number): number => {
      const dashes = hatch.filter((dash) => dash.tone === tone);

      return (
        dashes.reduce(
          (sum, dash) =>
            sum + Math.hypot(dash.toX - dash.fromX, dash.toY - dash.fromY),
          0,
        ) / dashes.length
      );
    };

    expect(getLength(1)).toBeGreaterThan(getLength(4));
    expect(getLength(4)).toBeGreaterThan(getLength(PLAN_INK.rockTones - 1));
  });

  it('вокруг двора её нет', () => {
    const yard = createRoom('COURTYARD', { x: 10, y: 10 }, { x: 13, y: 13 });

    expect(getRockHatch([yard], occupy([yard]), 0.5)).toEqual([]);
  });
});

describe('тени', () => {
  it('лежат только вдоль верхних и левых стен', () => {
    const room = createRoom('ROOM', { x: 0, y: 0 }, { x: 4, y: 4 });
    const shade = getWallShade(occupy([room]), 0);
    const limit = PLAN_INK.shadeDepth + 1e-6;

    expect(shade.length).toBeGreaterThan(0);

    for (const { fromX, fromY, toX, toY } of shade) {
      const isAlongTop = Math.max(fromY, toY) <= limit;
      const isAlongLeft = Math.max(fromX, toX) <= limit;

      expect(isAlongTop || isAlongLeft).toBe(true);
    }
  });

  it('тень предмета не заходит на сам предмет', () => {
    const body = getRectPolygon(0, 0, 2, 1);
    const shade = getShadeHatch(shiftPolygon(body, 0.2), body);

    expect(shade.length).toBeGreaterThan(0);

    for (const { fromX, fromY, toX, toY } of shade) {
      const middleX = (fromX + toX) / 2;
      const middleY = (fromY + toY) / 2;

      expect(middleX < 2 && middleY < 1).toBe(false);
    }
  });
});

describe('ширина подписи комнаты', () => {
  it('— по ближнему краю строки', () => {
    const room = createRoom('ROOM', { x: 2, y: 2 }, { x: 5, y: 3 });

    expect(getRoomLabelWidth(room, { x: 4, y: 3 })).toBe(4);
    expect(getRoomLabelWidth(room, { x: 3, y: 3 })).toBe(2);
  });
});
