import type {
  PlanBounds,
  PlanCell,
  PlanDocument,
  PlanRoom,
} from '~bastion-game/model';

import { describe, expect, it } from 'vitest';

import {
  createEmptyPlan,
  getCircleCells,
  getLabelBounds,
  getLabelObstacles,
  getRectCells,
  placeRoomLabel,
  wrapRoomName,
} from '~bastion-game/model';

const SIZE = { width: 2.5, height: 0.7 };

/**
 * Прямоугольная комната от угла участка.
 *
 * @param to Противоположный угол.
 * @returns комната.
 */
function createRoom(to: PlanCell): PlanRoom {
  return {
    id: 'hall',
    name: 'Зал',
    kind: 'ROOM',
    level: 0,
    facilityId: undefined,
    cells: getRectCells({ x: 0, y: 0 }, to),
    shape: undefined,
  };
}

/**
 * Пересекаются ли прямоугольники.
 *
 * @param first Один прямоугольник.
 * @param second Другой прямоугольник.
 * @returns true, если накрывают друг друга.
 */
function isCrossing(first: PlanBounds, second: PlanBounds): boolean {
  return (
    Math.min(first.right, second.right) - Math.max(first.left, second.left)
      > 0.05
    && Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top)
      > 0.05
  );
}

describe('место подписи комнаты', () => {
  it('в пустой комнате — середина', () => {
    expect(placeRoomLabel(createRoom({ x: 5, y: 5 }), SIZE, [])).toEqual({
      point: { x: 3, y: 3 },
      shrink: 1,
      overlap: 0,
    });
  });

  it('стол посередине — подпись рядом с ним, в полном размере', () => {
    const table = { left: 1, top: 2, right: 5, bottom: 4 };
    const place = placeRoomLabel(createRoom({ x: 5, y: 5 }), SIZE, [table]);

    expect(place?.shrink).toBe(1);

    expect(place && isCrossing(getLabelBounds(place.point, SIZE), table)).toBe(
      false,
    );
  });

  it('подпись шире комнаты уменьшается', () => {
    const place = placeRoomLabel(createRoom({ x: 1, y: 1 }), SIZE, []);

    expect(place?.shrink).toBeLessThan(1);
    expect(place?.overlap).toBe(0);
  });

  it('из двух подписей шире комнаты лучше та, что уже', () => {
    const closet = createRoom({ x: 0, y: 0 });
    const wide = placeRoomLabel(closet, SIZE, []);
    const narrow = placeRoomLabel(closet, { width: 2, height: 1.4 }, []);

    expect(narrow?.overlap).toBeLessThan(wide?.overlap ?? 0);
    expect(narrow?.overlap).toBeGreaterThan(1);
  });

  it('места нет совсем — подпись остаётся в комнате', () => {
    const place = placeRoomLabel(createRoom({ x: 3, y: 1 }), SIZE, [
      { left: 0, top: 0, right: 4, bottom: 2 },
    ]);

    expect(place?.overlap).toBeGreaterThan(0);
    expect(place?.point.x).toBeGreaterThan(0);
    expect(place?.point.x).toBeLessThan(4);
  });

  it('в башне не выходит за круг пола', () => {
    const shape = { cx: 5, cy: 5, r: 3 };

    const place = placeRoomLabel(
      {
        ...createRoom({ x: 0, y: 0 }),
        kind: 'TOWER',
        shape,
        cells: getCircleCells(shape),
      },
      SIZE,
      [{ left: 3, top: 5, right: 7, bottom: 8 }],
    );

    const bounds = place && getLabelBounds(place.point, SIZE);

    expect(bounds && Math.hypot(bounds.left - 5, bounds.top - 5)).toBeLessThan(
      3,
    );
  });

  it('у пустой комнаты подписи нет', () => {
    expect(
      placeRoomLabel({ ...createRoom({ x: 0, y: 0 }), cells: [] }, SIZE, []),
    ).toBeUndefined();
  });
});

describe('что подпись не закрывает', () => {
  it('предметы, лестницы и колонны своего этажа, но не ковёр', () => {
    const plan: PlanDocument = {
      ...createEmptyPlan(),
      furniture: [
        { id: 'bed', level: 0, x: 1, y: 1, kind: 'BED', rotation: 0 },
        { id: 'rug', level: 0, x: 4, y: 4, kind: 'RUG', rotation: 0 },
        { id: 'upper', level: 1, x: 8, y: 8, kind: 'BED', rotation: 0 },
      ],
      columns: [{ id: 'column', level: 0, x: 3, y: 3 }],
    };

    const obstacles = getLabelObstacles(plan, 0);

    expect(obstacles).toHaveLength(2);
    expect(obstacles).toContainEqual({ left: 1, top: 1, right: 2, bottom: 3 });
  });
});

describe('перенос названия', () => {
  it('— по пробелу ближе к середине, одно слово не переносится', () => {
    expect(wrapRoomName('Кабинет заклинателя')).toBe('Кабинет\nзаклинателя');

    expect(wrapRoomName('Комната для спиритических сеансов')).toBe(
      'Комната для\nспиритических сеансов',
    );

    expect(wrapRoomName('Столовая')).toBeUndefined();
  });
});
