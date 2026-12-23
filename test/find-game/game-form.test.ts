import type { CreateGameRequest, GameSchedule } from '~find-game/model';

import { describe, expect, it } from 'vitest';

import {
  createGameRequestSchema,
  fromLocalDateTimeInput,
  getDefaultSessionStart,
  getGameAgeLabel,
  getGameFormatLabel,
  getGameInviteLink,
  getGameJoinLink,
  getGamePlayersLabel,
  getGameRoute,
  getGameScheduleLabel,
  getGameScheduleShortLabel,
  getGenresLabel,
  getSessionDurationLabel,
  getSessionPriceLabel,
  normalizeGenres,
  toGameScheduleRequest,
  toLocalDateTimeInput,
} from '~find-game/model';

/** Онлайн-игра без города: минимально допустимое тело создания. */
function onlineGame(
  overrides: Partial<CreateGameRequest> = {},
): CreateGameRequest {
  return {
    title: 'Проклятие Страда',
    system: 'DND_2024',
    description: 'Готическая кампания',
    requirements: 'Совершеннолетние игроки',
    type: 'ONLINE',
    playersToStart: 3,
    maxPlayers: 5,
    startingLevel: 1,
    crossplayAllowed: false,
    requiresCompletePlayerProfile: false,
    durationType: 'CAMPAIGN',
    costType: 'FREE',
    visibility: 'PUBLIC',
    masterChatUrl: 'https://t.me/master',
    ...overrides,
  };
}

describe('расписание игры', () => {
  it.each<[GameSchedule, string]>([
    [
      { frequency: 'WEEKLY', daysOfWeek: ['SATURDAY'], timeOfDay: '19:00' },
      'По субботам, 19:00 МСК',
    ],
    [
      {
        frequency: 'WEEKLY',
        daysOfWeek: ['FRIDAY', 'MONDAY', 'WEDNESDAY'],
        timeOfDay: null,
      },
      'По понедельникам, средам и пятницам',
    ],
    [
      { frequency: 'WEEKLY', daysOfWeek: [], timeOfDay: '19:00' },
      'Раз в неделю, 19:00 МСК',
    ],
    [
      { frequency: 'BIWEEKLY', daysOfWeek: ['SUNDAY'], timeOfDay: '12:30' },
      'Раз в две недели по воскресеньям, 12:30 МСК',
    ],
    [{ frequency: 'MONTHLY', daysOfWeek: [], timeOfDay: null }, 'Раз в месяц'],
    [
      { frequency: 'DAILY', daysOfWeek: [], timeOfDay: '22:00' },
      'Каждый день в 22:00 МСК',
    ],
  ])('подпись %j', (schedule, label) => {
    expect(getGameScheduleLabel(schedule)).toBe(label);
  });

  it.each<[GameSchedule, string]>([
    [
      { frequency: 'WEEKLY', daysOfWeek: ['SATURDAY'], timeOfDay: '19:00' },
      'Сб, 19:00 МСК',
    ],
    [
      {
        frequency: 'WEEKLY',
        daysOfWeek: ['FRIDAY', 'MONDAY', 'TUESDAY'],
        timeOfDay: '19:00',
      },
      'Пн, Вт, Пт, 19:00 МСК',
    ],
    [
      {
        frequency: 'WEEKLY',
        daysOfWeek: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'SUNDAY'],
        timeOfDay: null,
      },
      'Пн–Ср, Вс',
    ],
    [{ frequency: 'WEEKLY', daysOfWeek: [], timeOfDay: null }, 'Раз в неделю'],
    [
      { frequency: 'BIWEEKLY', daysOfWeek: ['SATURDAY'], timeOfDay: '19:00' },
      'Раз в 2 нед., Сб, 19:00 МСК',
    ],
    [
      { frequency: 'MONTHLY', daysOfWeek: [], timeOfDay: '19:00' },
      'Раз в месяц, 19:00 МСК',
    ],
    [
      { frequency: 'DAILY', daysOfWeek: [], timeOfDay: '22:00' },
      'Ежедневно, 22:00 МСК',
    ],
  ])('короткая подпись %j', (schedule, label) => {
    expect(getGameScheduleShortLabel(schedule)).toBe(label);
  });

  it('снятое расписание уходит пустым объектом', () => {
    const parsed = createGameRequestSchema.parse(
      onlineGame({ schedule: toGameScheduleRequest(null) }),
    );

    expect(parsed.schedule).toEqual({});
  });
});

