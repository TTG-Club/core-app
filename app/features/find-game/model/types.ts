import type {
  APPLY_SOURCES,
  CONTACT_MESSENGERS,
  GAME_COST_TYPES,
  GAME_COVER_STATUS_DOT_CLASSES,
  GAME_DURATION_TYPES,
  GAME_INVITATION_STATUSES,
  GAME_ONLINE_PLATFORMS,
  GAME_REPORT_REASONS,
  GAME_SCHEDULE_FREQUENCIES,
  GAME_SESSION_STATUSES,
  GAME_STATUSES,
  GAME_TYPES,
  GAME_VISIBILITIES,
  NOTIFICATION_TYPES,
  PROFILE_GENDERS,
  REGISTRATION_DECISIONS,
  REGISTRATION_FILTERS,
  REVIEW_KINDS,
  SESSION_ATTENDANCE_STATUSES,
  SESSION_PAYMENT_TYPES,
  SESSION_REGISTRATION_STATUSES,
  SESSION_TIMELINE_SCALES,
  SESSION_WEEKDAYS,
} from './constants';

export type GameSystem = string;
export type GameType = (typeof GAME_TYPES)[number];
export type GameOnlinePlatform = (typeof GAME_ONLINE_PLATFORMS)[number];
export type GameDurationType = (typeof GAME_DURATION_TYPES)[number];
export type GameCostType = (typeof GAME_COST_TYPES)[number];
export type GameReportReason = (typeof GAME_REPORT_REASONS)[number];
export type GameVisibility = (typeof GAME_VISIBILITIES)[number];
export type ContactMessenger = (typeof CONTACT_MESSENGERS)[number];

/** Контакты игрока по мессенджерам: ник или ссылка. */
export type ContactMessengerMap = Partial<Record<ContactMessenger, string>>;
export type GameStatus = (typeof GAME_STATUSES)[number];

/** Значок состояния игры: подпись, цвет и, для закрытого набора, иконка. */
export interface GameStateBadge {
  label: string;
  color: keyof typeof GAME_COVER_STATUS_DOT_CLASSES;
  icon?: string;
}
export type GamePersonalRole =
  | 'ALL'
  | 'PLAYER'
  | 'MASTER'
  | 'APPLICATIONS'
  | 'UPCOMING'
  | 'ATTENTION'
  | 'FAVORITE';

/**
 * Общедоступные сведения о ближайшей предстоящей встрече игры. Сервис отдаёт
 * их вместе с самой игрой, поэтому дату видно и в каталоге, и в объявлении —
 * без запроса расписания, которое гостю вообще не отдаётся.
 */
export interface NextGameSession {
  id: string;

  /** Начало встречи; `null` — набор с открытой датой. */
  startsAt: string | null;
  estimatedDurationMinutes: number | null;
  priceAmount: number | null;
  priceCurrency: string | null;
}
export type GameSessionStatus = (typeof GAME_SESSION_STATUSES)[number];
export type SessionPaymentType = (typeof SESSION_PAYMENT_TYPES)[number];
export type ProfileGender = (typeof PROFILE_GENDERS)[number];
export type RegistrationDecision = (typeof REGISTRATION_DECISIONS)[number];
export type SessionTimelineScale = (typeof SESSION_TIMELINE_SCALES)[number];
export type SessionWeekday = (typeof SESSION_WEEKDAYS)[number];
export type GameScheduleFrequency = (typeof GAME_SCHEDULE_FREQUENCIES)[number];

/** Обычное расписание игры из объявления; даты встреч живут отдельно. */
export interface GameSchedule {
  frequency: GameScheduleFrequency;

  /** Дни недели; бывают только у игры раз в неделю или раз в две недели. */
  daysOfWeek: Array<SessionWeekday>;

  /** Время начала по Москве, `HH:mm`; `null` — не указано. */
  timeOfDay: string | null;
}

/** Расписание в запросе. Объект без периодичности снимает расписание. */
export interface GameScheduleRequest {
  frequency?: GameScheduleFrequency;
  daysOfWeek?: Array<SessionWeekday>;
  timeOfDay?: string;
}

