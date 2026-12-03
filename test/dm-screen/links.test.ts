import type {
  ScreenCurveEnd,
  ScreenLink,
  ScreenWindow,
} from '~dm-screen/model';

import { describe, expect, it } from 'vitest';

import {
  createScreenAreaPath,
  createScreenLinkPath,
  createScreenLinkRecord,
  DM_SCREEN_ANCHOR_CLASS,
  DM_SCREEN_LINK_ARROW,
  DM_SCREEN_LINK_DEFAULT,
  DM_SCREEN_LINK_SELECTED_WIDTH,
  DM_SCREEN_LINK_WIDTH,
  findScreenNearestAnchor,
  getScreenAnchorKey,
  getScreenAnchorPoint,
  getScreenAnchors,
  getScreenLinkArrow,
  getScreenLinkCurve,
  hasScreenLink,
  isScreenCard,
  isScreenLink,
  parseScreenLink,
  parseScreenLinks,
  reattachScreenLink,
  removeScreenRecord,
  rerouteScreenLinkEnds,
  resolveScreenLinkEnds,
  restyleScreenLink,
  screenWindowListSchema,
  toScreenAnchorDots,
  toScreenCanvasPoint,
  toScreenLinkStroke,
  toScreenPointStyle,
} from '~dm-screen/model';

const LEFT_ID = 'left-window';
const RIGHT_ID = 'right-window';
const LINK_ID = 'link';

/** Длина усов стрелки и расстояние притяжения точки в проверках, px. */
const ARROW_SIZE = 10;
const SNAP_DISTANCE = 30;

const LEFT_RECT = { x: 0, y: 0, width: 200, height: 100 };
const RIGHT_RECT = { x: 400, y: 0, width: 200, height: 100 };

/** Концы линии от правой стороны левого окна к левой стороне правого. */
const FROM_END: ScreenCurveEnd = { point: { x: 200, y: 50 }, side: 'right' };
const TO_END: ScreenCurveEnd = { point: { x: 400, y: 50 }, side: 'left' };

/**
 * Окно ширмы для проверок.
 * @param id - идентификатор
 * @param windowRect - место и размер
 */
function createWindow(
  id: string,
  windowRect: Pick<ScreenWindow, 'x' | 'y' | 'width' | 'height'>,
): ScreenWindow {
  return {
    id,
    path: `/spells/${id}`,
    title: id,
    layer: 1,
    isMinimized: false,
    isLocked: false,
    ...windowRect,
  };
}

