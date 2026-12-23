import { describe, expect, it } from 'vitest';

import {
  getAttentionReason,
  getGameCardPriceLabel,
  getGameSeoDescription,
  getNearestPaidSession,
  getNearestSessionStart,
  getNextSessionLabel,
  groupSessionsByPeriod,
  parseGame,
  parseGameSessions,
} from '~find-game/model';

const NEXT_SESSION = {
  id: 'meeting-1',
  startsAt: '2026-09-09T22:00:00Z',
  estimatedDurationMinutes: 180,
  priceAmount: 1500,
  priceCurrency: 'RUB',
};

describe('карточка ближайшей встречи', () => {
  it('читает сведения о встрече и собственном участии из API', () => {
    const game = parseGame({
      id: 'game-1',
      masterId: 'master-1',
      nextSession: NEXT_SESSION,
      myRegistrationStatus: 'PENDING',
    });

    expect(game.nextSession).toEqual(NEXT_SESSION);
    expect(game.myRegistrationStatus).toBe('PENDING');
  });

  it('старый ответ без сводки остаётся читаемым', () => {
    const game = parseGame({ id: 'game-1', masterId: 'master-1' });

    expect(game.nextSession).toBeNull();
    expect(game.myRegistrationStatus).toBeNull();
    expect(getNextSessionLabel(game.nextSession)).toBe('Время согласуется');
  });

  it('показывает цену за сессию, а без цены называет игру платной', () => {
    const game = parseGame({
      id: 'game-1',
      masterId: 'master-1',
      costType: 'PAID',
      nextSession: NEXT_SESSION,
    });

    expect(getGameCardPriceLabel(game)).toContain('RUB с игрока за сессию');

    expect(getGameCardPriceLabel({ ...game, nextSession: null })).toBe(
      'Платно',
    );

    expect(getGameCardPriceLabel({ ...game, costType: 'FREE' })).toBe(
      'Бесплатно',
    );
  });

  it('без назначенной встречи показывает цену игры по умолчанию', () => {
    const game = parseGame({
      id: 'game-1',
      masterId: 'master-1',
      costType: 'PAID',
      priceAmount: 2000,
      priceCurrency: 'RUB',
      paymentType: 'PREPAYMENT',
    });

    expect(getGameCardPriceLabel(game)).toContain('RUB с игрока за сессию');
    expect(getGameCardPriceLabel(game)).toMatch(/^2\s000 RUB/u);
  });

  it('ставит цену за сессию в начало описания для превью ссылки', () => {
    const game = parseGame({
      id: 'game-1',
      masterId: 'master-1',
      costType: 'PAID',
      priceAmount: 2000,
      priceCurrency: 'RUB',
      paymentType: 'PREPAYMENT',
    });

    expect(getGameSeoDescription(game, 'Описание')).toMatch(
      /^2\s000 RUB с игрока за сессию · Описание$/u,
    );

    expect(
      getGameSeoDescription({ ...game, costType: 'FREE' }, 'Описание'),
    ).toBe('Описание');
  });

  it('показывает переход через полночь и часовой пояс', () => {
    const label = getNextSessionLabel(NEXT_SESSION, 'UTC');

    expect(label).toContain('22:00');
    expect(label).toContain('01:00');
    expect(label).toContain('UTC');
  });

  it('не принимает повреждённую дату ближайшей встречи', () => {
    expect(() =>
      parseGame({
        id: 'game-1',
        masterId: 'master-1',
        nextSession: { ...NEXT_SESSION, startsAt: 'not-a-date' },
      }),
    ).toThrow();
  });
});

describe('список расписания', () => {
  it('сортирует и группирует встречи без изменения исходного порядка', () => {
    const starts = [
      null,
      '2026-09-20T18:00:00Z',
      '2026-09-10T18:00:00Z',
      '2026-09-09T20:00:00Z',
      '2026-09-08T18:00:00Z',
      '2026-09-09T10:00:00Z',
    ];

    const sessions = parseGameSessions(
      starts.map((startsAt, index) => ({
        id: `meeting-${index}`,
        gameId: 'game-1',
        title: 'Встреча',
        startsAt,
        status: 'SCHEDULED',
      })),
    );

    const original = sessions.map((session) => session.id);

    const groups = groupSessionsByPeriod(
      sessions,
      Date.parse('2026-09-09T00:00:00Z'),
      Date.parse('2026-09-10T00:00:00Z'),
      Date.parse('2026-09-14T00:00:00Z'),
    );

    expect(groups.map((group) => group.key)).toEqual([
      'today',
      'week',
      'later',
      'past',
      'unscheduled',
    ]);

    expect(groups[0]?.sessions.map((session) => session.id)).toEqual([
      'meeting-5',
      'meeting-3',
    ]);

    expect(sessions.map((session) => session.id)).toEqual(original);
  });
});

