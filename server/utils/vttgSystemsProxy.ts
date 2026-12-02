import type { H3Event } from 'h3';

import { StatusCodes } from 'http-status-codes';

import {
  VTTG_SYSTEMS_API_PREFIX,
  VTTG_SYSTEMS_NOT_CONFIGURED_MESSAGE,
  VTTG_SYSTEMS_UNAVAILABLE_MESSAGE,
  VTTG_SYSTEMS_UPSTREAM_PREFIX,
} from '#shared/consts';

import { getServiceUpstreamPath } from './serviceProxy';

/** Тип тела отказа: тот же `ProblemDetail`, что отдаёт сам реестр. */
const PROBLEM_CONTENT_TYPE = 'application/problem+json';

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
 * Отвечает отказом в формате `ProblemDetail`: из `detail` страница берёт
 * готовый текст для уведомления, как из ответов самого реестра.
 * @param event Событие H3.
 * @param status Код ответа.
 * @param detail Причина для человека.
 */
function sendVttgSystemsProblem(
  event: H3Event,
  status: StatusCodes,
  detail: string,
): { title: string; detail: string } {
  setResponseStatus(event, status);
  setResponseHeader(event, 'content-type', PROBLEM_CONTENT_TYPE);

  return { title: detail, detail };
}

/**
 * Проксирует запрос в реестр игровых систем VTTG. `ProblemDetail` сервиса
 * доезжает до клиента как есть, `Authorization` подставляет общий middleware
 * сайта. Если адрес реестра не задан или реестр не отвечает, страница
 * получает понятную причину вместо безымянной 500/502.
 * @param event Событие H3.
 */
export async function proxyVttgSystems(event: H3Event) {
  const upstreamPath = getVttgSystemsUpstreamPath(event.path);

  let baseUrl: string;

  try {
    baseUrl = getVttgSystemsSecrets().url;
  } catch {
    return sendVttgSystemsProblem(
      event,
      StatusCodes.SERVICE_UNAVAILABLE,
      VTTG_SYSTEMS_NOT_CONFIGURED_MESSAGE,
    );
  }

  try {
    return await proxyRequest(event, baseUrl + upstreamPath);
  } catch {
    return sendVttgSystemsProblem(
      event,
      StatusCodes.BAD_GATEWAY,
      VTTG_SYSTEMS_UNAVAILABLE_MESSAGE,
    );
  }
}