export type SessionRegistrationStatus =
  (typeof SESSION_REGISTRATION_STATUSES)[number];

/** Отбор заявок на вкладке «Участники». */
export type RegistrationFilter = (typeof REGISTRATION_FILTERS)[number];

export type SessionAttendanceStatus =
  (typeof SESSION_ATTENDANCE_STATUSES)[number];

/** Город из справочника сервиса. */
export interface CityOption {
  name: string;
  /** Область или штат; `null` — город известен без уточнения. */
  region: string | null;
  country: string;
}

/** Игровая система из справочника сервиса. */
export interface GameSystemOption {
  code: GameSystem;
  name: string;
}

/**
 * Мастер глазами того, кто выбирает игру: что он о себе написал и что у него
 * было раньше.
 */
export interface MasterPublicProfile {
  userId: string;

  /** Рассказ о себе; `null` — мастер его не писал. */
  about: string | null;

  /** Стаж за столом, лет; `null` — не указан. */
  tabletopExperienceYears: number | null;
  recruitingGames: number;
  closedGames: number;
  cancelledGames: number;
  completedSessions: number;

  /** Сколько игроков сыграли бы с ним снова. */
  recommended: number;

  /** Сколько всего раскрытых оценок. */
  reviews: number;
}

/**
 * Игрок глазами тех, с кем он сидит за одним столом.
 *
 * Оценок здесь нет намеренно: отзывы об игроках — разговор мастеров между
 * собой, и мастер читает их через заявку в свою игру.
 */
export interface PlayerPublicProfile {
  userId: string;

  /** Рассказ о себе; `null` — игрок его не писал. */
  about: string | null;

  /** Стаж за столом, лет; `null` — не указан. */
  tabletopExperienceYears: number | null;

  /** На скольких состоявшихся встречах он был в составе. */
  playedSessions: number;
}

/** Кто кого оценил: игрок мастера или мастер игрока. */
export type ReviewKind = (typeof REVIEW_KINDS)[number];

/**
 * Вердикт одного участника игры о другом.
 *
 * Оценка бинарная — «сыграл бы снова» или нет: на малых числах это честнее
 * пятизвёздочной шкалы, которая быстро схлопывается в сплошные пятёрки.
 * Ставится одна на пару в игре, а не на каждую встречу.
 */
export interface GameReview {
  id: string;
  gameId: string;
  authorId: string;
  targetId: string;
  kind: ReviewKind;
  recommended: boolean;

  /** Текст отзыва; `null` — оценку поставили молча. */
  comment: string | null;
  createdAt: string;
}

/** Кого пользователь вправе оценить в игре. */
export interface ReviewTarget {
  targetId: string;
  kind: ReviewKind;

  /** Своя оценка; `null` — ещё не оценивал. */
  review: GameReview | null;

  /** Можно ли поставить или поправить: раскрытую оценку не меняют. */
  editable: boolean;
}

/** Игра, где пользователь ещё не оценил тех, с кем играл. */
export interface PendingReview {
  gameId: string;
  gameTitle: string;
  kind: ReviewKind;
  targetIds: Array<string>;
}

/**
 * Отметка в своём списке: отмеченный мастер или отмеченный игрок.
 *
 * Имени здесь нет — сервис поиска игр знает только идентификатор, а имена
 * принадлежат core-api.
 */
export interface Follow {
  userId: string;
  createdAt: string;
}

/**
 * Отметка игры в избранном: что отмечено и когда.
 *
 * Самой игры здесь нет — сервис отдаёт только идентификаторы. Карточки
 * избранного приходят обычной постраничной выдачей своих игр, а этот список
 * нужен звёздочкам на уже загруженных карточках.
 */
export interface FavoriteGame {
  gameId: string;
  createdAt: string;
}

/** Репутация участника: сколько людей сыграли бы с ним снова. */
export interface Reputation {
  userId: string;
  recommended: number;
  total: number;
}

/** Тело оценки участника игры. */
export interface CreateGameReviewRequest {
  targetId: string;
  recommended: boolean;
  comment?: string;
}

export interface GameFinanceEntry {
  id: string;
  sessionId: string | null;
  amount: number;
  currency: string;
  kind: string;
  comment: string | null;
  createdAt: string;
}

