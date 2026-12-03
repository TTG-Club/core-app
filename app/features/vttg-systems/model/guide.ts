import type { VttgGuideStep } from '~vttg/model';

/** Заголовок панели с инструкцией. */
export const VTTG_SYSTEMS_GUIDE_LABEL = 'Как подготовить систему';

export const VTTG_SYSTEMS_GUIDE_ICON = 'tabler:list-check';

/** Пример манифеста: обязательные поля реестра и самые частые необязательные. */
const MANIFEST_EXAMPLE = `{
  "id": "dnd5e",
  "name": "D&D 5e",
  "version": "1.0.0",
  "description": "Пятая редакция D&D по материалам TTG Club",
  "authors": [{ "name": "TTG Club", "url": "https://ttg.club" }],
  "compatibility": { "minimum": "0.9.602", "verified": "0.9.602" },
  "manifest": "https://github.com/<владелец>/<репозиторий>/releases/latest/download/system.json",
  "download": "https://github.com/<владелец>/<репозиторий>/releases/download/v1.0.0/dnd5e.zip"
}`;

/**
 * Шаги подготовки системы. Требования — те, что проверяет реестр при подаче
 * (`ManifestParser`, `UrlPolicy` в vttg-system-registry), и контракт VTTG
 * (`docs/SYSTEMS.md`).
 */
export const VTTG_SYSTEMS_GUIDE_STEPS: Array<VttgGuideStep> = [
  {
    title: 'Соберите манифест system.json',
    paragraphs: [
      'Обязательные поля: id, name, version и download. Поле id — строчные латинские буквы, цифры, «-» и «_», до 64 символов; оно же имя папки системы на сервере VTTG, менять его потом нельзя. Поле version — семантическая версия, например 1.0.0. Поле download — https-ссылка на архив этой версии.',
      'Нужно описание: поле description в манифесте или описание в заявке. Поле compatibility задаёт версии VTTG — по нему каталог отдаёт систему только подходящим версиям.',
    ],
    codes: [{ caption: 'system.json', content: MANIFEST_EXAMPLE }],
  },
  {
    title: 'Выложите систему в открытый репозиторий',
    paragraphs: [
      'Подходят GitHub и GitLab. Манифест, архив из download и ссылка из manifest должны лежать в одном репозитории и открываться без входа в аккаунт. Удобно выкладывать их ассетами релиза: ссылка …/releases/latest/download/system.json всегда ведёт на последнюю версию.',
      'Чтобы выпустить обновление, выложите новый релиз — повторно одобрять не нужно. Реестр сам перечитывает манифест примерно раз в 15 минут, а VTTG сразу берёт свежий system.json по ссылке. Обновить реестр сразу можно кнопкой «Перечитать манифест» у заявки.',
    ],
  },
  {
    title: 'Подайте заявку и одобрите её',
    paragraphs: [
      'Нажмите «Добавить систему» и вставьте ссылку на system.json. Сервис сразу скачает и проверит манифест: если что-то не так, покажет причину.',
      'Заявка встанет в список «На рассмотрении». Откройте её, проверьте манифест и нажмите «Одобрить» — система появится в каталоге, откуда её ставит VTTG.',
    ],
    warning:
      'После первого одобрения ссылка на system.json фиксируется. Чтобы сменить её, подайте новую заявку на ту же систему — после одобрения она заменит прежнюю.',
  },
];
