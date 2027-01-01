import type { BastionRules } from '~bastions/model';

import type {
  BastionActivity,
  BastionActivityOrder,
  BastionEvent,
  BastionGuest,
  BastionOrderCode,
  FacilityDetail,
  FacilityOrderOptionDetail,
  FacilitySpaceCode,
  PlayerBastion,
  PlayerBastionFacility,
} from './schema';

import { sumBy } from 'es-toolkit';

import { fillTemplate } from '~bastions/model';

import {
  ACTIVITY_LABELS,
  BASIC_BUILD_TERMS,
  BASTION_ORDER_ICONS,
  DAYS_PER_TURN,
  DEFENSE_WALL_COST_PER_SQUARE,
  DEFENSE_WALL_DAYS_PER_SQUARE,
  DEFENSE_WALL_LABELS,
  EVENT_LABELS,
  FACILITY_DEFAULT_ICON,
  LEDGER_AMOUNT_CLASSES,
  MENAGERIE_CREATURE_ICON_CLASSES,
  TURN_FORMS,
  TURNS_LEFT_LABELS,
} from './activity-constants';
import { BASTION_ORDERS } from './schema';

const ORDER_CODES: ReadonlySet<string> = new Set(BASTION_ORDERS);

/**
 * Проверяет, что код приказа — известный приказ бастиона.
 *
 * @param value Код из ответа сервера.
 * @returns true для известного кода.
 */
export function isBastionOrderCode(value: string): value is BastionOrderCode {
  return ORDER_CODES.has(value);
}

/**
 * Сколько ходов займёт дело на столько-то дней — как считает сервер.
 *
 * @param days Дни; пусто — один ход.
 * @returns Число ходов, не меньше одного.
 */
export function getTurnsFor(days: number | null | undefined): number {
  return days && days > 0 ? Math.ceil(days / DAYS_PER_TURN) : 1;
}

/**
 * Сколько ходов осталось до хода, на котором дело закончится. Дело
 * завершается при переходе на этот ход, поэтому на текущем ходу остаётся
 * хотя бы один.
 *
 * @param readyOnTurn Ход, на котором дело закончится.
 * @param currentTurn Текущий ход бастиона.
 * @returns Число ходов, не меньше одного.
 */
export function getTurnsLeft(readyOnTurn: number, currentTurn: number): number {
  return Math.max(1, readyOnTurn - currentTurn);
}

/**
 * Подпись «осталось 3 хода» или «остался 1 ход».
 *
 * @param readyOnTurn Ход, на котором дело закончится; пусто — срок неизвестен.
 * @param currentTurn Текущий ход бастиона.
 * @returns Подпись или прочерк, если срока нет.
 */
export function getTurnsLeftText(
  readyOnTurn: number | null | undefined,
  currentTurn: number | null | undefined,
): string {
  if (readyOnTurn == null || currentTurn == null) {
    return TURNS_LEFT_LABELS.unknown;
  }

  const count = getTurnsLeft(readyOnTurn, currentTurn);
  const turns = getPlural(count, TURN_FORMS);

  return fillTemplate(
    getPlural(count, [
      TURNS_LEFT_LABELS.leftOne,
      TURNS_LEFT_LABELS.left,
      TURNS_LEFT_LABELS.left,
    ]),
    { count, turns },
  );
}

/**
 * Подпись «через 3 хода»: сколько ходов осталось, без глагола.
 *
 * @param readyOnTurn Ход события.
 * @param currentTurn Текущий ход бастиона.
 * @returns «3 хода».
 */
export function getTurnsSpanText(
  readyOnTurn: number,
  currentTurn: number,
): string {
  const count = getTurnsLeft(readyOnTurn, currentTurn);

  return fillTemplate(TURNS_LEFT_LABELS.span, {
    count,
    turns: getPlural(count, TURN_FORMS),
  });
}

/**
 * Цена варианта приказа подписью: фиксированная, по правилу или бесплатно.
 *
 * @param option Вариант приказа.
 * @returns Подпись цены.
 */
function getOptionCostText(option: FacilityOrderOptionDetail): string {
  if (option.cost) {
    return `${option.cost} ${ACTIVITY_LABELS.gold}`;
  }

  return option.costNote
    ? fillTemplate(ACTIVITY_LABELS.costNote, { note: option.costNote })
    : ACTIVITY_LABELS.free;
}

/**
 * Срок и цена варианта приказа: «7 дн. · 10 зм».
 *
 * @param option Вариант приказа.
 * @returns Подпись условий.
 */
export function getOptionTermsText(option: FacilityOrderOptionDetail): string {
  return fillTemplate(ACTIVITY_LABELS.optionTerms, {
    days: option.days ?? DAYS_PER_TURN,
    cost: getOptionCostText(option),
  });
}