export interface GameFinanceBill {
  sessionId: string;
  title: string;
  startsAt: string | null;
  currency: string;
  amount: number;
  remaining: number;
  claimed: number;
  finalized: boolean;
  exempt: boolean;
}

export interface GameFinanceAccount {
  playerId: string;
  balances: Record<string, number>;
  entries: Array<GameFinanceEntry>;
  bills: Array<GameFinanceBill>;
}

export interface GameFinance {
  accounts: Array<GameFinanceAccount>;
}

/** Данные, с которыми пользователь отправляет жалобу на объявление. */
export interface CreateGameReportRequest {
  reason: GameReportReason;
  details: string | null;
}

/** Одна запись очереди жалоб, доступной модератору. */
export interface GameReport {
  id: string;
  gameId: string;
  gameTitle: string;
  gameDeleted: boolean;
  reporterId: string | null;
  reason: GameReportReason | null;
  details: string | null;
  createdAt: string;
  gameDeletedAt: string | null;
  gameDeletionReason: string | null;
}

/** Игра из выдачи find-game-api. */
export interface Game {
  myRegistrationStatus: SessionRegistrationStatus | null;
  id: string;
  masterId: string;
  title: string;
  system: GameSystem;

  /** Название своей системы. Есть только у системы `HOMEBREW`. */
  customSystem: string | null;
  imageUrl: string | null;

  /**
   * Виртуальный стол. Как и чат игры, приходит только мастеру и принятым
   * игрокам — остальным сервис его не отдаёт.
   */
  virtualTableUrl: string | null;

  /**
   * Мастер указал виртуальный стол. Приходит всем, даже когда самой ссылки
   * в ответе нет: игрок заранее знает, что стол откроется после принятия.
   */
  hasVirtualTable: boolean;
  onlinePlatform: GameOnlinePlatform | null;

  /** Разговор с мастером: открыт всем, кто смотрит объявление. */
  masterChatUrl: string | null;

  /**
   * Чат самой игры. Приходит только мастеру и принятым игрокам — остальным
   * его не отдаёт сервис, поэтому здесь он просто пуст.
   */
  gameChatUrl: string | null;

  /** Жанры игры из списка жанров; пустой массив — мастер их не указал. */
  genres: Array<string>;

  /** Жанр не из списка — мастер написал его сам. */
  customGenre: string | null;
  description: string;
  requirements: string;
  allowedSources: Array<string>;
  type: GameType;
  city: string | null;

  /** Где именно собираются: клуб, антикафе, чей-то стол. Только у офлайна. */
  venue: string | null;
  playersToStart: number;
  maxPlayers: number;
  /**
   * Сколько мест занято в ближайшей предстоящей сессии. Место занимает любая
   * неотклонённая заявка, включая ещё не разобранную мастером.
   */
  takenSeats: number;
  /**
   * Сколько из занятых мест подтвердил мастер. Разница с `takenSeats` —
   * заявки, которые он ещё не разобрал.
   */
  approvedSeats: number;
  minAge: number | null;
  maxAge: number | null;
  startingLevel: number;
  crossplayAllowed: boolean;
  requiresCompletePlayerProfile: boolean;

  /**
   * Мессенджеры, один из которых игрок указывает в заявке. Пусто — контакты
   * не нужны: так у игр, заведённых до выбора мессенджеров, пока мастер их
   * не отредактирует.
   */
  contactMessengers: Array<ContactMessenger>;
  status: GameStatus;

  /**
   * Мастер закрыл набор досрочно. Полный стол закрыт и без этой отметки: там
   * нет свободного места.
   */
  recruitmentClosed: boolean;
  durationType: GameDurationType;

