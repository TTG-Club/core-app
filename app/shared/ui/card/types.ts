/** Счётчики записей пользователя в разделе мастерской. */
export interface WorkshopCounters {
  /** Созданные пользователем и не удалённые записи. */
  created: number;
  moderation: number;
  draft: number;
}
