import type {
  CreateGameRequest,
  FindGameUserProfile,
  Game,
  GameSchedule,
  GameScheduleRequest,
  GameSession,
  GameSessionPrice,
  GameStateBadge,
  NextGameSession,
  PendingReview,
  Reputation,
  SessionWeekday,
} from './types';

import { uniqBy } from 'es-toolkit';

import {
  GAME_COPY_TITLE_SUFFIX,
  GAME_COST_TYPE_LABELS,
  GAME_DURATION_TYPE_LABELS,
  GAME_GENRE_MAX_LENGTH,
  GAME_GENRES_MAX_COUNT,
  GAME_NEXT_SESSION_FALLBACK,
  GAME_NO_FREE_SEATS_LABEL,
  GAME_PRICE_PER_SESSION_LABEL,
  GAME_RECRUITMENT_CLOSED_BADGE,
  GAME_RECRUITMENT_CLOSED_ICON,
  GAME_RECRUITMENT_FULL_BADGE,
  GAME_SCHEDULE_DAYS_RANGE_MIN,
  GAME_SCHEDULE_FREQUENCY_LABELS,
  GAME_SCHEDULE_FREQUENCY_SHORT_LABELS,
  GAME_SCHEDULE_TIMEZONE_LABEL,
  GAME_STATUS_COLORS,
  GAME_STATUS_LABELS,
  GAME_TITLE_MAX_LENGTH,
  GAME_TYPE_LABELS,
  GENRES_SEPARATOR,
  INVITE_CODE_QUERY_KEY,
  JOIN_CODE_QUERY_KEY,
  MINUTES_IN_HOUR,
  MY_GAMES_ATTENTION_ACTION,
  MY_GAMES_ATTENTION_NO_DATE_LABEL,
  MY_GAMES_ATTENTION_NO_SESSION_LABEL,
  MY_GAMES_ATTENTION_REASON_SEPARATOR,
  PENDING_REVIEW_MASTER_CAPTION,
  PENDING_REVIEW_PLAYERS_CAPTION,
  REPUTATION_EMPTY_LABEL,
  REVIEW_OPEN_QUERY_KEY,
  REVIEW_OPEN_QUERY_VALUE,
  REVIEW_VERDICT_ICON,
  REVIEW_VERDICT_TEXT_CLASS,
  SESSION_PAYMENT_TYPE_LABELS,
  SESSION_PRICE_PER_PLAYER_LABEL,
  SESSION_WEEKDAY_LABELS,
  SESSION_WEEKDAY_RECURRING_LABELS,
  SESSION_WEEKDAYS,
  TABLETOP_EXPERIENCE_LABEL,
} from './constants';
import { GAMES_ROUTE } from './navigation';
import { findNearestMoment } from './timeline';

/** Часов в сутках — верхняя граница длительности встречи. */
const HOURS_IN_DAY = 24;
const MINUTES_IN_DAY = HOURS_IN_DAY * MINUTES_IN_HOUR;
const MILLIS_IN_MINUTE = 60_000;

/**
 * Проверяет общую часть и анкету игрока по тем же правилам, что сервис
 * применяет перед подачей заявки.
 * @param profile Игровой профиль текущего пользователя.
 */
export function hasCompletePlayerProfile(
  profile: FindGameUserProfile | null,
): boolean {
  if (!profile) {
    return false;
  }

  return (
    profile.birthYear !== null
    && profile.gender !== null
    && profile.tabletopExperienceYears !== null
    && !!profile.playerAbout.trim()
  );
}

/**
 * Готовит расписание к отправке сервису.
 * @param schedule Расписание; `null` — не указано, тогда запрос его снимает.
 */
export function toGameScheduleRequest(
  schedule: GameSchedule | null,
): GameScheduleRequest {
  if (!schedule) {
    return {};
  }

  return {
    frequency: schedule.frequency,
    daysOfWeek: [...schedule.daysOfWeek],
    ...(schedule.timeOfDay ? { timeOfDay: schedule.timeOfDay } : {}),
  };
}

const scheduleDaysFormatter = new Intl.ListFormat('ru-RU', {
  type: 'conjunction',
});

