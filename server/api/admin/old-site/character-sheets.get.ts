import { fetchOldSiteSheetStats } from '#server/domain/old-site';

/**
 * Сколько листов персонажей на сайте D&D 2014 — для плитки админ-панели.
 * Только для администратора.
 */
export default defineEventHandler((event) => fetchOldSiteSheetStats(event));
