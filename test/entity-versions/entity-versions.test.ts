import { describe, expect, it } from 'vitest';

import {
  getVersionedEntity,
  getVersionLabel,
  getVersionTooltip,
  parseEntityEditUrl,
} from '~ui/entity-versions';
import {
  isVersionedWorkshopSection,
  withWorkshopCopyBaseUrl,
} from '~workshop/copy/model';

describe('parseEntityEditUrl', () => {
  it('разбирает адрес редактирования на раздел и запись', () => {
    expect(parseEntityEditUrl('/workshop/magic-items/bag-of-holding')).toEqual({
      section: 'magic-items',
      url: 'bag-of-holding',
    });
  });

  it('страница создания и чужие адреса записью не считаются', () => {
    expect(parseEntityEditUrl('/workshop/classes/create')).toBeUndefined();
    expect(parseEntityEditUrl('/admin/articles/news')).toBeUndefined();
  });
});

describe('getVersionedEntity', () => {
  it('отдаёт запись раздела с версиями', () => {
    expect(getVersionedEntity('/workshop/classes/paladin-phb')).toEqual({
      section: 'classes',
      url: 'paladin-phb',
    });
  });

  it('у источников и пустого адреса версий нет', () => {
    expect(getVersionedEntity('/workshop/sources/phb')).toBeUndefined();
    expect(getVersionedEntity(undefined)).toBeUndefined();
  });
});

describe('подписи версии', () => {
  const version = {
    url: 'paladin-wow',
    name: { rus: 'Паладин' },
    source: { name: { rus: 'World of Warcraft', label: 'WoW' }, group: {} },
    base: false,
  };

  it('бейдж подписан меткой источника, без источника — названием', () => {
    expect(getVersionLabel(version)).toBe('WoW');
    expect(getVersionLabel({ ...version, source: undefined })).toBe('Паладин');
  });

  it('у основы подсказка с пометкой', () => {
    expect(getVersionTooltip(version)).toBe('Паладин — World of Warcraft');

    expect(getVersionTooltip({ ...version, base: true })).toBe(
      'Паладин — World of Warcraft · основа',
    );
  });
});

describe('основа копии', () => {
  it('версии бывают только у разделов каталога', () => {
    expect(isVersionedWorkshopSection('/api/v2/classes')).toBe(true);
    expect(isVersionedWorkshopSection('/api/v2/magic-items')).toBe(true);
    expect(isVersionedWorkshopSection('/api/v2/source')).toBe(false);
  });

  it('копия становится версией исходной записи', () => {
    expect(withWorkshopCopyBaseUrl({ name: 'x' }, 'paladin-phb')).toEqual({
      name: 'x',
      baseUrl: 'paladin-phb',
    });
  });

  it('копия версии ссылается на её основу, а не на саму версию', () => {
    expect(
      withWorkshopCopyBaseUrl({ baseUrl: 'paladin-phb' }, 'paladin-wow'),
    ).toEqual({ baseUrl: 'paladin-phb' });
  });
});