describe('ближайшая встреча из расписания', () => {
  const now = Date.parse('2026-09-10T12:00:00Z');

  const sessions = parseGameSessions([
    {
      id: 'past',
      gameId: 'game-1',
      startsAt: '2026-09-09T18:00:00Z',
      status: 'SCHEDULED',
      priceAmount: 500,
      priceCurrency: 'RUB',
    },
    {
      id: 'cancelled',
      gameId: 'game-1',
      startsAt: '2026-09-11T18:00:00Z',
      status: 'CANCELLED',
      priceAmount: 500,
      priceCurrency: 'RUB',
    },
    {
      id: 'trial',
      gameId: 'game-1',
      startsAt: '2026-09-12T18:00:00Z',
      status: 'SCHEDULED',
    },
    {
      id: 'paid-later',
      gameId: 'game-1',
      startsAt: '2026-09-20T18:00:00Z',
      status: 'SCHEDULED',
      priceAmount: 700,
      priceCurrency: 'RUB',
    },
    {
      id: 'paid',
      gameId: 'game-1',
      startsAt: '2026-09-15T18:00:00Z',
      status: 'SCHEDULED',
      priceAmount: 500,
      priceCurrency: 'RUB',
    },
    {
      id: 'open-date',
      gameId: 'game-1',
      startsAt: null,
      status: 'SCHEDULED',
      priceAmount: 500,
      priceCurrency: 'RUB',
    },
  ]);

  it('берёт запланированную встречу впереди, минуя прошедшие и отменённые', () => {
    expect(getNearestSessionStart(sessions, now)).toBe('2026-09-12T18:00:00Z');
  });

  it('бесплатная пробная встреча не подменяет цену следующей платной', () => {
    expect(getNearestPaidSession(sessions, now)?.id).toBe('paid');
  });

  it('без платных встреч впереди цены нет', () => {
    expect(
      getNearestPaidSession(sessions, Date.parse('2026-09-21T00:00:00Z')),
    ).toBeNull();
  });
});

describe('причина в «Требуют внимания»', () => {
  const MASTER_ID = 'master-1';

  it('мастеру называет число неразобранных заявок', () => {
    const game = parseGame({
      id: 'game-1',
      masterId: MASTER_ID,
      takenSeats: 3,
      approvedSeats: 1,
      nextSession: NEXT_SESSION,
    });

    expect(getAttentionReason(game, MASTER_ID)).toBe('2 заявки ждут решения');
  });

  it('игроку чужие заявки не называет', () => {
    const game = parseGame({
      id: 'game-1',
      masterId: MASTER_ID,
      takenSeats: 3,
      approvedSeats: 1,
      nextSession: NEXT_SESSION,
    });

    expect(getAttentionReason(game, 'player-1')).toBe(
      'Разобрать заявки или назначить встречу',
    );
  });

  it('отличает встречу без даты от отсутствия встреч', () => {
    const withoutDate = parseGame({
      id: 'game-1',
      masterId: MASTER_ID,
      nextSession: { ...NEXT_SESSION, startsAt: null },
    });

    const withoutSession = parseGame({ id: 'game-2', masterId: MASTER_ID });

    expect(getAttentionReason(withoutDate, MASTER_ID)).toBe('Встреча без даты');

    expect(getAttentionReason(withoutSession, MASTER_ID)).toBe(
      'Встреча не назначена',
    );
  });
});

describe('брошенная игра', () => {
  it('читает срок автоотмены из ответа мастеру', () => {
    const game = parseGame({
      id: 'game-1',
      masterId: 'master-1',
      autoCancelAt: '2026-10-30T15:30:00Z',
    });

    expect(game.autoCancelAt).toBe('2026-10-30T15:30:00Z');
  });

  it('без вопроса мастеру срока нет', () => {
    const game = parseGame({ id: 'game-1', masterId: 'master-1' });

    expect(game.autoCancelAt).toBeNull();
  });
});