/**
 * Ритм игры без времени: «По субботам», «Раз в две недели по средам».
 * @param schedule Расписание игры.
 */
function getScheduleRhythmLabel(schedule: GameSchedule): string {
  const frequency = GAME_SCHEDULE_FREQUENCY_LABELS[schedule.frequency];

  const weekdays = SESSION_WEEKDAYS.filter((weekday) =>
    schedule.daysOfWeek.includes(weekday),
  ).map((weekday) => SESSION_WEEKDAY_RECURRING_LABELS[weekday]);

  if (!weekdays.length) {
    return frequency;
  }

  const days = scheduleDaysFormatter.format(weekdays);

  // «По субботам» уже означает каждую неделю.
  return schedule.frequency === 'WEEKLY'
    ? `По ${days}`
    : `${frequency} по ${days}`;
}

/**
 * Расписание одной строкой: «По субботам, 19:00 МСК», «Раз в месяц»,
 * «Каждый день в 22:00 МСК».
 * @param schedule Расписание игры.
 */
export function getGameScheduleLabel(schedule: GameSchedule): string {
  const rhythm = getScheduleRhythmLabel(schedule);

  if (!schedule.timeOfDay) {
    return rhythm;
  }

  const separator = schedule.frequency === 'DAILY' ? ' в ' : ', ';

  return `${rhythm}${separator}${schedule.timeOfDay} ${GAME_SCHEDULE_TIMEZONE_LABEL}`;
}

/**
 * Дни недели коротко: «Сб», «Вт, Чт», а несколько дней подряд — «Пн–Пт».
 * @param daysOfWeek Дни расписания в любом порядке.
 */
function getShortWeekdaysLabel(
  daysOfWeek: ReadonlyArray<SessionWeekday>,
): string {
  const runs: Array<Array<string>> = [[]];

  for (const weekday of SESSION_WEEKDAYS) {
    if (daysOfWeek.includes(weekday)) {
      runs.at(-1)?.push(SESSION_WEEKDAY_LABELS[weekday]);
    } else {
      runs.push([]);
    }
  }

  return runs
    .flatMap((run) =>
      run.length >= GAME_SCHEDULE_DAYS_RANGE_MIN
        ? [`${run.at(0)}–${run.at(-1)}`]
        : run,
    )
    .join(', ');
}

/**
 * Короткое расписание для карточки каталога: «Сб, 19:00 МСК»,
 * «Пн–Пт, 20:00 МСК», «Раз в 2 нед., Сб, 19:00 МСК».
 * @param schedule Расписание игры.
 */
export function getGameScheduleShortLabel(schedule: GameSchedule): string {
  const days = getShortWeekdaysLabel(schedule.daysOfWeek);

  // Дни недели без частоты уже означают каждую неделю.
  const frequency =
    schedule.frequency === 'WEEKLY' && days
      ? ''
      : GAME_SCHEDULE_FREQUENCY_SHORT_LABELS[schedule.frequency];

  const time = schedule.timeOfDay
    ? `${schedule.timeOfDay} ${GAME_SCHEDULE_TIMEZONE_LABEL}`
    : '';

  return [frequency, days, time].filter(Boolean).join(', ');
}

/**
 * Собирает обычный запрос создания из выбранной игры. Заявки, участники,
 * встречи и служебное состояние в контракт создания не входят, поэтому
 * копия всегда начинает новый набор с пустым составом.
 * @param game Игра, на основе которой создаётся новая.
 */
