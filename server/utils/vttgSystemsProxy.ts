import type { H3Event } from 'h3';

import {
  VTTG_SYSTEMS_API_PREFIX,
  VTTG_SYSTEMS_UPSTREAM_PREFIX,
} from '#shared/consts';

import { getServiceUpstreamPath } from './serviceProxy';

/**
 * Переписывает same-origin путь сайта в путь реестра игровых систем VTTG:
 * `/api/vttg-systems/moderation/submissions` → `/api/v1/moderation/submissions`.
 * @param path Путь запроса к сайту вместе с query-строкой.
 */
export function getVttgSystemsUpstreamPath(path: string): string {
  return getServiceUpstreamPath(
    path,
    VTTG_SYSTEMS_API_PREFIX,
    VTTG_SYSTEMS_UPSTREAM_PREFIX,
  );
}

/**
 * Проксирует запрос в реестр игровых систем VTTG. `ProblemDetail` сервиса
 * доезжает до клиента как есть, `Authorization` подставляет общий middleware
 * сайта.
 * @param event Событие H3.
 */
export function proxyVttgSystems(event: H3Event) {
  return proxyRequest(
    event,
    getVttgSystemsSecrets().url + getVttgSystemsUpstreamPath(event.path),
  );
}
