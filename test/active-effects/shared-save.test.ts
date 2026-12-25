import { describe, expect, it } from 'vitest';

import {
  describeActiveEffect,
  describeEffectScenario,
  normalizeLoadedActiveEffects,
} from '~active-effects/model';

import { createRawEffect, SAVE_DC } from './fixtures';

/**
 * Общий спасбросок и порог провала — «Ручной арбалет дроу»: провал —
 * отравлен, провал на 5 или больше — ещё и без сознания.
 */

/** Порог правила «на 5 или больше». */
const FAIL_BY = 5;

/**
 * Эффект со спасброском, как его отдал сервер.
 *
 * @param saveFields поля спасброска поверх обычных.
 * @returns запись эффекта.
 */
function createSleep(saveFields: Record<string, unknown>) {
  return createRawEffect({
    id: 'sleep',
    name: 'Бессознательный',
    effectTarget: 'target',
    conditionKey: 'unconscious',
    applySave: {
      ability: 'constitution',
      dc: SAVE_DC,
      onSuccess: 'negate',
      ...saveFields,
    },
  });
}

describe('общий спасбросок и порог провала', () => {
  it('поля переживают загрузку, порог строкой становится числом', () => {
    const [effect] = normalizeLoadedActiveEffects([
      createSleep({ shared: true, failBy: '5' }),
    ]);

    expect(effect?.applySave).toMatchObject({ shared: true, failBy: FAIL_BY });
  });

  it('негодные значения выпадают, спасбросок остаётся', () => {
    const [effect] = normalizeLoadedActiveEffects([
      createSleep({ shared: 'да', failBy: 0 }),
    ]);

    expect(effect?.applySave?.shared).toBeUndefined();
    expect(effect?.applySave?.failBy).toBeUndefined();
    expect(effect?.applySave?.dc).toBe(SAVE_DC);
  });

  it('сводка и описание называют общий бросок и порог', () => {
    const [effect] = normalizeLoadedActiveEffects([
      createSleep({ shared: true, failBy: FAIL_BY }),
    ]);

    expect(effect).toBeDefined();

    if (!effect) {
      return;
    }

    const scenario = describeEffectScenario(effect, 'creatureAction');

    expect(scenario).toContain('общий с другими эффектами');
    expect(scenario).toContain('Провал на 5 или больше — ');

    expect(describeActiveEffect(effect)).toContain(
      'только при провале на 5 или больше',
    );
  });
});