export function toGameCopyRequest(game: Game): CreateGameRequest {
  const titleBaseLength = GAME_TITLE_MAX_LENGTH - GAME_COPY_TITLE_SUFFIX.length;
  const title = `${game.title.slice(0, titleBaseLength).trimEnd()}${GAME_COPY_TITLE_SUFFIX}`;

  return {
    title,
    system: game.system,
    description: game.description,
    requirements: game.requirements,
    type: game.type,
    playersToStart: game.playersToStart,
    maxPlayers: game.maxPlayers,
    startingLevel: game.startingLevel,
    crossplayAllowed: game.crossplayAllowed,
    requiresCompletePlayerProfile: game.requiresCompletePlayerProfile,
    // У старых игр контакта может не быть: такую копию схема не пропустит.
    masterChatUrl: game.masterChatUrl ?? '',
    contactMessengers: [...game.contactMessengers],
    durationType: game.durationType,
    ...(game.schedule
      ? { schedule: toGameScheduleRequest(game.schedule) }
      : {}),
    costType: game.costType,
    visibility: game.visibility,
    ...(game.imageUrl ? { imageUrl: game.imageUrl } : {}),
    ...(game.virtualTableUrl ? { virtualTableUrl: game.virtualTableUrl } : {}),
    ...(game.onlinePlatform ? { onlinePlatform: game.onlinePlatform } : {}),
    ...(game.gameChatUrl ? { gameChatUrl: game.gameChatUrl } : {}),
    ...(game.customSystem ? { customSystem: game.customSystem } : {}),
    ...(game.genres.length ? { genres: [...game.genres] } : {}),
    ...(game.customGenre ? { customGenre: game.customGenre } : {}),
    ...(game.allowedSources.length
      ? { allowedSources: [...game.allowedSources] }
      : {}),
    ...(game.city ? { city: game.city } : {}),
    ...(game.venue ? { venue: game.venue } : {}),
    ...(game.minAge !== null ? { minAge: game.minAge } : {}),
    ...(game.maxAge !== null ? { maxAge: game.maxAge } : {}),
    // Цена игры переходит в копию целиком; у старой платной игры её нет, и
    // копию мастер дозаполнит в форме.
    ...(game.costType === 'PAID'
    && game.priceAmount !== null
    && game.priceCurrency
    && game.paymentType
      ? {
          priceAmount: game.priceAmount,
          priceCurrency: game.priceCurrency,
          paymentType: game.paymentType,
        }
      : {}),
  };
}

/** Показывает начало и ожидаемое окончание в часовом поясе читателя. */
export function getNextSessionLabel(
  session: Pick<
    NextGameSession,
    'startsAt' | 'estimatedDurationMinutes'
  > | null,
  timeZone?: string,
): string {
  if (!session?.startsAt) {
    return GAME_NEXT_SESSION_FALLBACK;
  }

  const start = new Date(session.startsAt);

  const formatter = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
    timeZone,
  });

  if (!session.estimatedDurationMinutes) {
    return formatter.format(start);
  }

  const end = new Date(
    start.getTime() + session.estimatedDurationMinutes * MILLIS_IN_MINUTE,
  );

  return formatter.formatRange(start, end);
}

/**
 * Сумма цены в русской записи: с разрядами и без лишних нулей после запятой,
 * чтобы карточка и страница игры показывали её одинаково.
 * @param amount Сумма цены.
 */
function formatPriceAmount(amount: number): string {
  return amount.toLocaleString('ru-RU');
}

/**
 * Цена встречи для карточки: сначала ближайшей, затем игры по умолчанию.
 * Отсутствие цены не означает бесплатную игру — у старой платной игры её
 * просто не указали, и карточка называет её просто платной.
 * @param game Игра.
 */
export function getGameCardPriceLabel(game: Game): string {
  if (game.costType === 'FREE') {
    return GAME_COST_TYPE_LABELS.FREE;
  }

  const session = game.nextSession;

  const price =
    session?.priceAmount != null && session.priceCurrency ? session : game;

  if (price.priceAmount === null || !price.priceCurrency) {
    return GAME_COST_TYPE_LABELS.PAID;
  }

  return `${formatPriceAmount(price.priceAmount)} ${price.priceCurrency} ${GAME_PRICE_PER_SESSION_LABEL}`;
}

/**
 * Описание игры для метаданных страницы. У платной игры впереди стоит цена
 * за сессию: превью ссылки в мессенджерах обрезает текст, и цена должна
 * попасть в видимую часть.
 * @param game Игра.
 * @param descriptionText Описание игры простым текстом.
 */
export function getGameSeoDescription(
  game: Game,
  descriptionText: string,
): string {
  if (game.costType === 'FREE') {
    return descriptionText;
  }

  const priceLabel = getGameCardPriceLabel(game);

  return descriptionText ? `${priceLabel} · ${descriptionText}` : priceLabel;
}

