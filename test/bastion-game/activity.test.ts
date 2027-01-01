import type {
  BastionActivity,
  BastionActivityOrder,
  PlayerBastion,
  PlayerBastionFacility,
} from '~bastion-game/model';
import type { BastionRules } from '~bastions/model';

import { describe, expect, it } from 'vitest';

import {
  formatLedgerAmount,
  getBasicEnlargement,
  getBastionDefenders,
  getBastionWorkload,
  getBuildTermsText,
  getConstructionText,
  getEnlargementDurationText,
  getFacilityIcon,
  getOptionTermsText,
  getOrderTitle,
  getSpecialEnlargement,
  getTurnsFor,
  isBastionOrderCode,
} from '~bastion-game/model';

/**
 * Приказ из журнала; поля, не влияющие на заголовок, заполнены как попало.
 *
 * @param overrides Поля, которые важны для проверки.
 * @returns приказ.
 */
function createOrder(
  overrides: Partial<BastionActivityOrder> = {},
): BastionActivityOrder {
  return {
    id: 'order',
    facilityId: 'facility',
    facilityName: 'Библиотека',
    order: { value: 'RESEARCH', name: 'Изучать' },
    optionName: 'Тема',
    costGp: 0,
    givenOnTurn: 1,
    completesOnTurn: 2,
    status: 'ACTIVE',
    givenBy: 'user',
    note: null,
    result: null,
    canCancel: true,
    ...overrides,
  };
}

describe('getTurnsFor', () => {
  it('округляет дни вверх до ходов по 7 дней', () => {
    expect(getTurnsFor(7)).toBe(1);
    expect(getTurnsFor(8)).toBe(2);
    expect(getTurnsFor(20)).toBe(3);
  });

  it('без срока — один ход', () => {
    expect(getTurnsFor(null)).toBe(1);
    expect(getTurnsFor(0)).toBe(1);
  });
});

describe('isBastionOrderCode', () => {
  it('узнаёт приказы бастиона', () => {
    expect(isBastionOrderCode('MAINTAIN')).toBe(true);
    expect(isBastionOrderCode('DANCE')).toBe(false);
  });
});

describe('getOptionTermsText', () => {
  it('показывает цену и срок, без срока — неделя', () => {
    expect(getOptionTermsText({ cost: 10, days: 14 })).toBe('14 дн. · 10 зм');
    expect(getOptionTermsText({})).toBe('7 дн. · бесплатно');
  });

  it('цена по правилу — пояснением', () => {
    expect(getOptionTermsText({ costNote: 'по таблице' })).toBe(
      '7 дн. · цена по правилу: по таблице',
    );
  });
});

describe('getBuildTermsText', () => {
  it('тесное строится 3 хода', () => {
    expect(getBuildTermsText('CRAMPED')).toBe('500 зм · 20 дн. (ходов: 3)');
  });
});

describe('getOrderTitle', () => {
  it('собирает приказ, сооружение и вариант', () => {
    expect(getOrderTitle(createOrder())).toBe('Изучать — Библиотека: Тема');
  });

  it('«Обслуживать» без сооружения — всему бастиону', () => {
    expect(
      getOrderTitle(
        createOrder({
          facilityName: null,
          optionName: null,
          order: { value: 'MAINTAIN', name: 'Обслуживать' },
        }),
      ),
    ).toBe('Обслуживать — Обслуживание');
  });
});

describe('formatLedgerAmount', () => {
  it('ставит знак', () => {
    expect(formatLedgerAmount(500)).toBe('+500 зм');
    expect(formatLedgerAmount(-10)).toBe('−10 зм');
  });
});

/**
 * Сооружение персонажа с одним приказом.
 *
 * @param id Идентификатор.
 * @param overrides Поля, которые важны для проверки.
 * @returns сооружение.
 */
function createFacility(
  id: string,
  overrides: Partial<PlayerBastionFacility> = {},
): PlayerBastionFacility {
  return {
    id,
    facilityUrl: id,
    name: id,
    space: { value: 'ROOMY', name: 'Вместительное', squares: 16 },
    orders: [{ value: 'TRADE', name: 'Торговать' }],
    prerequisiteConfirmed: true,
    choices: [],
    status: 'READY',
    enlargeable: true,
    ...overrides,
  };
}

/**
 * Бастион с одним персонажем.
 *
 * @param facilities Сооружения персонажа.
 * @returns бастион.
 */