describe('тело создания игры', () => {
  it('принимает систему, добавленную в справочник после сборки frontend', () => {
    const parsed = createGameRequestSchema.parse(
      onlineGame({ system: 'PATHFINDER_2E' }),
    );

    expect(parsed.system).toBe('PATHFINDER_2E');
  });

  it.each(['', '   '])('без контакта мастера не проходит: «%s»', (contact) => {
    const validation = createGameRequestSchema.safeParse(
      onlineGame({ masterChatUrl: contact }),
    );

    expect(validation.error?.issues).toMatchObject([
      { code: 'too_small', path: ['masterChatUrl'] },
    ]);
  });

  it.each(['@master', 't.me/master', 'asdf', 'https://asdf', 'mailto:a@b.ru'])(
    'контакт мастера не ссылкой не проходит: %s',
    (contact) => {
      const validation = createGameRequestSchema.safeParse(
        onlineGame({ masterChatUrl: contact }),
      );

      expect(validation.error?.issues.map((issue) => issue.path)).toEqual([
        ['masterChatUrl'],
      ]);
    },
  );

  it.each(['https://vk.com/id1', ' https://t.me/master ', 'https://клуб.рф/я'])(
    'контакт мастера ссылкой проходит: %s',
    (contact) => {
      const parsed = createGameRequestSchema.parse(
        onlineGame({ masterChatUrl: contact }),
      );

      expect(parsed.masterChatUrl).toBe(contact.trim());
    },
  );

  it('своя система без названия не проходит', () => {
    const homebrewValidation = createGameRequestSchema.safeParse(
      onlineGame({ system: 'HOMEBREW', customSystem: '   ' }),
    );

    expect(homebrewValidation.success).toBe(false);

    expect(homebrewValidation.error?.issues.map((issue) => issue.path)).toEqual(
      [['customSystem']],
    );
  });

  it('своя система с названием проходит', () => {
    const homebrewGame = createGameRequestSchema.parse(
      onlineGame({ system: 'HOMEBREW', customSystem: ' Мир Тьмы ' }),
    );

    expect(homebrewGame.customSystem).toBe('Мир Тьмы');
  });

  it('сохраняет выбранную платформу онлайн-игры', () => {
    const parsed = createGameRequestSchema.parse(
      onlineGame({ onlinePlatform: 'FOUNDRY_VTT' }),
    );

    expect(parsed.onlinePlatform).toBe('FOUNDRY_VTT');
  });

  it('не принимает неизвестную платформу из формы', () => {
    expect(() =>
      createGameRequestSchema.parse({
        ...onlineGame(),
        onlinePlatform: 'UNKNOWN_PLATFORM',
      }),
    ).toThrow();
  });

  it('платная игра требует цену за сессию целиком', () => {
    expect(
      createGameRequestSchema.safeParse(onlineGame({ costType: 'PAID' }))
        .success,
    ).toBe(false);

    const paid = createGameRequestSchema.parse(
      onlineGame({
        costType: 'PAID',
        priceAmount: 1500,
        priceCurrency: 'RUB',
        paymentType: 'POSTPAYMENT',
      }),
    );

    expect(paid.priceAmount).toBe(1500);
  });

  it('у бесплатной игры цена не допускается', () => {
    const freeValidation = createGameRequestSchema.safeParse(
      onlineGame({ priceAmount: 1500 }),
    );

    expect(freeValidation.success).toBe(false);

    expect(freeValidation.error?.issues.map((issue) => issue.path)).toEqual([
      ['priceAmount'],
    ]);
  });

  it('минимальная онлайн-игра проходит проверку', () => {
    const parsed = createGameRequestSchema.parse(onlineGame());

    expect(parsed.title).toBe('Проклятие Страда');
    expect(parsed.city).toBeUndefined();
  });

  it('город допустим только у игры вживую', () => {
    // Сервис отвергает город у ONLINE, а у TEXT он не имеет смысла.
    expect(() =>
      createGameRequestSchema.parse(onlineGame({ city: 'Кишинёв' })),
    ).toThrow();

    expect(() =>
      createGameRequestSchema.parse(
        onlineGame({ type: 'TEXT', city: 'Кишинёв' }),
      ),
    ).toThrow();

    const offline = createGameRequestSchema.parse(
      onlineGame({ type: 'OFFLINE', city: 'Кишинёв' }),
    );

    expect(offline.city).toBe('Кишинёв');
  });

  it('игроков для старта не может быть больше максимума', () => {
    expect(() =>
      createGameRequestSchema.parse(
        onlineGame({ playersToStart: 6, maxPlayers: 5 }),
      ),
    ).toThrow();

    expect(() =>
      createGameRequestSchema.parse(
        onlineGame({ playersToStart: 5, maxPlayers: 5 }),
      ),
    ).not.toThrow();
  });

  it('минимальный возраст не может превышать максимальный', () => {
    expect(() =>
      createGameRequestSchema.parse(onlineGame({ minAge: 30, maxAge: 18 })),
    ).toThrow();
  });

  it('возрастные границы независимы', () => {
    expect(
      createGameRequestSchema.parse(onlineGame({ minAge: 18 })).minAge,
    ).toBe(18);

    expect(
      createGameRequestSchema.parse(onlineGame({ maxAge: 30 })).maxAge,
    ).toBe(30);

    expect(createGameRequestSchema.parse(onlineGame()).minAge).toBeUndefined();
  });

  it('стартовый уровень ограничен диапазоном 1–20', () => {
    expect(() =>
      createGameRequestSchema.parse(onlineGame({ startingLevel: 0 })),
    ).toThrow();

    expect(() =>
      createGameRequestSchema.parse(onlineGame({ startingLevel: 21 })),
    ).toThrow();

    expect(() =>
      createGameRequestSchema.parse(onlineGame({ startingLevel: 20 })),
    ).not.toThrow();
  });

  it('пустое название и описание не проходят', () => {
    expect(() =>
      createGameRequestSchema.parse(onlineGame({ title: '   ' })),
    ).toThrow();

    expect(() =>
      createGameRequestSchema.parse(onlineGame({ description: '' })),
    ).toThrow();

    expect(() =>
      createGameRequestSchema.parse(onlineGame({ requirements: '  ' })),
    ).toThrow();
  });

  it('слишком длинное название не проходит', () => {
    expect(() =>
      createGameRequestSchema.parse(onlineGame({ title: 'а'.repeat(151) })),
    ).toThrow();
  });

  it('пустые необязательные поля превращаются в отсутствующие', () => {
    // Иначе сервис получил бы пустую строку там, где ждёт URL, и ответил 400.
    const parsed = createGameRequestSchema.parse(
      onlineGame({ imageUrl: '', virtualTableUrl: '' }),
    );

    expect(parsed.imageUrl).toBeUndefined();
    expect(parsed.virtualTableUrl).toBeUndefined();
  });

  it('принимает несколько жанров', () => {
    const parsed = createGameRequestSchema.parse(
      onlineGame({ genres: ['Готическое фэнтези', 'Хоррор'] }),
    );

    expect(parsed.genres).toEqual(['Готическое фэнтези', 'Хоррор']);
  });

  it('жанров не больше десяти', () => {
    const tooMany = Array.from({ length: 11 }, (_, index) => `Жанр ${index}`);

    expect(() =>
      createGameRequestSchema.parse(onlineGame({ genres: tooMany })),
    ).toThrow();
  });

  it('слишком длинный жанр не проходит', () => {
    expect(() =>
      createGameRequestSchema.parse(onlineGame({ genres: ['а'.repeat(101)] })),
    ).toThrow();
  });

  it('источников не больше пятидесяти', () => {
    const tooMany = Array.from({ length: 51 }, (_, index) => `Книга ${index}`);

    expect(() =>
      createGameRequestSchema.parse(onlineGame({ allowedSources: tooMany })),
    ).toThrow();
  });

  it('бесплатная игра обходится без цены', () => {
    const free = createGameRequestSchema.parse(onlineGame());

    expect(free.costType).toBe('FREE');
    expect('priceAmount' in free).toBe(false);
  });

  it('приватная игра отличается только видимостью', () => {
    const parsed = createGameRequestSchema.parse(
      onlineGame({ visibility: 'PRIVATE' }),
    );

    expect(parsed.visibility).toBe('PRIVATE');
  });

  it('сохраняет мессенджеры для связи и пустой выбор', () => {
    expect(
      createGameRequestSchema.parse(
        onlineGame({ contactMessengers: ['DISCORD', 'MAX'] }),
      ).contactMessengers,
    ).toEqual(['DISCORD', 'MAX']);

    expect(
      createGameRequestSchema.parse(onlineGame({ contactMessengers: [] }))
        .contactMessengers,
    ).toEqual([]);
  });

  it('сохраняет требование заполненного профиля игрока', () => {
    const parsed = createGameRequestSchema.parse(
      onlineGame({ requiresCompletePlayerProfile: true }),
    );

    expect(parsed.requiresCompletePlayerProfile).toBe(true);
  });
});