/**
 * Подпись формата игры. У офлайн-игры к формату добавляется город: без него
 * «Вживую» ничего не говорит о том, доедет ли игрок.
 * @param game Игра.
 */
export function getGameFormatLabel(game: Game): string {
  const format = GAME_TYPE_LABELS[game.type];

  if (game.type === 'OFFLINE' && game.city) {
    return `${format}, ${game.city}`;
  }

  return format;
}

/**
 * Ключ сравнения жанров. Справочник сервиса не различает регистр: «Хоррор» и
 * «хоррор» для него один жанр, и здесь сравнение должно совпадать с тем.
 * @param genre Название жанра.
 */
export function getGenreKey(genre: string): string {
  return genre.toLocaleLowerCase('ru');
}

/**
 * Приводит отмеченные жанры к тому, что примет сервис: без пустых, без
 * повторов по регистру и не длиннее предела игры.
 *
 * Повторы отсекаются здесь, а не только на сервисе: вторая отметка того же
 * жанра иначе молча пропала бы при сохранении.
 *
 * @param genres Жанры в порядке, в котором их отметили.
 */
export function normalizeGenres(genres: Array<string>): Array<string> {
  const trimmed = genres
    .map((genre) => genre.trim().slice(0, GAME_GENRE_MAX_LENGTH))
    .filter((genre) => genre);

  return uniqBy(trimmed, getGenreKey).slice(0, GAME_GENRES_MAX_COUNT);
}

/**
 * Жанры одной строкой для карточек и сводки: жанры из списка, следом свой.
 * Пусто — мастер жанров не указал, и строку показывать нечем.
 * @param game Игра с жанрами.
 */
export function getGenresLabel(
  game: Pick<Game, 'genres' | 'customGenre'>,
): string {
  const genres = game.customGenre
    ? [...game.genres, game.customGenre]
    : game.genres;

  return genres.join(GENRES_SEPARATOR);
}

/**
 * Условия игры одной строкой: формат (с городом у офлайна) и длительность.
 * Строка идёт поверх обложки карточки, где на два значка нет места, а знать
 * оба условия нужно до открытия объявления.
 * @param game Игра.
 */
export function getGameFormatSummary(game: Game): string {
  const duration = GAME_DURATION_TYPE_LABELS[game.durationType];

  return `${getGameFormatLabel(game)} · ${duration}`;
}

/**
 * Счётчик найденных игр над выдачей каталога: он же показывает, что отбор
 * вообще сработал.
 * @param total Сколько игр нашлось.
 */
export function getGamesFoundLabel(total: number): string {
  return `Найдено ${total} ${getPlural(total, ['игра', 'игры', 'игр'])}`;
}

/**
 * Стаж за игровым столом в профиле мастера или игрока.
 * @param years Стаж, лет; `null` — владелец профиля его не указал.
 * @returns Подпись стажа или пустая строка, когда показывать нечего.
 */
export function getTabletopExperienceLabel(years: number | null): string {
  if (years === null) {
    return '';
  }

  return `${TABLETOP_EXPERIENCE_LABEL} ${years} ${getPlural(years, ['год', 'года', 'лет'])}`;
}

/**
 * Почему игра попала в «Требуют внимания» — по данным самой игры, без
 * отдельного запроса.
 *
 * Сервис кладёт туда игры с неразобранными заявками и встречами без даты.
 * Заявки называются только мастеру: игроку чужие заявки разбирать не нужно.
 * Если ни одна причина по карточке не видна (заявка ждёт в другой встрече, а
 * не в ближайшей), остаётся общая подсказка — выдумывать причину нельзя.
 *
 * @param game Игра из выдачи «Требуют внимания».
 * @param userId Идентификатор текущего пользователя.
 */
export function getAttentionReason(game: Game, userId: string | null): string {
  const reasons: Array<string> = [];
  const pendingCount = game.takenSeats - game.approvedSeats;

  if (game.masterId === userId && pendingCount > 0) {
    const applications = getPlural(pendingCount, [
      'заявка ждёт',
      'заявки ждут',
      'заявок ждут',
    ]);

    reasons.push(`${pendingCount} ${applications} решения`);
  }

  if (!game.nextSession) {
    reasons.push(MY_GAMES_ATTENTION_NO_SESSION_LABEL);
  } else if (!game.nextSession.startsAt) {
    reasons.push(MY_GAMES_ATTENTION_NO_DATE_LABEL);
  }

  return reasons.length
    ? reasons.join(MY_GAMES_ATTENTION_REASON_SEPARATOR)
    : MY_GAMES_ATTENTION_ACTION;
}

