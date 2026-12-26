/** Статус трекера: подготовка энкаунтера или активный бой. */
export type TrackerStatus = 'PREPARING' | 'ACTIVE';

/** Тип участника боя. */
export type ParticipantType = 'PLAYER' | 'CREATURE';

/**
 * Участник трекера. Приходит от бэка уже в порядке хода.
 * Поля броска отсутствуют, пока инициатива не прокинута.
 */
export interface TrackerParticipant {
  id: string;
  type: ParticipantType;
  typeName: string;
  name: string;
  /** Повержен: остаётся в списке на своей позиции, но пропускается в очереди хода. */
  dead: boolean;
  initiativeBonus: number;
  initiativeRoll?: number;
  initiativeTotal?: number;
  creatureUrl?: string;

  /** Текущие хиты; не задано — существо на полных, у игрока хитов нет. */
  currentHitPoints?: number;

  /** Максимум хитов, заданный мастером; не задано — среднее из статблока. */
  maxHitPoints?: number;

  /** Временные хиты: урон сначала снимает их; не задано — временных хитов нет. */
  temporaryHitPoints?: number;

  /** КД игрока; не задано — не задан (у существа берётся из статблока). */
  armorClass?: number;

  /** Цвет иконки; не задано — цвет по умолчанию. */
  color?: ParticipantColor;

  /** Привязка игрока к листу персонажа; не задано — заведён вручную. */
  sheetLink?: ParticipantSheetLink;

  /** Наложенные состояния. */
  conditions: Array<ParticipantCondition>;
}

/**
 * Полное состояние трекера — единый ответ на `GET /{id}` и все мутации.
 * После любого действия фронт перерисовывается из этого объекта.
 */
export interface TrackerDetailed {
  id: string;
  name: string;
  status: TrackerStatus;
  statusName: string;
  round: number;

  /**
   * Новая инициатива каждый раунд: в начале раунда бэк сам перебрасывает её
   * всем живым участникам и передаёт ход первому по новому порядку.
   */
  rerollEachRound: boolean;
  currentParticipantId?: string;
  /** Приходит ЕДИНСТВЕННЫЙ раз — в ответе на создание анонимного трекера. */
  accessKey?: string;
  createdAt: string;
  updatedAt: string;
  participants: Array<TrackerParticipant>;
}

/** Короткий объект трекера в списке `GET /`. */
export interface TrackerListItem {
  id: string;
  name: string;
  status: TrackerStatus;
  statusName: string;
  round: number;

  /** Новая инициатива каждый раунд. */
  rerollEachRound: boolean;

  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Тело запроса создания/правки трекера — применяются присланные поля. */
export interface TrackerUpdateRequest {
  name?: string;

  /** Новая инициатива каждый раунд; поля нет — опция не меняется. */
  rerollEachRound?: boolean;
}

/** Добавление игрока (по одному). */
export interface AddPlayerRequest {
  type: 'PLAYER';
  name: string;
  initiativeBonus?: number;

  /** Хиты игрока — приходят с листа персонажа. */
  currentHitPoints?: number;
  maxHitPoints?: number;

  /** Временные хиты игрока с листа персонажа; не задано или `0` — их нет. */
  temporaryHitPoints?: number;

  /** КД игрока: задаёт мастер или лист персонажа. */
  armorClass?: number;

  /** Привязка к листу персонажа. */
  sheetLink?: ParticipantSheetLink;
}

/** Добавление существ из бестиария (пачкой). */
export interface AddCreatureRequest {
  type: 'CREATURE';
  creatureUrl: string;
  count?: number;
  name?: string;
}

/** Тело запроса добавления участников. */
export type AddParticipantRequest = AddPlayerRequest | AddCreatureRequest;

/** Правка участника — применяются только заполненные поля. */
export interface UpdateParticipantRequest {
  name?: string;
  initiativeBonus?: number;
  initiativeRoll?: number;

  /**
   * Итог инициативы напрямую: бэк выводит бросок как итог − бонус, так что итог
   * может выйти за пределы «к20 + бонус». Приоритетнее `initiativeRoll`.
   */
  initiativeTotal?: number;
  dead?: boolean;
  currentHitPoints?: number;
  maxHitPoints?: number;