describe('подписи игры', () => {
  const game = {
    type: 'OFFLINE' as const,
    city: 'Кишинёв',
    playersToStart: 3,
    maxPlayers: 5,
    minAge: null,
    maxAge: null,
  };

  it('к формату игры вживую добавляется город', () => {
    expect(getGameFormatLabel({ ...game } as never)).toBe('Вживую, Кишинёв');
  });

  it('у онлайн-игры город не показывается', () => {
    expect(
      getGameFormatLabel({ ...game, type: 'ONLINE', city: null } as never),
    ).toBe('Онлайн');
  });

  it('количество игроков показывается диапазоном', () => {
    expect(getGamePlayersLabel({ ...game } as never)).toBe('3–5 игроков');
  });

  it('при совпадении границ показывается одно число', () => {
    expect(
      getGamePlayersLabel({
        ...game,
        playersToStart: 4,
        maxPlayers: 4,
      } as never),
    ).toBe('4 игрока');
  });

  it('возраст показывается по заданным границам', () => {
    expect(getGameAgeLabel({ ...game, minAge: 18, maxAge: 30 } as never)).toBe(
      '18–30 лет',
    );

    expect(
      getGameAgeLabel({ ...game, minAge: 18, maxAge: null } as never),
    ).toBe('18+');

    expect(
      getGameAgeLabel({ ...game, minAge: null, maxAge: 30 } as never),
    ).toBe('до 30 лет');

    expect(getGameAgeLabel({ ...game } as never)).toBeNull();
  });
});