/**
 * Ближайшая предстоящая запланированная встреча среди загруженных, прошедшая
 * дополнительный отбор.
 *
 * @param sessions Сессии игры.
 * @param from Момент отсчёта в миллисекундах.
 * @param isSuitable Дополнительное условие отбора встречи.
 */
function findNearestScheduledSession(
  sessions: ReadonlyArray<GameSession>,
  from: number,
  isSuitable: (session: GameSession) => boolean = () => true,
): GameSession | null {
  // Время встречи считается сразу и дальше идёт рядом с сессией: проверка
  // `startsAt` в отдельном `filter` не сужает тип на следующем шаге цепочки.
  const upcoming = sessions
    .filter((session) => session.status === 'SCHEDULED' && isSuitable(session))
    .map((session) => ({
      session,
      at: session.startsAt ? new Date(session.startsAt).getTime() : Number.NaN,
    }))
    .filter((entry) => Number.isFinite(entry.at) && entry.at >= from);

  const nearest = findNearestMoment(
    upcoming.map((entry) => entry.at),
    from,
  );

  return upcoming.find((entry) => entry.at === nearest)?.session ?? null;
}

/**
 * Начало ближайшей предстоящей встречи среди загруженных. Нужна там, где
 * расписание уже на руках: сервис считает ближайшую встречу только для выдачи
 * каталога, а в ответе по одной игре поле приходит пустым.
 *
 * @param sessions Сессии игры.
 * @param from Момент отсчёта в миллисекундах.
 */
export function getNearestSessionStart(
  sessions: ReadonlyArray<GameSession>,
  from: number,
): string | null {
  return findNearestScheduledSession(sessions, from)?.startsAt ?? null;
}

/**
 * Ближайшая предстоящая сессия с указанной стоимостью. Пробная бесплатная
 * встреча не скрывает цену следующей платной встречи в сводке игры.
 *
 * @param sessions Сессии игры.
 * @param from Момент отсчёта в миллисекундах.
 */
export function getNearestPaidSession(
  sessions: ReadonlyArray<GameSession>,
  from: number,
): GameSession | null {
  return findNearestScheduledSession(
    sessions,
    from,
    (session) => session.priceAmount !== null && session.priceCurrency !== null,
  );
}

/**
 * Сколько мест в игре свободно. Место занимает и неразобранная заявка.
 * @param game Игра.
 */
function getFreeSeats(game: Game): number {
  return Math.max(game.maxPlayers - game.takenSeats, 0);
}

/**
 * Расшифровка занятости мест. Значки игроков вслух сами по себе ничего не
 * значат, а счётчик рядом с ними молчит о пороге старта, поэтому подпись
 * несёт и занятость, и порог. Она же показывается по наведению.
 * @param game Игра.
 */
export function getGameSeatsHint(game: Game): string {
  const seats = getPlural(game.maxPlayers, ['места', 'мест', 'мест']);

  const parts = [
    `Свободно ${getFreeSeats(game)} из ${game.maxPlayers} ${seats}`,
  ];

  const pending = game.takenSeats - game.approvedSeats;

  if (pending > 0) {
    parts.push(`${pending} ждёт подтверждения`);
  }

  if (game.playersToStart < game.maxPlayers) {
    parts.push(`для старта нужно ${game.playersToStart}`);
  }

  return parts.join(', ');
}

/**
 * Свободные места словами: «Свободно 5 мест». Счётчик занятых у новой игры
 * начинался бы с нуля и отпугивал игроков. У большого состава, где значки игроков уже не читаются и
 * не рисуются, счётчик остаётся единственным: ряд мест не должен оставаться
 * пустым, иначе непонятно, набрана группа или нет.
 *
 * @param game Игра.
 */
