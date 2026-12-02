import type { ScreenWindow } from './schemas';
import type { ScreenPoint, ScreenRect, ScreenTile } from './types';

import { sortBy } from 'es-toolkit';

import {
  DM_SCREEN_AREA_BORDER,
  DM_SCREEN_AREA_LABEL_MIN_WIDTH,
  DM_SCREEN_AREA_MIN_DRAW,
  DM_SCREEN_AREA_SIZE,
} from './constants';
import {
  getScreenMovableWindows,
  getScreenRectCenter,
  keepScreenWindowOnField,
} from './geometry';
import { isScreenAreaPath } from './utils';

/**
 * Запись ширмы — область: рамка с подписью, которая собирает окна в группу.
 * @param screenWindow - запись ширмы
 */
export function isScreenArea(
  screenWindow: Pick<ScreenWindow, 'path'>,
): boolean {
  return isScreenAreaPath(screenWindow.path);
}

/**
 * Прямоугольник, растянутый между двумя точками: в какую сторону тянули,
 * не важно.
 * @param from - где нажали
 * @param to - где указатель сейчас
 */
export function getScreenDrawnRect(
  from: ScreenPoint,
  to: ScreenPoint,
): ScreenRect {
  const x = Math.round(Math.min(from.x, to.x));
  const y = Math.round(Math.min(from.y, to.y));

  return {
    x,
    y,
    width: Math.round(Math.max(from.x, to.x)) - x,
    height: Math.round(Math.max(from.y, to.y)) - y,
  };
}

/**
 * Место новой области по нарисованному прямоугольнику. Слишком маленький
 * прямоугольник — это щелчок: область встаёт обычного размера от его угла.
 * За край поля область не выходит.
 * @param drawn - что нарисовали на поле
 */
export function toScreenAreaRect(drawn: ScreenRect): ScreenRect {
  const isClick =
    drawn.width < DM_SCREEN_AREA_MIN_DRAW
    || drawn.height < DM_SCREEN_AREA_MIN_DRAW;

  return keepScreenWindowOnField(
    isClick ? { ...drawn, ...DM_SCREEN_AREA_SIZE } : drawn,
  );
}

/**
 * Лежит ли точка внутри прямоугольника.
 * @param point - точка на поле
 * @param rect - прямоугольник на поле
 */
function isPointInside(point: ScreenPoint, rect: ScreenRect): boolean {
  return (
    point.x >= rect.x
    && point.x <= rect.x + rect.width
    && point.y >= rect.y
    && point.y <= rect.y + rect.height
  );
}

/**
 * Лежит ли прямоугольник внутри другого целиком.
 * @param nested - что проверяют
 * @param container - в чём оно должно лежать
 */
function isRectInside(nested: ScreenRect, container: ScreenRect): boolean {
  return (
    nested.x >= container.x
    && nested.y >= container.y
    && nested.x + nested.width <= container.x + container.width
    && nested.y + nested.height <= container.y + container.height
  );
}

/**
 * Место и размер записи ширмы вместе с её идентификатором.
 * @param screenWindow - окно или область
 */
function toTile(screenWindow: ScreenTile): ScreenTile {
  return {
    id: screenWindow.id,
    x: screenWindow.x,
    y: screenWindow.y,
    width: screenWindow.width,
    height: screenWindow.height,
  };
}

/**
 * Что едет вместе с областью. Окно входит в область, если в ней его
 * середина: окно, чуть вылезшее за рамку, всё равно её. Вложенная область —
 * только если лежит внутри целиком. Закреплённые окна остаются на месте.
 * @param area - область, которую двигают
 * @param windows - окна ширмы, свёрнутые тоже: они развернутся там же
 * @param areas - все области ширмы
 */
export function getScreenAreaMembers(
  area: ScreenTile,
  windows: ReadonlyArray<ScreenWindow>,
  areas: ReadonlyArray<ScreenWindow>,
): Array<ScreenTile> {
  return [
    ...getScreenMovableWindows(windows).filter((screenWindow) =>
      isPointInside(getScreenRectCenter(screenWindow), area),
    ),
    ...areas.filter(
      (nestedArea) =>
        nestedArea.id !== area.id && isRectInside(nestedArea, area),
    ),
  ].map(toTile);
}

/**
 * Сдвигает область вместе с её окнами. Область не уходит за край поля, а
 * окна едут ровно на столько же, на сколько она.
 * @param area - область до сдвига
 * @param members - что едет вместе с ней, до сдвига
 * @param delta - на сколько сдвинулся указатель на поле
 * @returns область и её окна на новых местах
 */
export function moveScreenArea(
  area: ScreenTile,
  members: ReadonlyArray<ScreenTile>,
  delta: ScreenPoint,
): Array<ScreenTile> {
  const movedArea = keepScreenWindowOnField({
    ...toTile(area),
    x: Math.round(area.x + delta.x),
    y: Math.round(area.y + delta.y),
  });

  const areaShift = { x: movedArea.x - area.x, y: movedArea.y - area.y };

  return [
    { id: area.id, ...movedArea },
    ...members.map((member) => ({
      id: member.id,
      ...keepScreenWindowOnField({
        ...member,
        x: member.x + areaShift.x,
        y: member.y + areaShift.y,
      }),
    })),
  ];
}

/**
 * Области в порядке отрисовки: большие ниже, поэтому вложенную область
 * видно и за её подпись можно взяться.
 * @param areas - области ширмы
 */
export function sortScreenAreas<Area extends ScreenRect>(
  areas: ReadonlyArray<Area>,
): Array<Area> {
  return sortBy(areas, [(area) => -(area.width * area.height)]);
}

/**
 * Вид рамки области: на экране она одной толщины, как бы далеко ни было
 * поле.
 * @param zoom - масштаб поля
 */
export function toScreenAreaFrameStyle(
  zoom: number,
): Record<'borderWidth', string> {
  return { borderWidth: `${DM_SCREEN_AREA_BORDER / zoom}px` };
}

/**
 * Название области, которое пора записать, по тексту из поля ввода. Пустое
 * или прежнее название записывать незачем.
 * @param draftTitle - что набрано в поле
 * @param currentTitle - как область называется сейчас
 */
export function toScreenAreaTitle(
  draftTitle: string,
  currentTitle: string,
): string | undefined {
  const trimmedTitle = draftTitle.trim();

  return trimmedTitle && trimmedTitle !== currentTitle
    ? trimmedTitle
    : undefined;
}

/**
 * Выделяет текст поля ввода целиком: название чаще заменяют, чем
 * дописывают.
 * @param event - поле получило фокус
 */
export function selectScreenInputText(event: FocusEvent): void {
  if (event.target instanceof HTMLInputElement) {
    event.target.select();
  }
}

/**
 * Вид подписи области. Поле отдаляют, а подпись остаётся читаемой: она
 * увеличена обратно масштабу и не шире самой области на экране.
 * @param width - ширина области на поле, px
 * @param zoom - масштаб поля
 */
export function toScreenAreaLabelStyle(
  width: number,
  zoom: number,
): Record<'transform' | 'maxWidth', string> {
  return {
    transform: `scale(${1 / zoom})`,
    maxWidth: `${Math.max(DM_SCREEN_AREA_LABEL_MIN_WIDTH, width * zoom)}px`,
  };
}
