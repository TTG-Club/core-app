/**
 * Префикс same-origin маршрута сайта к реестру игровых систем VTTG
 * (vttg-system-registry). Nitro снимает его и подставляет
 * `VTTG_SYSTEMS_UPSTREAM_PREFIX`: фронт ходит только по своему домену, и
 * cookie с сессией уезжает автоматически.
 */
export const VTTG_SYSTEMS_API_PREFIX = '/api/vttg-systems';

/** Префикс версии API самого реестра, куда переписывается запрос. */
export const VTTG_SYSTEMS_UPSTREAM_PREFIX = '/api/v1';