export function getGameFreeSeatsLabel(game: Game): string {
  const freeSeats = getFreeSeats(game);

  return freeSeats
    ? `Свободно ${freeSeats} ${getPlural(freeSeats, ['место', 'места', 'мест'])}`
    : GAME_NO_FREE_SEATS_LABEL;
}

/**
 * Закрыт ли набор в игру. Полный стол закрыт и без отметки мастера: свободного
 * места в нём нет, и заявку туда всё равно не примут.
 *
 * @param game Игра.
 */
export function isGameRecruitmentClosed(game: Game): boolean {
  return game.recruitmentClosed || game.takenSeats >= game.maxPlayers;
}

/**
 * Значок состояния игры. У сыгранной и отменённой игры он называет исход. У
 * открытой — состояние набора: «Набор открыт» ставится, только пока в игру
 * можно подать заявку, а полный стол и закрытый мастером набор подписаны
 * по-своему.
 *
 * @param game Игра.
 */
export function getGameStateBadge(game: Game): GameStateBadge {
  if (game.status !== 'OPEN') {
    return {
      label: GAME_STATUS_LABELS[game.status],
      color: GAME_STATUS_COLORS[game.status],
    };
  }

  if (!isGameRecruitmentClosed(game)) {
    return {
      label: GAME_STATUS_LABELS.OPEN,
      color: GAME_STATUS_COLORS.OPEN,
    };
  }

  return {
    label:
      game.takenSeats >= game.maxPlayers
        ? GAME_RECRUITMENT_FULL_BADGE
        : GAME_RECRUITMENT_CLOSED_BADGE,
    color: 'warning',
    icon: GAME_RECRUITMENT_CLOSED_ICON,
  };
}

/**
 * Подпись количества игроков: сколько нужно для старта и сколько максимум.
 * @param game Игра.
 */
export function getGamePlayersLabel(game: Game): string {
  const players = getPlural(game.maxPlayers, ['игрок', 'игрока', 'игроков']);

  if (game.playersToStart === game.maxPlayers) {
    return `${game.maxPlayers} ${players}`;
  }

  return `${game.playersToStart}–${game.maxPlayers} ${players}`;
}

/**
 * Подпись возрастных ограничений. Границы независимы: может быть задана
 * только нижняя, только верхняя, обе или ни одной.
 * @param game Игра.
 */
export function getGameAgeLabel(game: Game): string | null {
  if (game.minAge !== null && game.maxAge !== null) {
    return `${game.minAge}–${game.maxAge} лет`;
  }

  if (game.minAge !== null) {
    return `${game.minAge}+`;
  }

  if (game.maxAge !== null) {
    return `до ${game.maxAge} лет`;
  }

  return null;
}

/**
 * Подпись стартового уровня персонажей.
 * @param game Игра.
 */
export function getGameStartingLevelLabel(game: Game): string {
  return `${game.startingLevel} уровень`;
}

/**
 * Подпись стоимости сессии вместе с условиями оплаты. Подходит и для цены
 * игры по умолчанию: поля у неё те же.
 * У бесплатной игры платёжных полей нет вовсе.
 * @param sessionPrice Цена сессии игры или цена игры по умолчанию.
 */
export function getSessionPriceLabel(
  sessionPrice: GameSessionPrice,
): string | null {
  if (sessionPrice.priceAmount === null || !sessionPrice.priceCurrency) {
    return null;
  }

  const price = `${formatPriceAmount(sessionPrice.priceAmount)} ${sessionPrice.priceCurrency} ${SESSION_PRICE_PER_PLAYER_LABEL}`;

  if (!sessionPrice.paymentType) {
    return price;
  }

  return `${price} · ${SESSION_PAYMENT_TYPE_LABELS[sessionPrice.paymentType]}`;
}

/**
 * Подпись предполагаемой длительности сессии.
 * @param minutes Длительность в минутах.
 */
export function getSessionDurationLabel(minutes: number | null): string | null {
  if (minutes === null || minutes <= 0) {
    return null;
  }

  const hours = Math.floor(minutes / MINUTES_IN_HOUR);
  const rest = minutes % MINUTES_IN_HOUR;

  if (!hours) {
    return `${rest} мин`;
  }

  const hoursLabel = `${hours} ${getPlural(hours, ['час', 'часа', 'часов'])}`;

  return rest ? `${hoursLabel} ${rest} мин` : hoursLabel;
}