  /** Временные хиты; `0` — снять. */
  temporaryHitPoints?: number;

  armorClass?: number;
  color?: ParticipantColor;
  sheetLink?: ParticipantSheetLink;

  /** Состояния целиком: присланный список заменяет прежний, пустой — снимает все. */
  conditions?: Array<ParticipantCondition>;
}

/**
 * Что мастер вписывает руками за живые кости: итог инициативы, который назвал
 * игрок (бонус уже учтён), или выпавшее на к20 (бонус добавится сам).
 */
export type ManualInitiativeMode = 'total' | 'roll';

/** Вкладка переключателя ручного ввода инициативы. */
export interface ManualInitiativeModeTab {
  label: string;
  value: ManualInitiativeMode;
}

/** Правка инициативы из поля ручного ввода: бросок к20 либо готовый итог. */
export type ManualInitiativeUpdate =
  | { initiativeRoll: number }
  | { initiativeTotal: number };

/** Допустимые пределы числа в поле ручного ввода инициативы. */
export interface ManualInitiativeRange {
  min: number;
  max: number;
}

/** Хиты участника вместе с временными. */
export interface HitPointsState {
  /** Текущие хиты. */
  current: number;

  /** Временные хиты; `0` — их нет. */
  temporary: number;
}

/** Слот единственного анонимного трекера в localStorage. */
export interface AnonTrackerSlot {
  trackerId: string;
  accessKey: string;
}

/** Плоская опция существа для автокомплита (из бестиария). */
export interface CreatureOption {
  url: string;
  label: string;
  challengeRating: string;

  /** Опыт за существо; нет — бэкенд его не прислал или он неизвестен. */
  experience?: number;

  /** Опыт за существо в его логове; нет — логова у существа нет. */
  experienceInLair?: number;

  /** Опыт за существо в мифическом столкновении; нет — его у существа нет. */
  experienceMythic?: number;
}

/**
 * Состояние участника: состояния PHB 2024 (с «Окровавленным») и частые
 * эффекты боя, которые состояниями по правилам не являются, но мастеру их
 * отмечать так же нужно (концентрация, ускорение, увеличение и прочее).
 */
export type ConditionKey =
  | 'blinded'
  | 'bloodied'
  | 'charmed'
  | 'deafened'
  | 'exhaustion'
  | 'frightened'
  | 'grappled'
  | 'incapacitated'
  | 'invisible'
  | 'paralyzed'
  | 'petrified'
  | 'poisoned'
  | 'prone'
  | 'restrained'
  | 'stunned'
  | 'unconscious'
  | 'concentration'
  | 'hasted'
  | 'slowed'
  | 'enlarged'
  | 'reduced'
  | 'polymorphed'
  | 'shielded'
  | 'shield-of-faith'
  | 'half-cover'
  | 'three-quarters-cover'
  | 'armor-class-modifier';

/**
 * Группа эффектов КД, которые не складываются: из наложенных одной группы
 * считается только наибольший (укрытие на половину и на три четверти разом
 * дают +5, а не +7).
 */
export type ArmorClassEffectGroup = 'cover';

/** Состояние в справочнике: подпись, иконка и статья с правилами. */
export interface ConditionOption {
  label: string;
  icon: string;
  /** Адрес статьи глоссария с описанием; нет — состояние не из правил. */
  glossaryUrl?: string;

  /** Поправка КД, которую даёт эффект (Щит, укрытие). */
  armorClass?: number;

  /** Группа, в которой поправки КД не складываются, а берётся наибольшая. */
  armorClassGroup?: ArmorClassEffectGroup;

  /** Поправку КД вписывает мастер при наложении (поле `value` состояния). */
  isCustomArmorClass?: boolean;
}

/** Одна поправка КД от наложенного эффекта — для расшифровки итога. */
export interface ArmorClassModifier {
  key: ConditionKey;
  label: string;
  value: number;
}

/** Загрузка описания состояния из глоссария. */
export type ConditionDescriptionStatus = 'pending' | 'success' | 'error';

/**
 * Момент, когда состояние спадает само: на границе раунда (у всех разом), в
 * начале или в конце хода того, на кого оно наложено. «Начало раунда» и «конец
 * раунда» — один и тот же момент, поэтому вариант один.
 */
export type ConditionExpiry = 'round-end' | 'turn-start' | 'turn-end';

/** Состояние, наложенное на участника трекера. */
export interface ParticipantCondition {
  key: ConditionKey;