  /** Обычное расписание; `null` — мастер его не указал. */
  schedule: GameSchedule | null;
  costType: GameCostType;
  visibility: GameVisibility;
  /**
   * Код приглашения. Публичные ответы его вырезают — он приходит только при
   * создании игры и в собственной выдаче мастера.
   */
  inviteCode: string | null;
  /**
   * Стоимость сессии по умолчанию у платной игры. Видна до первой встречи;
   * пусто у бесплатной игры и у платной, заведённой до появления цены игры.
   */
  priceAmount: number | null;
  priceCurrency: string | null;
  paymentType: SessionPaymentType | null;
  /**
   * Ближайшая предстоящая встреча; `null` — расписания ещё нет. Считает её
   * сам сервис: у игры своей даты начала нет, время назначается встречам.
   */
  nextSession: NextGameSession | null;
  createdAt: string;
  /**
   * Позиция в публичном списке: по ней сервис сортирует выдачу, и она же
   * задаёт отсчёт до следующего поднятия. Отсутствует на сборках сервиса
   * без поднятия игр.
   */
  listPositionAt: string | null;
  updatedAt: string;
  /**
   * Мастер давно ничего не делал в игре, и сервис спросил, актуальна ли она.
   * Без ответа к этому моменту игра отменится сама. Приходит только мастеру;
   * `null` — вопроса нет.
   */
  autoCancelAt: string | null;
}

/** Страница Spring-пагинации. */
export interface SpringPage<Item> {
  content: Array<Item>;
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

/**
 * Фильтр каталога. Перечисления — множественные, у каждого есть исключающая
 * пара; города только искомые, а возраст, кроссплей и занятость мест —
 * одиночные.
 */
export interface GameSearchFilter {
  system: Array<GameSystem>;
  excludeSystem: Array<GameSystem>;

  /**
   * Названия жанров из списка. Значение `HOMEBREW` отбирает игры со своим
   * жанром.
   */
  genre: Array<string>;
  excludeGenre: Array<string>;
  type: Array<GameType>;
  excludeType: Array<GameType>;
  durationType: Array<GameDurationType>;
  excludeDurationType: Array<GameDurationType>;
  costType: Array<GameCostType>;
  excludeCostType: Array<GameCostType>;
  city: Array<string>;
  crossplayAllowed: boolean | null;
  minAge: number | null;
  maxAge: number | null;

  /**
   * Сколько мест в игре ещё свободно — не больше этого числа. Ищет почти
   * собранный стол: единица оставляет игры, где не занято ровно одно место.
   */
  maxFreeSeats: number | null;

  /**
   * Скольких игроков не хватает до минимума, с которого мастер начинает
   * игру, — не больше этого числа. Единица оставляет столы, которым до
   * старта нужен ровно один человек, ноль — те, что минимум уже набрали.
   */
  maxSeatsToStart: number | null;

  /**
   * Оставить только отмеченные игры. Список избранного личный, поэтому
   * условие имеет смысл лишь вошедшему: гостю сервис вернёт пустую выдачу.
   */
  favorite: boolean;

  /** Дни недели из расписания; ежедневная игра подходит под любой. */
  scheduleDay: Array<SessionWeekday>;

  /**
   * Границы времени начала по Москве, `HH:mm`. Начало позже конца — промежуток
   * через полночь.
   */
  scheduleTimeFrom: string | null;
  scheduleTimeTo: string | null;
}

/**
 * Применённое условие каталога в ряду под панелью: подпись и то, как это
 * условие снять, не открывая фильтры.
 */
export interface GameFilterChip {
  key: string;
  label: string;
  /** Условие исключает значение — чип красится как исключение. */
  isExcluded: boolean;
  /** Фильтр без этого условия. */
  remove: (filter: GameSearchFilter) => GameSearchFilter;
}

/** Тело создания игры — повторяет `CreateGameRequest` сервиса. */
export interface CreateGameRequest {
  title: string;
  system: GameSystem;

  /** Название своей системы. Сервис требует его у `HOMEBREW`. */
  customSystem?: string;
  imageUrl?: string;
  virtualTableUrl?: string;
  onlinePlatform?: GameOnlinePlatform;

  /** Ссылка для связи с мастером. Сервис не принимает игру без неё. */
  masterChatUrl: string;
  gameChatUrl?: string;

  /** Жанры игры. Сервис принимает только названия из списка жанров. */
  genres?: Array<string>;

