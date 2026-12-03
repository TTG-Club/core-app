import type { ScreenWindow } from '~dm-screen/model';

import { describe, expect, it } from 'vitest';

import {
  createScreenAreaPath,
  DM_SCREEN_AREA_SIZE,
  DM_SCREEN_FIELD,
  getScreenAreaMembers,
  getScreenDrawnRect,
  isScreenArea,
  moveScreenArea,
  screenWindowListSchema,
  sortScreenAreas,
  toScreenAreaFrameStyle,
  toScreenAreaLabelStyle,
  toScreenAreaRect,
  toScreenAreaTitle,
} from '~dm-screen/model';

/**
 * Запись ширмы для проверок.
 * @param id - идентификатор
 * @param rect - место и размер
 * @param patch - остальные поля, если они важны проверке
 */
function createWindow(
  id: string,
  rect: Pick<ScreenWindow, 'x' | 'y' | 'width' | 'height'>,
  patch: Partial<ScreenWindow> = {},
): ScreenWindow {
  return {
    id,
    path: `/spells/${id}`,
    title: id,
    layer: 1,
    isMinimized: false,
    isLocked: false,
    ...rect,
    ...patch,
  };
}

/**
 * Область для проверок.
 * @param id - идентификатор
 * @param rect - место и размер
 */
function createArea(
  id: string,
  rect: Pick<ScreenWindow, 'x' | 'y' | 'width' | 'height'>,
): ScreenWindow {
  return createWindow(id, rect, { path: createScreenAreaPath(id), layer: 0 });
}

describe('области ширмы', () => {
  const area = createArea('area', { x: 0, y: 0, width: 1000, height: 800 });

  it('отличает область от окна и заметки', () => {
    expect(isScreenArea(area)).toBe(true);
    expect(isScreenArea({ path: '/spells/fireball' })).toBe(false);
    expect(isScreenArea({ path: 'note:1' })).toBe(false);
  });

  it('проходит ту же проверку хранения, что и окна', () => {
    expect(screenWindowListSchema.safeParse([area]).success).toBe(true);
  });

  it('рисует прямоугольник в любую сторону', () => {
    expect(getScreenDrawnRect({ x: 300, y: 200 }, { x: 100, y: 50 })).toEqual({
      x: 100,
      y: 50,
      width: 200,
      height: 150,
    });
  });

  it('щелчок без протяжки ставит область обычного размера', () => {
    expect(toScreenAreaRect({ x: 40, y: 60, width: 3, height: 0 })).toEqual({
      x: 40,
      y: 60,
      ...DM_SCREEN_AREA_SIZE,
    });
  });

  it('нарисованная область не выходит за край поля', () => {
    const right = DM_SCREEN_FIELD.x + DM_SCREEN_FIELD.width;

    const rect = toScreenAreaRect({
      x: right - 100,
      y: 0,
      width: 400,
      height: 300,
    });

    expect(rect.x + rect.width).toBe(right);
  });

  it('берёт с собой окна, чья середина в области', () => {
    const inside = createWindow('inside', {
      x: 100,
      y: 100,
      width: 300,
      height: 300,
    });

    // Вылезло за рамку, но середина ещё внутри
    const peeking = createWindow('peeking', {
      x: 800,
      y: 100,
      width: 300,
      height: 300,
    });

    const outside = createWindow('outside', {
      x: 1200,
      y: 100,
      width: 300,
      height: 300,
    });

    const members = getScreenAreaMembers(
      area,
      [inside, peeking, outside],
      [area],
    );

    expect(members.map((member) => member.id)).toEqual(['inside', 'peeking']);
  });

  it('свёрнутые окна едут с областью, закреплённые остаются', () => {
    const rect = { x: 100, y: 100, width: 300, height: 300 };

    const members = getScreenAreaMembers(
      area,
      [
        createWindow('minimized', rect, { isMinimized: true }),
        createWindow('locked', rect, { isLocked: true }),
      ],
      [area],
    );

    expect(members.map((member) => member.id)).toEqual(['minimized']);
  });

  it('берёт вложенную область только целиком', () => {
    const nested = createArea('nested', {
      x: 100,
      y: 100,
      width: 300,
      height: 300,
    });

    const crossing = createArea('crossing', {
      x: 600,
      y: 100,
      width: 600,
      height: 300,
    });

    const members = getScreenAreaMembers(area, [], [area, nested, crossing]);

    expect(members.map((member) => member.id)).toEqual(['nested']);
  });

  it('двигает область и её окна на одно и то же расстояние', () => {
    const member = { id: 'inside', x: 100, y: 100, width: 300, height: 300 };

    expect(moveScreenArea(area, [member], { x: 50.4, y: -20 })).toEqual([
      { id: 'area', x: 50, y: -20, width: 1000, height: 800 },
      { id: 'inside', x: 150, y: 80, width: 300, height: 300 },
    ]);
  });

  it('у края поля область останавливается, и окна вместе с ней', () => {
    const edge = createArea('edge', {
      x: DM_SCREEN_FIELD.x + 30,
      y: 0,
      width: 1000,
      height: 800,
    });

    const member = {
      id: 'inside',
      x: edge.x + 100,
      y: 100,
      width: 300,
      height: 300,
    };

    const [movedArea, movedMember] = moveScreenArea(edge, [member], {
      x: -500,
      y: 0,
    });

    expect(movedArea?.x).toBe(DM_SCREEN_FIELD.x);
    expect(movedMember?.x).toBe(member.x - 30);
  });

  it('рисует большие области под маленькими', () => {
    const small = createArea('small', { x: 0, y: 0, width: 300, height: 300 });

    expect(
      sortScreenAreas([small, area]).map((sortedArea) => sortedArea.id),
    ).toEqual(['area', 'small']);
  });

  it('подпись на отдалённом поле увеличена обратно масштабу', () => {
    expect(toScreenAreaLabelStyle(1000, 0.5)).toEqual({
      transform: 'scale(2)',
      maxWidth: '500px',
    });
  });

  it('рамка на отдалённом поле остаётся той же толщины на экране', () => {
    expect(toScreenAreaFrameStyle(0.5)).toEqual({ borderWidth: '4px' });
  });

  it('записывает только новое непустое название', () => {
    expect(toScreenAreaTitle('  Бой  ', area.title)).toBe('Бой');
    expect(toScreenAreaTitle('   ', area.title)).toBeUndefined();
    expect(toScreenAreaTitle(area.title, area.title)).toBeUndefined();
  });
});