  /**
   * Раунд, к которому состояние спадает само (раунд наложения плюс
   * длительность); `null` — держится, пока мастер не снимет его вручную.
   */
  expiresAtRound: number | null;

  /** Когда именно спадает состояние с вышедшим сроком. */
  expiresOn: ConditionExpiry;

  /**
   * Число эффекта, вписанное мастером, — поправка КД у «Изменения КД».
   * `null` — у эффекта своего числа нет.
   */
  value?: number | null;
}

/**
 * Цвет иконки участника без картинки. Значения — семантические цвета темы: свои
 * оттенки в проекте не заводятся, а этих хватает, чтобы отряд различался в
 * ленте боя. `secondary` в палитру не берём: в теме он сведён к той же серой
 * шкале, что и `neutral`, и два образца были бы неотличимы.
 */
export type ParticipantColor =
  | 'neutral'
  | 'primary'
  | 'success'
  | 'info'
  | 'warning'
  | 'error';

/** Откуда взят лист персонажа: свой лист или сохранённый чужой по ссылке. */
export type SheetPlayerSource = 'own' | 'saved';

/**
 * Лист персонажа как вариант добавления игрока. Числа посчитаны заранее (лист
 * считает их сам), поэтому трекеру не нужен весь документ персонажа.
 */
export interface SheetPlayerOption {
  /** Идентификатор листа — им же вариант выбирается в селекте. */
  sheetId: string;
  source: SheetPlayerSource;

  /** Имя персонажа, обрезанное до предела имени участника. */
  name: string;

  /** Подпись варианта: классы с уровнями либо общий уровень персонажа. */
  subtitle: string;

  /** Бонус инициативы листа в допустимых для трекера пределах. */
  initiativeBonus: number;

  /** Класс доспеха листа в допустимых для трекера пределах. */
  armorClass: number;

  /** Максимум хитов листа; `0` — на листе хиты не заданы. */
  maxHitPoints: number;

  /** Текущие хиты листа. */
  currentHitPoints: number;

  /** Временные хиты листа; `0` — их нет. */
  temporaryHitPoints: number;

  /** Аватар персонажа; null — не загружен. */
  avatarUrl: string | null;

  /** Токен ссылки «поделиться»; null — свой лист, он открывается по id. */
  shareToken: string | null;

  /**
   * Идентификатор сохранённой записи чужого листа — им мастер пишет в него
   * текущие хиты. `null` — свой лист (пишется по своему id).
   */
  savedId?: string | null;
}

/**
 * Привязка участника к листу персонажа: хранится у участника на сервере
 * (jsonb-колонка), сам справочник листов серверу трекера не нужен — набор полей
 * задаёт фронт, а строке от них нужны аватар, ссылка на лист и адрес записи
 * хитов.
 */
export interface ParticipantSheetLink {
  sheetId: string;
  source: SheetPlayerSource;

  /** Токен ссылки «поделиться»; null — свой лист. */
  shareToken: string | null;

  /**
   * Идентификатор сохранённой записи чужого листа — по нему пишутся его текущие
   * хиты. `null` — свой лист; поля нет — привязка сделана до появления записи
   * хитов в чужой лист, и хиты в него не уйдут, пока игрока не добавят заново.
   */
  savedId?: string | null;

  /** Аватар персонажа; null — не загружен. */
  avatarUrl: string | null;
}

/**
 * Сводка существа из детального ответа бестиария для строки трекера:
 * картинка аватара, строка КД статблока (например, `15 (кожаный доспех)`),
 * показатель опасности (CR), максимум хитов (`0` — неизвестен) и формула
 * броска хитов (например, `8к8 + 16`; пустая строка — формулы нет).
 */
export interface CreatureSummary {
  image: string;
  armorClass: string;
  challengeRating: string;
  maxHitPoints: number;
  hitFormula: string;
}