describe('подписи сессии', () => {
  it('у платной сессии показывается сумма, валюта и условие оплаты', () => {
    const label = getSessionPriceLabel({
      priceAmount: 15,
      priceCurrency: 'EUR',
      paymentType: 'PREPAYMENT',
    } as never);

    expect(label).toBe('15 EUR с игрока · Предоплата');
  });

  it('у бесплатной сессии стоимости нет', () => {
    const label = getSessionPriceLabel({
      priceAmount: null,
      priceCurrency: null,
      paymentType: null,
    } as never);

    expect(label).toBeNull();
  });

  it('длительность показывается часами и минутами', () => {
    expect(getSessionDurationLabel(240)).toBe('4 часа');
    expect(getSessionDurationLabel(90)).toBe('1 час 30 мин');
    expect(getSessionDurationLabel(45)).toBe('45 мин');
    expect(getSessionDurationLabel(null)).toBeNull();
  });
});

describe('время начала сессии', () => {
  it('значение поля переводится в UTC и обратно без потерь', () => {
    const local = '2026-09-05T18:30';
    const iso = fromLocalDateTimeInput(local);

    expect(iso).not.toBeNull();
    expect(toLocalDateTimeInput(iso)).toBe(local);
  });

  it('пустое и битое значение не превращаются в дату', () => {
    expect(fromLocalDateTimeInput('')).toBeNull();
    expect(fromLocalDateTimeInput('не дата')).toBeNull();
    expect(toLocalDateTimeInput(null)).toBe('');
  });
});