  /** Жанр не из списка. */
  customGenre?: string;
  description: string;
  requirements: string;
  allowedSources?: Array<string>;
  type: GameType;
  city?: string;
  venue?: string;
  playersToStart: number;
  maxPlayers: number;
  minAge?: number;
  maxAge?: number;
  startingLevel: number;
  crossplayAllowed: boolean;
  requiresCompletePlayerProfile: boolean;

  /**
   * Мессенджеры для связи. Без поля сервис оставляет прежние, пустой массив
   * снимает требование.
   */
  contactMessengers?: Array<ContactMessenger>;
  durationType: GameDurationType;

  /**
   * Обычное расписание. Без поля сервис оставляет прежнее, пустой объект его
   * снимает.
   */
  schedule?: GameScheduleRequest;
  costType: GameCostType;
  visibility: GameVisibility;

  /**
   * Стоимость сессии по умолчанию. У платной игры сервис требует все три
   * поля, у бесплатной — ни одного.
   */
  priceAmount?: number;
  priceCurrency?: string;
  paymentType?: SessionPaymentType;
}

/**
 * Тело изменения игры. Совпадает с созданием: форма редактирования та же, и
 * правила у неё те же. Статус так не меняется — для завершения отдельный метод.
 */
export type UpdateGameRequest = CreateGameRequest;

/** Состояние формы создания игры: пустые поля живут как `null`. */
export interface GameFormState {
  title: string;

  /** Выбор в списке систем. Пока отмечена своя система, он не отправляется. */
  system: GameSystem;
  isCustomSystem: boolean;
  customSystem: string;
  imageUrl: string;
  virtualTableUrl: string;
  onlinePlatform: GameOnlinePlatform;
  masterChatUrl: string;
  gameChatUrl: string;
  genres: Array<string>;
  isCustomGenre: boolean;
  customGenre: string;
  description: string;
  requirements: string;
  allowedSources: Array<string>;
  type: GameType;
  city: string;
  venue: string;
  playersToStart: number;
  maxPlayers: number;
  minAge: number | null;
  maxAge: number | null;
  startingLevel: number;
  crossplayAllowed: boolean;
  requiresCompletePlayerProfile: boolean;
  contactMessengers: Array<ContactMessenger>;
  durationType: GameDurationType;
  schedule: GameSchedule | null;
  costType: GameCostType;
  visibility: GameVisibility;

  /** Стоимость сессии по умолчанию; спрашивается только у платной игры. */
  priceAmount: number | null;
  priceCurrency: string;
  paymentType: SessionPaymentType;
}

/** Стоимость сессии по умолчанию, которую игра передаёт своим встречам. */
export interface GameSessionPrice {
  priceAmount: number | null;
  priceCurrency: string | null;
  paymentType: SessionPaymentType | null;
}

/** Сессия игры. */
export interface GameSession {
  id: string;
  gameId: string;
  title: string;
  /**
   * Начало сессии. Пусто у набора с открытой датой: мастер назначает время
   * после того, как соберёт игроков.
   */
  startsAt: string | null;
  estimatedDurationMinutes: number | null;
  status: GameSessionStatus;
  priceAmount: number | null;
  priceCurrency: string | null;
  paymentType: SessionPaymentType | null;

  /**
   * Когда мастер закрыл встречу. От неё считается окно на оценку; `null` —
   * встреча ещё не завершена или закрыта до появления оценок.
   */
  completedAt: string | null;
  registeredPlayerIds: Array<string>;

  /**
   * Кто подтвердил участие. Пока список пуст, сервис не даёт начать встречу:
   * иначе счётчик сыгранных набивался бы пустыми сессиями.
   */
  confirmedPlayerIds: Array<string>;
}

/** Тело создания сессии. */
export interface CreateGameSessionRequest {
  title: string;
  startsAt: string;
  estimatedDurationMinutes?: number;
  priceAmount?: number;
  priceCurrency?: string;
  paymentType?: SessionPaymentType;