describe('соединения ширмы', () => {
  const leftWindow = createWindow(LEFT_ID, LEFT_RECT);
  const rightWindow = createWindow(RIGHT_ID, RIGHT_RECT);

  const linkRecord = createScreenLinkRecord(
    LINK_ID,
    { id: LEFT_ID, side: 'right' },
    { id: RIGHT_ID, side: 'left' },
  );

  const link: ScreenLink = {
    id: LINK_ID,
    from: { id: LEFT_ID, side: 'right' },
    to: { id: RIGHT_ID, side: 'left' },
    ...DM_SCREEN_LINK_DEFAULT,
  };

  it('отличает соединение от окна и области', () => {
    expect(isScreenLink(linkRecord)).toBe(true);
    expect(isScreenLink(leftWindow)).toBe(false);
    expect(isScreenCard(leftWindow)).toBe(true);
    expect(isScreenCard(linkRecord)).toBe(false);
    expect(isScreenCard({ path: createScreenAreaPath('area') })).toBe(false);
  });

  it('проходит ту же проверку хранения, что и окна', () => {
    expect(screenWindowListSchema.safeParse([linkRecord]).success).toBe(true);
  });

  it('хранит концы, стиль и цвет в пути записи', () => {
    expect(parseScreenLink(linkRecord)).toEqual(link);
  });

  it('испорченный путь соединением не считает', () => {
    const brokenPath = createScreenLinkPath(link).replace('right', 'middle');

    expect(parseScreenLink({ id: LINK_ID, path: brokenPath })).toBeUndefined();
    expect(parseScreenLink(leftWindow)).toBeUndefined();

    expect(
      parseScreenLinks([
        leftWindow,
        linkRecord,
        { ...linkRecord, path: brokenPath },
      ]),
    ).toEqual([link]);
  });

  it('меняет стиль и цвет, не трогая концы', () => {
    const restyledPath = restyleScreenLink(link, {
      style: 'dashed',
      color: 'error',
    });

    expect(parseScreenLink({ id: LINK_ID, path: restyledPath })).toEqual({
      ...link,
      style: 'dashed',
      color: 'error',
    });
  });

  it('узнаёт уже проведённую линию в любую сторону', () => {
    expect(hasScreenLink([link], link.from, link.to)).toBe(true);
    expect(hasScreenLink([link], link.to, link.from)).toBe(true);

    expect(
      hasScreenLink([link], link.from, { id: RIGHT_ID, side: 'top' }),
    ).toBe(false);
  });

  it('вместе с окном убирает линии, которые к нему шли', () => {
    const screenWindows = [leftWindow, rightWindow, linkRecord];

    expect(removeScreenRecord(screenWindows, LEFT_ID)).toEqual([rightWindow]);

    expect(removeScreenRecord(screenWindows, LINK_ID)).toEqual([
      leftWindow,
      rightWindow,
    ]);
  });

  it('ставит точки крепления на середины сторон', () => {
    expect(getScreenAnchorPoint(LEFT_RECT, 'top')).toEqual({ x: 100, y: 0 });
    expect(getScreenAnchorPoint(LEFT_RECT, 'right')).toEqual({ x: 200, y: 50 });

    expect(getScreenAnchorPoint(LEFT_RECT, 'bottom')).toEqual({
      x: 100,
      y: 100,
    });

    expect(getScreenAnchorPoint(LEFT_RECT, 'left')).toEqual({ x: 0, y: 50 });

    expect(
      getScreenAnchors({ id: LEFT_ID, ...LEFT_RECT }).map(getScreenAnchorKey),
    ).toEqual([
      `${LEFT_ID}:top`,
      `${LEFT_ID}:right`,
      `${LEFT_ID}:bottom`,
      `${LEFT_ID}:left`,
    ]);
  });

  it('сажает линию на ближайшую чужую точку рядом с указателем', () => {
    const anchors = [
      ...getScreenAnchors({ id: LEFT_ID, ...LEFT_RECT }),
      ...getScreenAnchors({ id: RIGHT_ID, ...RIGHT_RECT }),
    ];

    const nearRightWindow = { x: 390, y: 55 };

    expect(
      findScreenNearestAnchor(nearRightWindow, anchors, LEFT_ID, SNAP_DISTANCE),
    ).toMatchObject({ id: RIGHT_ID, side: 'left' });

    // Далеко от любой точки — садиться не на что
    expect(
      findScreenNearestAnchor(
        { x: 300, y: 300 },
        anchors,
        LEFT_ID,
        SNAP_DISTANCE,
      ),
    ).toBeUndefined();

    // К своему же окну линия не крепится
    expect(
      findScreenNearestAnchor(
        { x: 200, y: 50 },
        anchors,
        LEFT_ID,
        SNAP_DISTANCE,
      ),
    ).toBeUndefined();
  });

  it('ведёт кривую из сторон наружу', () => {
    expect(getScreenLinkCurve(FROM_END, TO_END)).toBe(
      'M 200 50 C 280 50, 320 50, 400 50',
    );
  });

  it('свободный конец линии приходит прямо в указатель', () => {
    expect(getScreenLinkCurve(FROM_END, { point: TO_END.point })).toBe(
      'M 200 50 C 280 50, 400 50, 400 50',
    );
  });

  it('рисует стрелку там, куда линия приходит, по её направлению', () => {
    // Линия приходит в левую сторону слева направо: усы смотрят влево
    expect(getScreenLinkArrow(FROM_END, TO_END, ARROW_SIZE)).toBe(
      'M 390 55.5 L 400 50 L 390 44.5',
    );

    // У свободного конца направление задаёт изгиб у начала
    expect(
      getScreenLinkArrow(FROM_END, { point: TO_END.point }, ARROW_SIZE),
    ).toBe('M 390 55.5 L 400 50 L 390 44.5');
  });

  it('без направления стрелки нет', () => {
    const samePoint = { point: FROM_END.point };

    expect(getScreenLinkArrow(samePoint, samePoint, ARROW_SIZE)).toBe('');
  });

  it('линии нет, пока один из её концов не на поле', () => {
    const tiles = new Map([
      [LEFT_ID, LEFT_RECT],
      [RIGHT_ID, RIGHT_RECT],
    ]);

    expect(resolveScreenLinkEnds(link, tiles)).toEqual({
      from: FROM_END,
      to: TO_END,
    });

    expect(
      resolveScreenLinkEnds(link, new Map([[LEFT_ID, LEFT_RECT]])),
    ).toBeUndefined();
  });

  it('конец, который переставляют, идёт за указателем', () => {
    const pointerEnd = { point: { x: 300, y: 300 } };
    const ends = { from: FROM_END, to: TO_END };

    expect(rerouteScreenLinkEnds(ends, 'to', pointerEnd)).toEqual({
      from: FROM_END,
      to: pointerEnd,
    });

    expect(rerouteScreenLinkEnds(ends, 'from', pointerEnd)).toEqual({
      from: pointerEnd,
      to: TO_END,
    });
  });

  it('переставляет конец на другую сторону, не трогая остальное', () => {
    const reattachedPath = reattachScreenLink(link, 'to', {
      id: RIGHT_ID,
      side: 'bottom',
    });

    expect(parseScreenLink({ id: LINK_ID, path: reattachedPath })).toEqual({
      ...link,
      to: { id: RIGHT_ID, side: 'bottom' },
    });
  });

  it('подсвечивает точку, на которую линия сейчас сядет', () => {
    const anchors = getScreenAnchors({ id: RIGHT_ID, ...RIGHT_RECT });
    const view = { x: 100, y: 0, zoom: 0.5 };

    const dots = toScreenAnchorDots(anchors, link.to, view);

    expect(dots.map((dot) => dot.stateClass)).toEqual([
      DM_SCREEN_ANCHOR_CLASS.idle,
      DM_SCREEN_ANCHOR_CLASS.idle,
      DM_SCREEN_ANCHOR_CLASS.idle,
      DM_SCREEN_ANCHOR_CLASS.target,
    ]);

    // Левая сторона окна стоит на поле в (400, 50): на холсте вдвое ближе
    expect(dots.at(-1)?.style).toEqual({ left: '150px', top: '25px' });

    expect(toScreenCanvasPoint({ x: 400, y: 50 }, view)).toEqual({
      x: 150,
      y: 25,
    });
  });

  it('на отдалённом поле линия остаётся той же толщины на экране', () => {
    expect(toScreenLinkStroke('solid', 0.5)).toEqual({
      width: DM_SCREEN_LINK_WIDTH * 2,
      selectedWidth: DM_SCREEN_LINK_SELECTED_WIDTH * 2,
      arrowSize: DM_SCREEN_LINK_ARROW.size * 2,
      hitWidth: 32,
      dashes: '',
    });

    expect(toScreenLinkStroke('dashed', 1).dashes).toBe('10 8');
    expect(toScreenLinkStroke('dotted', 1).dashes).toBe('0 6');
  });

  it('ставит точку на холст', () => {
    expect(toScreenPointStyle({ x: 12, y: 34 })).toEqual({
      left: '12px',
      top: '34px',
    });
  });
});
