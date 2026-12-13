import type { HitPointsState, ParticipantSheetLink } from '~initiative/model';

import {
  fetchCharacterSheet,
  getSheetErrorMessage,
  updateCharacterSheet,
  updateSavedCharacterSheetHitPoints,
} from '~character-sheet/model';
import {
  applyTrackerHitPointsToHealth,
  SHEET_HIT_POINTS_SYNC_DELAY,
  SHEET_HIT_POINTS_SYNC_ERROR_TITLE,
} from '~initiative/model';

/** Хиты одного листа, ждущие записи. */
interface PendingHitPoints {
  link: ParticipantSheetLink;
  hitPoints: HitPointsState;
}

/**
 * Запись хитов из боя в лист персонажа: урон и лечение, отмеченные мастером в
 * трекере, игрок видит на своём листе. Пишутся текущие и временные хиты —
 * максимум лист считает сам.
 *
 * Свой лист сохраняется целиком (`PUT`), поэтому документ перед записью
 * перечитывается: лист живёт своей жизнью, и снимок, снятый при добавлении в
 * бой, затёр бы всё, что игрок в нём поменял. Чужой лист правится узкой ручкой
 * сохранённой ссылки (`PATCH /saved/{id}/health`) — на большее у мастера прав
 * нет, и остального документа правка не касается.
 *
 * Запросы дебаунсятся и идут по очереди: быстрые шаги урона меняют хиты
 * очередями, а в бою один лист правится многократно — на сервер уходит
 * последнее значение.
 */
export function useSheetHitPointsSync() {
  const toast = useToast();

  /** Хиты, ждущие записи: `sheetId → лист и его хиты`. */
  const pending = new Map<string, PendingHitPoints>();

  let isSaving = false;

  /**
   * Записывает хиты в свой лист: сохранение целиком, поэтому документ берётся
   * свежим, а текущие хиты зажимаются его итоговым максимумом — с эффектами
   * и предметами, а не записанным `health.max`.
   * @param sheetId Идентификатор листа персонажа.
   * @param hitPoints Текущие и временные хиты из трекера.
   */
  async function saveOwn(
    sheetId: string,
    hitPoints: HitPointsState,
  ): Promise<void> {
    const { data, version } = await fetchCharacterSheet(sheetId);

    // Версия — от только что прочитанного документа: игрок успел поправить
    // лист между чтением и записью — сервер ответит конфликтом, а не затрёт
    // правку. Открытому листу новую версию не передаём: его автосохранение
    // получит конфликт и подгрузит лист уже с этими хитами.
    await updateCharacterSheet(
      sheetId,
      {
        ...data,
        health: applyTrackerHitPointsToHealth(data, hitPoints),
      },
      version,
    );
  }

  /**
   * Записывает хиты одного листа. Ошибку показываем тостом: молчаливый отказ
   * означал бы, что игрок в своём листе урона не увидит и не узнает об этом.
   * @param entry Лист и его хиты из очереди.
   */
  async function save(entry: PendingHitPoints): Promise<void> {
    const { link, hitPoints } = entry;

    try {
      if (link.source === 'own') {
        await saveOwn(link.sheetId, hitPoints);

        return;
      }

      // Документа чужого листа у мастера на руках нет, поэтому сверху хиты
      // ограничивает максимум участника в трекере (он итоговый, из листа).
      if (link.savedId) {
        await updateSavedCharacterSheetHitPoints(link.savedId, hitPoints);
      }
    } catch (error) {
      toast.add({
        title: SHEET_HIT_POINTS_SYNC_ERROR_TITLE,
        description: getSheetErrorMessage(error),
        color: 'error',
        icon: 'tabler:alert-triangle',
      });
    }
  }

  /** Записывает накопленные хиты — по одному листу за раз. */
  async function flush(): Promise<void> {
    if (isSaving) {
      return;
    }

    isSaving = true;

    try {
      // Пока идёт запись, в очередь могли лечь новые значения — цикл забирает
      // и их, поэтому последний клик не останется несохранённым.
      while (pending.size) {
        const batch = [...pending.values()];

        pending.clear();

        for (const entry of batch) {
          await save(entry);
        }
      }
    } finally {
      isSaving = false;
    }
  }

  const flushSoon = useDebounceFn(flush, SHEET_HIT_POINTS_SYNC_DELAY);

  // Дебаунс не должен съедать последний урон: мастер отмечает «−5» и тут же
  // уходит на статблок или прячет вкладку — дописываем накопленное сразу, не
  // дожидаясь паузы. Совсем закрытую вкладку так не спасти: браузер обрывает
  // запрос, и хиты доедут со следующей правкой.
  const visibility = useDocumentVisibility();

  watch(visibility, (state) => {
    if (state === 'hidden') {
      void flush();
    }
  });

  onScopeDispose(() => {
    void flush();
  });

  /**
   * Ставит хиты листа в очередь записи (последнее значение вытесняет прежнее).
   * @param link Привязка участника к листу персонажа.
   * @param hitPoints Текущие и временные хиты из трекера.
   */
  function syncHitPoints(
    link: ParticipantSheetLink,
    hitPoints: HitPointsState,
  ): void {
    pending.set(link.sheetId, { link, hitPoints });

    void flushSoon();
  }

  return { syncHitPoints };
}