  /**
   * Бесплатная встреча платной игры. Без отметки сессия без своей цены
   * получает цену игры по умолчанию.
   */
  free?: boolean;
}

/**
 * Серия встреч по расписанию: «по средам и пятницам в 19:00 до конца ноября».
 *
 * Горизонт задаётся конечной датой: «десять недель» и «два месяца» мастер
 * называет в форме, а сервису уходит уже посчитанный день.
 */
export interface CreateGameSessionSeriesRequest {
  title: string;
  /** Первый день, с которого искать подходящие дни недели, `YYYY-MM-DD`. */
  startsOn: string;
  /** Последний день серии включительно, `YYYY-MM-DD`. */
  until: string;
  /** Дни недели по ISO: понедельник — `MONDAY`. */
  daysOfWeek: Array<SessionWeekday>;
  /** Время начала в поясе мастера, `HH:mm`. */
  timeOfDay: string;
  /** Пояс мастера из IANA: «19:00 по средам» не должно ехать по сезонам. */
  zoneId: string;
  estimatedDurationMinutes?: number;
  priceAmount?: number;
  priceCurrency?: string;
  paymentType?: SessionPaymentType;

  /** Бесплатная серия платной игры. */
  free?: boolean;
}

/**
 * Правка назначенной встречи. Оплата сюда не входит: по ней уже могут быть
 * расчёты с игроками.
 */
export interface UpdateGameSessionRequest {
  title: string;
  startsAt: string;
  estimatedDurationMinutes?: number;
}

/** Тело копирования сессии: и название, и дата необязательны. */
export interface CopyGameSessionRequest {
  title?: string;
  /** Без даты копия объявляется набором с открытой датой. */
  startsAt?: string;
}

/**
 * Как игрок представляет персонажа в заявке: своим листом с сайта, чужой
 * ссылкой или просто именем.
 */
export type ApplySource = (typeof APPLY_SOURCES)[number];

/**
 * Тело заявки: персонаж необязателен. Контакты нужны, если мастер выбрал
 * мессенджеры, — тогда хотя бы в одном из них.
 */
export interface CreateGameRegistrationRequest {
  characterSheetUrl?: string;
  characterName?: string;
  contacts?: ContactMessengerMap;
}

/**
 * Заявка игрока в игру.
 *
 * Одна на игру, а не на каждую сессию: принятый игрок входит в состав и
 * попадает во все запланированные встречи, включая созданные позже.
 */
export interface GameRegistration {
  id: string;
  gameId: string;
  playerId: string;
  characterSheetUrl: string | null;
  /** Имя персонажа: игрок называет его, когда листа на сайте нет. */
  characterName: string | null;
  status: SessionRegistrationStatus;
  /**
   * Причина отказа, если мастер её назвал. Объяснять он не обязан, но когда
   * объясняет, игрок должен это увидеть — иначе отказ выглядит молчанием.
   */
  rejectionReason: string | null;

  /** Как связаться с игроком. Видят только сам игрок и мастер. */
  contacts: ContactMessengerMap;
  createdAt: string;
  updatedAt: string;
}

/**
 * Участие игрока в сессии: только то, что относится к самой встрече. Состав
 * определяет заявка в игру, поэтому статуса здесь нет.
 */
export interface SessionParticipant {
  id: string;
  sessionId: string;
  playerId: string;
  attendanceStatus: SessionAttendanceStatus | null;
  paid: boolean;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Профиль поиска игр: общая часть и две независимые анкеты. */
export interface FindGameUserProfile {
  userId: string;
  birthYear: number | null;
  gender: ProfileGender | null;
  tabletopExperienceYears: number | null;
  masterAbout: string;
  playerAbout: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Тело обновления профиля. Анкеты Мастера и Игрока независимы, но сервис
 * принимает их только вместе, поэтому обе всегда есть в запросе.
 */
export interface UpdateFindGameProfileRequest {
  birthYear: number | null;
  gender: ProfileGender;
  tabletopExperienceYears: number | null;
  master: { about: string };
  player: { about: string };
}

/** Состояние формы профиля. */
export interface FindGameProfileFormState {
  birthYear: number | null;
  gender: ProfileGender;
  tabletopExperienceYears: number | null;
  masterAbout: string;
  playerAbout: string;
}

/** RFC 7807 ProblemDetail сервиса. */
export interface FindGameProblemDetail {
  type: string | null;
  title: string | null;
  status: number | null;
  detail: string | null;
  /** Пофайловые ошибки валидации: `{ поле: сообщение }`. */
  errors: Record<string, string> | null;
  /** Время следующего поднятия игры — приходит только в отказе 429. */
  availableAt: string | null;
}

/** Роль текущего пользователя относительно конкретной игры. */
export type GameViewerRole = 'guest' | 'master' | 'player' | 'visitor';

/** Что текущему пользователю доступно на странице игры. */
export interface GameViewerAbilities {
  role: GameViewerRole;
  /** Мастер-владелец игры. */
  isMaster: boolean;
  /** Заявка в игру принята мастером. */
  isApprovedPlayer: boolean;
  /** Мастер может править свою игру. */
  canEditGame: boolean;
  canDuplicateGame: boolean;
  canCreateSession: boolean;
  canCopySession: boolean;
  canReviewRegistrations: boolean;
  canManagePayments: boolean;
  canCloseGame: boolean;
  /** Мастер может отметить игру несостоявшейся. */
  canCancelGame: boolean;
  /** Мастер может закрыть набор досрочно: группа собрана, места ещё есть. */
  canCloseRecruitment: boolean;

