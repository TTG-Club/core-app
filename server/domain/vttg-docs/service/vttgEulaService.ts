import type { VttgDocsChannel } from '#shared/consts';
import type { VttgEula } from '#shared/types';

import { FetchError } from 'ofetch';

import {
  VTTG_DOCS_MISSING_STATUSES,
  VTTG_EULA_CACHE_MAX_AGE_SECONDS,
  VTTG_EULA_CACHE_NAME,
  VTTG_EULA_FILE,
} from '../model';
import { renderVttgDocsMarkdown, splitVttgEulaTitle } from '../utils';
import { fetchVttgDocsFile } from './vttgDocsChannelService';

/**
 * Скачивает и собирает соглашение канала. `null` — сборка VTTG его в этот
 * канал ещё не выкладывала: на отсутствующий ключ бакет отвечает 403.
 *
 * @param channel канал документации
 */
async function loadVttgEula(
  channel: VttgDocsChannel,
): Promise<VttgEula | null> {
  let markdown: string;

  try {
    markdown = await fetchVttgDocsFile(`${channel}/${VTTG_EULA_FILE}`);
  } catch (error) {
    if (
      error instanceof FetchError
      && error.statusCode
      && VTTG_DOCS_MISSING_STATUSES.includes(error.statusCode)
    ) {
      return null;
    }

    throw error;
  }

  const { title, body } = splitVttgEulaTitle(markdown);

  const { html, headings } = renderVttgDocsMarkdown(
    body,
    channel,
    VTTG_EULA_FILE,
  );

  return { channel, title, html, headings };
}

/**
 * Соглашение канала с кешем Nitro. «Ещё не выкладывали» не запоминается —
 * первая выкладка появится на сайте сразу, а не через срок кеша.
 */
export const getVttgEula = defineCachedFunction(loadVttgEula, {
  name: VTTG_EULA_CACHE_NAME,
  getKey: (channel: VttgDocsChannel) => channel,
  maxAge: VTTG_EULA_CACHE_MAX_AGE_SECONDS,
  validate: (cacheEntry) => Boolean(cacheEntry.value),
});