describe('начало сессии по умолчанию', () => {
  it('это ближайший целый час', () => {
    // Не «сегодня»: в последний час суток ближайший целый час наступает уже
    // завтра, и проверка на сегодняшнюю дату разваливалась бы каждый вечер.
    const expected = new Date();

    expected.setMinutes(0, 0, 0);
    expected.setHours(expected.getHours() + 1);

    expect(getDefaultSessionStart()).toBe(
      toLocalDateTimeInput(expected.toISOString()),
    );
  });

  it('время в будущем и на целом часе', () => {
    // Сервис требует @FutureOrPresent: «сейчас» успело бы уйти в прошлое,
    // пока мастер заполняет форму.
    const value = getDefaultSessionStart();
    const parsed = fromLocalDateTimeInput(value);

    expect(parsed).not.toBeNull();
    expect(new Date(parsed as string).getTime()).toBeGreaterThan(Date.now());
    expect(value.endsWith(':00')).toBe(true);
  });
});

describe('ссылки на игру', () => {
  it('публичная игра открывается без параметров', () => {
    expect(getGameRoute('game-1')).toBe('/games/game-1');
  });

  it('к приватной игре добавляется код приглашения', () => {
    expect(getGameRoute('game-1', 'code-1')).toBe(
      '/games/game-1?inviteCode=code-1',
    );
  });

  it('ссылка-приглашение абсолютная', () => {
    expect(getGameInviteLink('game-1', 'code-1')).toBe(
      'https://ttg.club/games/game-1?inviteCode=code-1',
    );
  });

  it('ссылка быстрого входа публичной игры несёт только свой код', () => {
    expect(getGameJoinLink('game-1', 'join-1', null)).toBe(
      'https://ttg.club/games/game-1?join=join-1',
    );
  });

  it('ссылка быстрого входа приватной игры открывает и её страницу', () => {
    expect(getGameJoinLink('game-1', 'join-1', 'code-1')).toBe(
      'https://ttg.club/games/game-1?join=join-1&inviteCode=code-1',
    );
  });
});

describe('жанры игры', () => {
  it('повтор по регистру отбрасывается', () => {
    // Справочник сервиса считает «Хоррор» и «хоррор» одним жанром: вторая
    // отметка иначе молча пропала бы при сохранении.
    expect(normalizeGenres(['Хоррор', 'хоррор', 'Детектив'])).toEqual([
      'Хоррор',
      'Детектив',
    ]);
  });

  it('пустые и пробельные значения не попадают в набор', () => {
    expect(normalizeGenres(['  Детектив  ', '   ', ''])).toEqual(['Детектив']);
  });

  it('набор обрезается до предела игры', () => {
    const tooMany = Array.from({ length: 12 }, (_, index) => `Жанр ${index}`);

    expect(normalizeGenres(tooMany)).toHaveLength(10);
  });

  it('слишком длинный жанр укорачивается до предела сервиса', () => {
    expect(normalizeGenres(['а'.repeat(120)])).toEqual(['а'.repeat(100)]);
  });
});

describe('подпись жанров', () => {
  it('жанры перечисляются через запятую', () => {
    expect(
      getGenresLabel({ genres: ['Хоррор', 'Детектив'], customGenre: null }),
    ).toBe('Хоррор, Детектив');
  });

  it('свой жанр идёт после жанров из списка', () => {
    expect(
      getGenresLabel({ genres: ['Хоррор'], customGenre: 'Хоррор-комедия' }),
    ).toBe('Хоррор, Хоррор-комедия');
  });

  it('без жанров подпись пустая', () => {
    expect(getGenresLabel({ genres: [], customGenre: null })).toBe('');
  });
});