/**
 * Сколько ждать до следующей попытки: «через 5 часов», «через 12 минут».
 *
 * Сервис отвечает моментом, с которого попытка снова разрешена, но человеку
 * нужен не момент, а срок: дату из отказа читать неудобно, тем более в UTC.
 *
 * @param availableAt Момент, с которого попытка снова разрешена.
 * @returns Подпись срока; `null` — ждать уже нечего.
 */
export function getWaitLabel(availableAt: string): string | null {
  const millis = new Date(availableAt).getTime() - Date.now();

  if (!Number.isFinite(millis) || millis <= 0) {
    return null;
  }

  // Округляем вверх: «через 0 минут» на живой паузе выглядит обманом.
  const minutes = Math.ceil(millis / MILLIS_IN_MINUTE);

  if (minutes < MINUTES_IN_HOUR) {
    return `${minutes} ${getPlural(minutes, ['минуту', 'минуты', 'минут'])}`;
  }

  const hours = Math.ceil(minutes / MINUTES_IN_HOUR);

  return `${hours} ${getPlural(hours, ['час', 'часа', 'часов'])}`;
}

/**
 * Подпись репутации: «11 из 12 сыграли бы снова».
 *
 * Доля, а не средний балл: оценка бинарная, и доля читается точнее любого
 * числа с запятой.
 *
 * @param reputation Репутация участника; `null` — ещё не загружена.
 */
export function getReputationLabel(reputation: Reputation | null): string {
  if (!reputation || reputation.total <= 0) {
    return REPUTATION_EMPTY_LABEL;
  }

  return `${reputation.recommended} из ${reputation.total} сыграли бы снова`;
}

/**
 * Подпись игры в списке ждущих оценки: кого осталось оценить.
 *
 * @param pending Игра, где пользователь ещё не оценил тех, с кем играл.
 */
export function getPendingReviewCaption(pending: PendingReview): string {
  if (pending.kind === 'MASTER_REVIEW') {
    return PENDING_REVIEW_MASTER_CAPTION;
  }

  return `${PENDING_REVIEW_PLAYERS_CAPTION}: ${pending.targetIds.length}`;
}

/**
 * Ссылка на страницу игры. Код приглашения нужен только приватной игре и
 * никогда не сохраняется — он живёт ровно в адресе страницы.
 * @param gameId Идентификатор игры.
 * @param inviteCode Код приглашения.
 */
export function getGameRoute(
  gameId: string,
  inviteCode: string | null = null,
): string {
  const path = `${GAMES_ROUTE}/${gameId}`;

  if (!inviteCode) {
    return path;
  }

  return `${path}?${INVITE_CODE_QUERY_KEY}=${encodeURIComponent(inviteCode)}`;
}

/**
 * Ссылка на страницу игры, которая сразу открывает окно оценки. По ней ведут
 * напоминание об оценке и сводка «Моих игр».
 * @param gameId Идентификатор игры.
 */
export function getGameReviewRoute(gameId: string): string {
  return `${GAMES_ROUTE}/${gameId}?${REVIEW_OPEN_QUERY_KEY}=${REVIEW_OPEN_QUERY_VALUE}`;
}

/**
 * Полная ссылка-приглашение в приватную игру — то, что мастер отправляет
 * игрокам.
 * @param gameId Идентификатор игры.
 * @param inviteCode Код приглашения.
 */
export function getGameInviteLink(gameId: string, inviteCode: string): string {
  return `${getOrigin()}${getGameRoute(gameId, inviteCode)}`;
}

/**
 * Полная ссылка быстрого входа в игру. У приватной игры в ней есть и код
 * приглашения: без него страница игры перешедшему не откроется.
 *
 * @param gameId Игра.
 * @param joinCode Код ссылки быстрого входа.
 * @param inviteCode Код приватной игры; у публичной — `null`.
 */
export function getGameJoinLink(
  gameId: string,
  joinCode: string,
  inviteCode: string | null,
): string {
  const query = new URLSearchParams({ [JOIN_CODE_QUERY_KEY]: joinCode });

  if (inviteCode) {
    query.set(INVITE_CODE_QUERY_KEY, inviteCode);
  }

  return `${getOrigin()}${GAMES_ROUTE}/${gameId}?${query.toString()}`;
}