function createBastion(
  facilities: Array<PlayerBastionFacility>,
): PlayerBastion {
  return {
    id: 'bastion',
    gameId: null,
    ownerId: 'user',
    name: 'Вороний утёс',
    status: 'ACTIVE',
    turn: 1,
    treasuryGp: 0,
    version: 1,
    owned: true,
    canManage: true,
    canEdit: true,
    canLeaveGame: false,
    members: [
      {
        id: 'member',
        userId: 'user',
        characterName: 'Дриззт',
        characterLevel: 9,
        specialFacilityLimit: 4,
        canEditFacilities: false,
        basicComplete: true,
        canGiveOrders: true,
        facilities,
      },
    ],
  };
}

describe('сводка бастиона', () => {
  it('считает занятыми построенные сооружения с выполняемым приказом', () => {
    const bastion = createBastion([
      createFacility('armory'),
      createFacility('library'),
      createFacility('smithy', { status: 'BUILDING' }),
      createFacility('kitchen', { orders: [] }),
    ]);

    const activity: BastionActivity = {
      orders: [
        createOrder({ id: 'active', facilityId: 'armory' }),
        createOrder({
          id: 'done',
          facilityId: 'library',
          status: 'COMPLETED',
        }),
      ],
      turns: [],
      ledger: [],
      events: [],
    };

    expect(getBastionWorkload(bastion, activity)).toEqual({
      count: 1,
      total: 2,
    });
  });

  it('складывает защитников всех бараков, без бараков их нет', () => {
    expect(
      getBastionDefenders(
        createBastion([
          createFacility('barrack-1', { defenders: 4, defenderCapacity: 12 }),
          createFacility('barrack-2', { defenderCapacity: 24 }),
          createFacility('library'),
        ]),
      ),
    ).toEqual({ count: 4, total: 36 });

    expect(
      getBastionDefenders(createBastion([createFacility('library')])),
    ).toBeUndefined();
  });
});

describe('сооружение на карточке', () => {
  it('значок — по первому приказу, без приказов — общий', () => {
    expect(getFacilityIcon(createFacility('armory'))).toBe('tabler:scale');

    expect(getFacilityIcon(createFacility('kitchen', { orders: [] }))).toBe(
      'tabler:building-castle',
    );
  });

  it('стройка и расширение подписаны сроком, без них подписи нет', () => {
    expect(
      getConstructionText(
        createFacility('smithy', { status: 'BUILDING', readyOnTurn: 2 }),
        1,
      ),
    ).toBe('Строится, остался 1 ход');

    expect(
      getConstructionText(
        createFacility('smithy', {
          pendingSpace: { value: 'VAST', name: 'Просторное', squares: 36 },
          pendingReadyOnTurn: 4,
        }),
        1,
      ),
    ).toBe('Расширяется до «Просторное», осталось 3 хода');

    expect(getConstructionText(createFacility('smithy'), 1)).toBe('');
  });
});

describe('условия расширения', () => {
  const rules: BastionRules = {
    categories: [],
    spaces: [
      {
        value: 'CRAMPED',
        name: 'Тесное',
        squares: 4,
        buildCost: 500,
        buildDays: 20,
        enlargeTo: 'ROOMY',
        enlargeCost: 500,
        enlargeDays: 25,
      },
      {
        value: 'VAST',
        name: 'Просторное',
        squares: 36,
        buildCost: 3000,
        buildDays: 125,
        enlargeTo: null,
        enlargeCost: null,
        enlargeDays: null,
      },
    ],
    orders: [],
    prerequisites: [],
    specialFacilities: [],
    startingBasicFacilities: [],
    defensiveWall: {
      height: 20,
      costPerSquare: 250,
      daysPerSquare: 10,
      defenderDiceReduction: 2,
    },
  };

  const garden = { url: 'garden-dmg', name: { rus: 'Сад', eng: 'Garden' } };

  it('базовое — до следующего пространства по цене правил', () => {
    expect(getBasicEnlargement(rules, 'CRAMPED')).toEqual({
      space: 'ROOMY',
      cost: 500,
      days: 25,
    });

    expect(getBasicEnlargement(rules, 'VAST')).toBeUndefined();
  });

  it('специализированное — по своему описанию', () => {
    expect(
      getSpecialEnlargement({
        ...garden,
        enlargement: { space: 'VAST', cost: 2000, days: null },
      }),
    ).toEqual({ space: 'VAST', cost: 2000, days: undefined });

    expect(
      getSpecialEnlargement({ ...garden, enlargement: null }),
    ).toBeUndefined();
  });

  it('срок — в ходах и днях, без дней — один ход', () => {
    expect(getEnlargementDurationText(80)).toBe('12 ходов (80 дн.)');
    expect(getEnlargementDurationText(undefined)).toBe('1 ход');
  });
});
