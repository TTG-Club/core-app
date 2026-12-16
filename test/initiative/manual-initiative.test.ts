import type { TrackerParticipant } from '~initiative/model';

import { describe, expect, it } from 'vitest';

import {
  getManualInitiativeRange,
  getManualInitiativeUpdate,
  getManualInitiativeValue,
  isManualInitiativeChange,
  isManualInitiativeMode,
} from '~initiative/model';

describe('getManualInitiativeRange', () => {
  it('в режиме броска — грани к20', () => {
    expect(getManualInitiativeRange('roll')).toEqual({ min: 1, max: 20 });
  });

  it('в режиме итога — общие пределы итога, без привязки к бонусу', () => {
    expect(getManualInitiativeRange('total')).toEqual({ min: -20, max: 50 });
  });
});

describe('getManualInitiativeValue', () => {
  it('в режиме итога прибавляет бонус к броску', () => {
    expect(getManualInitiativeValue('total', 12, 4)).toBe(16);
  });

  it('в режиме броска оставляет бросок', () => {
    expect(getManualInitiativeValue('roll', 12, 4)).toBe(12);
  });
});

describe('getManualInitiativeUpdate', () => {
  it('итог уходит как есть, даже вне «к20 + бонус»', () => {
    // Зомби (−2) на инициативе призывателя.
    expect(getManualInitiativeUpdate('total', 20)).toEqual({
      initiativeTotal: 20,
    });
  });

  it('прижимает итог к общим пределам', () => {
    expect(getManualInitiativeUpdate('total', 99)).toEqual({
      initiativeTotal: 50,
    });

    expect(getManualInitiativeUpdate('total', -99)).toEqual({
      initiativeTotal: -20,
    });
  });

  it('в режиме броска прижимает значение к граням к20', () => {
    expect(getManualInitiativeUpdate('roll', 15)).toEqual({
      initiativeRoll: 15,
    });

    expect(getManualInitiativeUpdate('roll', 25)).toEqual({
      initiativeRoll: 20,
    });

    expect(getManualInitiativeUpdate('roll', 0)).toEqual({ initiativeRoll: 1 });
  });
});

describe('isManualInitiativeChange', () => {
  const rolled = {
    initiativeRoll: 22,
    initiativeTotal: 20,
  } as TrackerParticipant;

  const placeholder = { initiativeTotal: 0 } as TrackerParticipant;

  it('тот же итог или бросок — не изменение', () => {
    expect(isManualInitiativeChange({ initiativeTotal: 20 }, rolled)).toBe(
      false,
    );

    expect(isManualInitiativeChange({ initiativeRoll: 22 }, rolled)).toBe(
      false,
    );
  });

  it('другой итог — изменение', () => {
    expect(isManualInitiativeChange({ initiativeTotal: 18 }, rolled)).toBe(
      true,
    );
  });

  it('итог 0 поверх заглушки без броска — изменение', () => {
    expect(isManualInitiativeChange({ initiativeTotal: 0 }, placeholder)).toBe(
      true,
    );
  });
});

describe('isManualInitiativeMode', () => {
  it('узнаёт оба режима', () => {
    expect(isManualInitiativeMode('total')).toBe(true);
    expect(isManualInitiativeMode('roll')).toBe(true);
  });

  it('отвергает прочие значения из хранилища', () => {
    expect(isManualInitiativeMode('d20')).toBe(false);
    expect(isManualInitiativeMode('')).toBe(false);
    expect(isManualInitiativeMode(null)).toBe(false);
  });
});