  /** Мастер может открыть набор снова: свободное место есть. */
  canOpenRecruitment: boolean;
  canRaiseGame: boolean;
  canDeleteGame: boolean;
  /** Пользователь может сообщить о чужой игре. */
  canReportGame: boolean;
  /**
   * Можно подать заявку: игрок вошёл, не мастер, ещё не подавал, а игра
   * открыта и в ней есть место.
   */
  canApply: boolean;
  /** Можно отозвать свою неразобранную заявку. */
  canWithdraw: boolean;
  /** Заявка подана и ждёт решения мастера. */
  isPending: boolean;
  /** Заявка отклонена мастером. */
  isRejected: boolean;
  /** Нужно войти, чтобы что-то делать в этой игре. */
  needsSignIn: boolean;
}

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/**
 * Уведомление ленты. Названия игры и сессии сервис хранит копией, поэтому
 * лента читается без дополнительных запросов.
 */
export interface FindGameNotification {
  id: string;
  type: NotificationType;
  gameId: string;
  gameTitle: string;
  sessionId: string | null;
  sessionTitle: string | null;
  /** Время прочтения; `null` — ещё не прочитано. */
  readAt: string | null;
  createdAt: string;
}

/** Краткая карточка участника без приватных данных заявки. */
export interface GameParticipant {
  playerId: string;
  characterName: string | null;
  nextSession: {
    id: string;
    startsAt: string;
    estimatedDurationMinutes: number | null;
    attendanceStatus: SessionAttendanceStatus;
  } | null;
}

export type GameInvitationStatus = (typeof GAME_INVITATION_STATUSES)[number];

/** Приглашение мастера глазами самого мастера. */
export interface GameInvitation {
  id: string;
  gameId: string;
  /**
   * Приглашённый по нику или ответивший по письму; `null`, пока на письмо
   * не ответили.
   */
  playerId: string | null;
  /** Адрес письма; `null` у приглашения по нику. */
  email: string | null;
  status: GameInvitationStatus;
  createdAt: string;
  respondedAt: string | null;
}

/** Приглашение глазами приглашённого. */
export interface ReceivedGameInvitation {
  id: string;
  gameId: string;
  gameTitle: string;
  masterId: string;
  /** Код приватной игры, чтобы открыть её страницу; `null` у публичной. */
  inviteCode: string | null;
  status: GameInvitationStatus;
  /** Позвали письмом: отвечать нужно с токеном из ссылки. */
  byEmail: boolean;
  createdAt: string;
}

/** Кого мастер зовёт: по почте и игроков сайта по идентификатору. */
export interface CreateGameInvitationsRequest {
  emails: Array<string>;
  playerIds: Array<string>;
}

/** Пользователь сайта, найденный по нику. */
export interface UserByNickname {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
}

/** Строка списка «кого пригласить» в окне мастера. */
export type GameInvitationTarget =
  | { kind: 'email'; email: string }
  | { kind: 'player'; userId: string; displayName: string };
