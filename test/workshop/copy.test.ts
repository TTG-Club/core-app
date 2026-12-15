import { describe, expect, it } from 'vitest';

import {
  getWorkshopCopyUrl,
  omitWorkshopCopyFields,
  readWorkshopCopySource,
} from '~workshop/copy/model';

describe('getWorkshopCopyUrl', () => {
  it('ведёт на создание в том же разделе с исходной записью в адресе', () => {
    expect(getWorkshopCopyUrl('/workshop/classes/paladin-phb')).toBe(
      '/workshop/classes/create?from=paladin-phb',
    );

    expect(getWorkshopCopyUrl('/workshop/magic-items/bag-of-holding')).toBe(
      '/workshop/magic-items/create?from=bag-of-holding',
    );
  });

  it('вне разделов мастерской копировать нечем', () => {
    expect(getWorkshopCopyUrl('/admin/articles/news')).toBeUndefined();
    expect(getWorkshopCopyUrl('/workshop/classes')).toBeUndefined();
    expect(getWorkshopCopyUrl('/workshop/classes/create')).toBeUndefined();
  });
});

describe('readWorkshopCopySource', () => {
  it('отдаёт url исходной записи', () => {
    expect(readWorkshopCopySource({ from: 'paladin-phb' })).toBe('paladin-phb');
  });

  it('пустой, повторённый или отсутствующий параметр не считается', () => {
    expect(readWorkshopCopySource({})).toBeUndefined();
    expect(readWorkshopCopySource({ from: '' })).toBeUndefined();
    expect(readWorkshopCopySource({ from: null })).toBeUndefined();
    expect(readWorkshopCopySource({ from: ['a', 'b'] })).toBeUndefined();
  });
});

describe('omitWorkshopCopyFields', () => {
  const paladin = {
    url: 'paladin-phb',
    name: { rus: 'Паладин', eng: 'Paladin', alt: [] },
    source: { url: 'phb', page: 109 },
    srdVersion: '5.2',
    image: '/paladin.webp',
    imageFrame: { x: 0 },
    gallery: ['/paladin-2.webp'],
    hitDice: 'D10',
    features: [{ name: 'Наложение рук', level: 1 }],
  };

  it('копия забирает содержание, но не адрес, источник и картинки', () => {
    expect(omitWorkshopCopyFields(paladin)).toEqual({
      name: paladin.name,
      hitDice: 'D10',
      features: paladin.features,
    });
  });

  it('раздел может исключить свои поля', () => {
    expect(
      omitWorkshopCopyFields({ url: 'phb', acronym: 'PHB', description: 'x' }, [
        'acronym',
      ]),
    ).toEqual({ description: 'x' });
  });
});