/**
 * Цена и срок постройки базового сооружения: «500 зм · 20 дн. (ходов: 3)».
 *
 * @param space Пространство.
 * @returns Подпись условий.
 */
export function getBuildTermsText(space: FacilitySpaceCode): string {
  const terms = BASIC_BUILD_TERMS[space];

  return fillTemplate(ACTIVITY_LABELS.buildTerms, {
    cost: terms.cost,
    days: terms.days,
    turns: getTurnsFor(terms.days),
  });
}

/**
 * Цена и срок постройки блоков защитной стены: блоки строятся друг за другом.
 *
 * @param squares Сколько блоков.
 * @returns «750 зм · 30 дн. (ходов: 5)».
 */
export function getDefenseWallTermsText(squares: number): string {
  const days = squares * DEFENSE_WALL_DAYS_PER_SQUARE;

  return fillTemplate(DEFENSE_WALL_LABELS.terms, {
    cost: squares * DEFENSE_WALL_COST_PER_SQUARE,
    days,
    turns: getTurnsFor(days),
  });
}

/**
 * Что именно выполняется по приказу: вариант и изготавливаемый предмет.
 *
 * @param order Приказ из журнала.
 * @returns «снаряжение, Кинжал»; пусто, если ни того ни другого нет.
 */
export function getOrderSubject(order: BastionActivityOrder): string {
  return [order.optionName, order.item?.name ?? order.item?.url]
    .filter(Boolean)
    .join(', ');
}

/**
 * Заголовок приказа: приказ, сооружение, вариант и предмет.
 *
 * @param order Приказ из журнала.
 * @returns «Изучать — Библиотека: тему».
 */
export function getOrderTitle(order: BastionActivityOrder): string {
  const target = order.facilityName ?? ACTIVITY_LABELS.maintain;
  const subject = getOrderSubject(order);
  const option = subject ? `: ${subject}` : '';

  return `${order.order.name} — ${target}${option}`;
}

/**
 * Сумма движения казны со знаком.
 *
 * @param amount Сумма, зм.
 * @returns «+500 зм» или «−10 зм».
 */
export function formatLedgerAmount(amount: number): string {
  const sign = amount > 0 ? '+' : '−';

  return `${sign}${Math.abs(amount)} ${ACTIVITY_LABELS.gold}`;
}

/**
 * Цвет суммы движения казны.
 *
 * @param amount Сумма, зм.
 * @returns Класс цвета прихода или расхода.
 */
export function getLedgerAmountClass(amount: number): string {
  return amount > 0
    ? LEDGER_AMOUNT_CLASSES.income
    : LEDGER_AMOUNT_CLASSES.expense;
}

/**
 * Итог события без хвоста «Получено: …», когда предмет показан ссылкой
 * отдельной строкой: иначе название повторилось бы дважды.
 *
 * @param summary Итог события от сервера.
 * @param note Название полученного предмета.
 * @returns Итог без хвоста или как есть, если хвоста нет.
 */
export function stripEventItemSuffix(summary: string, note: string): string {
  const suffix = ` ${EVENT_LABELS.recordItem} ${note}.`;

  return summary.endsWith(suffix) ? summary.slice(0, -suffix.length) : summary;
}

/**
 * Цвет значка существа в вольерах: защитник выделен.
 *
 * @param isDefender Существо защищает бастион.
 * @returns Класс цвета значка.
 */
export function getMenagerieCreatureIconClass(isDefender: boolean): string {
  return isDefender
    ? MENAGERIE_CREATURE_ICON_CLASSES.defender
    : MENAGERIE_CREATURE_ICON_CLASSES.resident;
}

/**
 * События, которые ждут решения.
 *
 * @param activity Журналы бастиона; пока не загружены — пусто.
 * @returns События со статусом «ждёт решения».
 */
export function getPendingEvents(
  activity: BastionActivity | undefined,
): Array<BastionEvent> {
  return activity?.events.filter((event) => event.status === 'PENDING') ?? [];
}

/**
 * Подпись кнопки у гостя: беженцам находят дом, остальных отсылают.
 *
 * @param guest Гость.
 * @returns Подпись.
 */
export function getGuestDismissLabel(guest: BastionGuest): string {
  return guest.kind.value === 'REFUGEES'
    ? EVENT_LABELS.dismissRefugees
    : EVENT_LABELS.dismiss;
}

/** Сколько занято из скольких. */
export interface BastionRatio {
  count: number;
  total: number;
}

/**
 * Приказы, которые сооружения выполняют сейчас, по сооружению.
 *
 * @param activity Журналы бастиона; пока не загружены — пусто.
 * @returns Приказы по идентификатору сооружения.
 */