/**
 * Двузначная часть даты или времени для полей ввода.
 * @param value Месяц, день, часы или минуты.
 */
function padDatePart(value: number): string {
  return `${value}`.padStart(2, '0');
}

/**
 * Разбирает момент времени; пустой или нечитаемый даёт `null`.
 * @param isoDate Момент времени в ISO-формате.
 */
function parseMoment(isoDate: string | null): Date | null {
  if (!isoDate) {
    return null;
  }

  const date = new Date(isoDate);

  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Приводит момент времени к значению поля `date` — дате по местным часам.
 * @param isoDate Момент времени в ISO-формате.
 */
export function toLocalDateInput(isoDate: string | null): string {
  const date = parseMoment(isoDate);

  if (!date) {
    return '';
  }

  return `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`;
}

/**
 * Приводит момент времени к значению поля `datetime-local`.
 *
 * Поле работает в местном времени браузера без указания зоны — ровно то, что
 * нужно мастеру: он назначает сессию по своим часам, а на сервер уходит UTC.
 *
 * @param isoDate Момент времени в ISO-формате.
 */
export function toLocalDateTimeInput(isoDate: string | null): string {
  const date = parseMoment(isoDate);

  if (!date) {
    return '';
  }

  return [
    toLocalDateInput(isoDate),
    `${padDatePart(date.getHours())}:${padDatePart(date.getMinutes())}`,
  ].join('T');
}

/**
 * Значение по умолчанию для поля начала сессии: ближайший целый час.
 *
 * Не «сейчас»: сервис требует `@FutureOrPresent`, и пока мастер заполняет
 * форму, текущий момент успел бы уйти в прошлое, а запрос — получить 400.
 */
export function getDefaultSessionStart(): string {
  const start = new Date();

  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);

  return toLocalDateTimeInput(start.toISOString());
}

/**
 * Сегодняшняя дата для поля `date`. Время у сессии задаётся отдельно
 * границами встречи, поэтому в дате его нет.
 */
export function getDefaultSessionDate(): string {
  return toLocalDateInput(new Date().toISOString());
}

/**
 * Длительность встречи по её началу и концу.
 *
 * Мастер думает не длительностью, а временем: «с семи до одиннадцати». Конец
 * раньше начала означает переход через полночь — вечерние игры заканчиваются
 * за полночь чаще, чем длятся отрицательное время.
 *
 * @param startMinutes Минуты от полуночи до начала.
 * @param endMinutes Минуты от полуночи до конца.
 * @returns Длительность в минутах; `null`, если границы совпали.
 */
export function durationBetween(
  startMinutes: number,
  endMinutes: number,
): number | null {
  const raw = endMinutes - startMinutes;
  const total = raw > 0 ? raw : raw + MINUTES_IN_DAY;

  return total > 0 && total < MINUTES_IN_DAY ? total : null;
}

/**
 * Приводит значение поля `datetime-local` к ISO-строке в UTC.
 * @param value Значение поля в местном времени.
 */
export function fromLocalDateTimeInput(value: string): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Значок вердикта отзыва.
 * @param recommended Сыграл бы автор с этим человеком снова.
 */
export function getReviewVerdictIcon(recommended: boolean): string {
  return recommended
    ? REVIEW_VERDICT_ICON.positive
    : REVIEW_VERDICT_ICON.negative;
}

/**
 * Цвет вердикта отзыва.
 * @param recommended Сыграл бы автор с этим человеком снова.
 */
export function getReviewVerdictTextClass(recommended: boolean): string {
  return recommended
    ? REVIEW_VERDICT_TEXT_CLASS.positive
    : REVIEW_VERDICT_TEXT_CLASS.negative;
}

/**
 * Проверяет, что начало сессии строго позже текущего момента.
 * @param startsAt Начало встречи в ISO.
 * @param currentTime Текущий момент в миллисекундах.
 */
export function isFutureSessionStart(
  startsAt: string | null,
  currentTime: number,
): boolean {
  return !!startsAt && Date.parse(startsAt) > currentTime;
}
