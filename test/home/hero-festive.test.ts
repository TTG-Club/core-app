import type { HomeMapFestiveTree } from '~home/hero/model';

import { describe, expect, it } from 'vitest';

import {
  getFestiveStarPath,
  getFestiveTreeLights,
  getFestiveTreeView,
  HOME_HERO_FESTIVE_LIGHT_DURATION,
  HOME_HERO_FESTIVE_LIGHT_SPACING,
  HOME_HERO_FESTIVE_LIGHT_SPREAD,
  HOME_HERO_FESTIVE_LIGHTS_PER_TREE,
  HOME_HERO_FESTIVE_STAR_RAYS,
  HOME_HERO_FESTIVE_TREES,
  isHomeHeroWinter,
} from '~home/hero/model';

/** Ёлка для проверок: в стороне от настоящих, радиус круглый */
const TEST_TREE: HomeMapFestiveTree = { x: 1000, y: 400, radius: 50 };

/** Допуск сравнения расстояний: координаты огоньков округлены до десятых */
const DISTANCE_TOLERANCE = 0.2;

/** Год проверок сезона: без високосного февраля, чтобы не путать даты */
const TEST_YEAR = 2026;

describe('isHomeHeroWinter', () => {
  it('зима — декабрь, январь и февраль', () => {
    expect(isHomeHeroWinter(new Date(TEST_YEAR, 11, 1))).toBe(true);
    expect(isHomeHeroWinter(new Date(TEST_YEAR, 0, 15))).toBe(true);
    expect(isHomeHeroWinter(new Date(TEST_YEAR, 1, 28))).toBe(true);
  });

  it('ноябрь и март — ещё и уже не зима', () => {
    expect(isHomeHeroWinter(new Date(TEST_YEAR, 10, 30))).toBe(false);
    expect(isHomeHeroWinter(new Date(TEST_YEAR, 2, 1))).toBe(false);
  });
});

describe('getFestiveTreeLights', () => {
  const lights = getFestiveTreeLights(TEST_TREE);

  it('на ёлке ровно столько огоньков, сколько задано', () => {
    expect(lights).toHaveLength(HOME_HERO_FESTIVE_LIGHTS_PER_TREE);
  });

  it('узор один и тот же при каждом вызове — сервер и браузер совпадают', () => {
    expect(getFestiveTreeLights(TEST_TREE)).toEqual(lights);
  });

  it('у разных ёлок узоры разные', () => {
    const [leftTree, rightTree] = HOME_HERO_FESTIVE_TREES;

    expect(leftTree).toBeDefined();
    expect(rightTree).toBeDefined();

    if (!leftTree || !rightTree) {
      return;
    }

    const leftOffsets = getFestiveTreeLights(leftTree).map(
      (festiveLight) => festiveLight.x / leftTree.radius,
    );

    const rightOffsets = getFestiveTreeLights(rightTree).map(
      (festiveLight) => festiveLight.x / rightTree.radius,
    );

    expect(leftOffsets).not.toEqual(rightOffsets);
  });

  it('огоньки лежат на кроне и не слипаются', () => {
    const minDistance =
      TEST_TREE.radius * HOME_HERO_FESTIVE_LIGHT_SPREAD.min
      - DISTANCE_TOLERANCE;

    const maxDistance =
      TEST_TREE.radius * HOME_HERO_FESTIVE_LIGHT_SPREAD.max
      + DISTANCE_TOLERANCE;

    const spacing =
      TEST_TREE.radius * HOME_HERO_FESTIVE_LIGHT_SPACING - DISTANCE_TOLERANCE;

    lights.forEach((festiveLight, lightIndex) => {
      const distance = Math.hypot(festiveLight.x, festiveLight.y);

      expect(distance).toBeGreaterThanOrEqual(minDistance);
      expect(distance).toBeLessThanOrEqual(maxDistance);

      lights.slice(lightIndex + 1).forEach((otherLight) => {
        expect(
          Math.hypot(
            otherLight.x - festiveLight.x,
            otherLight.y - festiveLight.y,
          ),
        ).toBeGreaterThanOrEqual(spacing);
      });
    });
  });

  it('цвет не повторяет предыдущий огонёк', () => {
    lights.slice(1).forEach((festiveLight, lightIndex) => {
      expect(festiveLight.color).not.toBe(lights[lightIndex]?.color);
    });
  });

  it('у каждого свой ритм в заданных пределах, сдвиг — внутри периода', () => {
    lights.forEach((festiveLight) => {
      expect(festiveLight.duration).toBeGreaterThanOrEqual(
        HOME_HERO_FESTIVE_LIGHT_DURATION.min,
      );

      expect(festiveLight.duration).toBeLessThanOrEqual(
        HOME_HERO_FESTIVE_LIGHT_DURATION.max,
      );

      expect(festiveLight.delay).toBeLessThanOrEqual(0);
      expect(festiveLight.delay).toBeGreaterThanOrEqual(-festiveLight.duration);
    });
  });
});

describe('getFestiveStarPath', () => {
  it('замкнутый путь: по два угла на луч, первый луч смотрит вверх', () => {
    const starPath = getFestiveStarPath(TEST_TREE.radius);
    const corners = starPath.slice(1, -1).split('L');

    expect(starPath.endsWith('Z')).toBe(true);
    expect(corners).toHaveLength(HOME_HERO_FESTIVE_STAR_RAYS * 2);

    const [firstCornerX, firstCornerY] = (corners[0] ?? '')
      .split(' ')
      .map(Number);

    expect(firstCornerX).toBe(0);
    expect(firstCornerY).toBeLessThan(0);
  });
});

describe('getFestiveTreeView', () => {
  const treeView = getFestiveTreeView(TEST_TREE);

  it('по слою на каждый огонёк, со своим ритмом', () => {
    expect(treeView.lights).toHaveLength(HOME_HERO_FESTIVE_LIGHTS_PER_TREE);

    treeView.lights.forEach((lightView) => {
      expect(lightView.style.animationDuration).toMatch(/^\d+(\.\d+)?s$/);
      expect(lightView.style.animationDelay).toMatch(/^-?\d+(\.\d+)?s$/);
    });
  });

  it('слой ёлки задан в процентах холста карты', () => {
    expect(treeView.style.left).toMatch(/%$/);
    expect(treeView.style.top).toMatch(/%$/);
    expect(treeView.style.width).toMatch(/%$/);
  });
});