export function getActiveOrders(
  activity: BastionActivity | undefined,
): Map<string, BastionActivityOrder> {
  return new Map(
    (activity?.orders ?? []).flatMap((order) =>
      order.status === 'ACTIVE' && order.facilityId
        ? [[order.facilityId, order] as const]
        : [],
    ),
  );
}

/**
 * Сколько построенных сооружений с приказами сейчас заняты: видно, всем ли
 * отданы приказы перед ходом.
 *
 * @param bastion Бастион.
 * @param activity Журналы бастиона.
 * @returns Занятые сооружения и все, кому можно отдать приказ.
 */
export function getBastionWorkload(
  bastion: PlayerBastion,
  activity: BastionActivity | undefined,
): BastionRatio {
  const activeOrders = getActiveOrders(activity);

  const facilities = bastion.members
    .flatMap((member) => member.facilities)
    .filter(
      (facility) => facility.status === 'READY' && facility.orders.length > 0,
    );

  return {
    count: facilities.filter((facility) => activeOrders.has(facility.id))
      .length,
    total: facilities.length,
  };
}

/**
 * Защитники во всех бараках бастиона.
 *
 * @param bastion Бастион.
 * @returns Защитники и места для них или undefined, если бараков нет.
 */
export function getBastionDefenders(
  bastion: PlayerBastion,
): BastionRatio | undefined {
  const barracks = bastion.members
    .flatMap((member) => member.facilities)
    .filter((facility) => !!facility.defenderCapacity);

  return barracks.length
    ? {
        count: sumBy(barracks, (facility) => facility.defenders ?? 0),
        total: sumBy(barracks, (facility) => facility.defenderCapacity ?? 0),
      }
    : undefined;
}

/**
 * Значок сооружения по его первому приказу.
 *
 * @param facility Сооружение персонажа.
 * @returns Название значка.
 */
export function getFacilityIcon(facility: PlayerBastionFacility): string {
  const code = facility.orders[0]?.value;

  return code && isBastionOrderCode(code)
    ? BASTION_ORDER_ICONS[code]
    : FACILITY_DEFAULT_ICON;
}

/**
 * Стройка или расширение: подпись с числом оставшихся ходов.
 *
 * @param facility Сооружение персонажа.
 * @param currentTurn Текущий ход бастиона.
 * @returns Подпись или пустая строка, если ничего не строится.
 */
export function getConstructionText(
  facility: PlayerBastionFacility,
  currentTurn: number | undefined,
): string {
  if (facility.status === 'BUILDING') {
    return fillTemplate(ACTIVITY_LABELS.building, {
      left: getTurnsLeftText(facility.readyOnTurn, currentTurn),
    });
  }

  return facility.pendingSpace
    ? fillTemplate(ACTIVITY_LABELS.enlarging, {
        space: facility.pendingSpace.name,
        left: getTurnsLeftText(facility.pendingReadyOnTurn, currentTurn),
      })
    : '';
}

/** Условия расширения сооружения — те же, по которым его считает сервер. */
export interface EnlargementTerms {
  space: FacilitySpaceCode;
  /** Цена, зм. */
  cost: number;
  /** Дней; undefined — в описании не указано, сервер считает это одним ходом. */
  days: number | undefined;
}

/**
 * Условия расширения базового сооружения: до следующего пространства по цене
 * правил.
 *
 * @param rules Правила бастиона.
 * @param space Нынешнее пространство.
 * @returns Условия или undefined, если расширять некуда.
 */
export function getBasicEnlargement(
  rules: BastionRules,
  space: FacilitySpaceCode,
): EnlargementTerms | undefined {
  const current = rules.spaces.find((entry) => entry.value === space);

  return current?.enlargeTo
    ? {
        space: current.enlargeTo,
        cost: current.enlargeCost ?? 0,
        days: current.enlargeDays ?? undefined,
      }
    : undefined;
}

/**
 * Условия расширения специализированного сооружения — из его описания.
 *
 * @param detail Сооружение справочника.
 * @returns Условия или undefined, если оно не расширяется.
 */
export function getSpecialEnlargement(
  detail: FacilityDetail,
): EnlargementTerms | undefined {
  const { enlargement } = detail;

  return enlargement?.space
    ? {
        space: enlargement.space,
        cost: enlargement.cost ?? 0,
        days: enlargement.days ?? undefined,
      }
    : undefined;
}

/**
 * Срок расширения подписью.
 *
 * @param days Дней; undefined — не указано.
 * @returns «12 ходов (80 дн.)» или «1 ход», если дни не указаны.
 */
export function getEnlargementDurationText(days: number | undefined): string {
  const count = getTurnsFor(days);

  const turns = fillTemplate(TURNS_LEFT_LABELS.span, {
    count,
    turns: getPlural(count, TURN_FORMS),
  });

  return days
    ? fillTemplate(ACTIVITY_LABELS.enlargeDurationTerms, { turns, days })
    : turns;
}
