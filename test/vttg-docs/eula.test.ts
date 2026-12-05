import { describe, expect, it } from 'vitest';

import { splitVttgEulaTitle } from '#server/domain/vttg-docs/utils';
import { getVttgEulaChannels, getVttgEulaRoute } from '#shared/utils';
import { getVttgEulaDataKey } from '~vttg-docs/model';

const FALLBACK_TITLE = 'Лицензионное соглашение VTTG';

describe('заголовок лицензионного соглашения VTTG', () => {
  it('заголовок первой строки становится названием и уходит из текста', () => {
    expect(
      splitVttgEulaTitle('# Соглашение\n\n**Версия соглашения:** 1.0\n'),
    ).toEqual({
      title: 'Соглашение',
      body: '\n**Версия соглашения:** 1.0\n',
    });
  });

  it('пустые строки и пробелы перед заголовком не мешают', () => {
    expect(splitVttgEulaTitle('\n\n# Соглашение  \nТекст').title).toBe(
      'Соглашение',
    );
  });

  it('без заголовка первого уровня — название по умолчанию и текст целиком', () => {
    const markdown = '## Раздел\nТекст';

    expect(splitVttgEulaTitle(markdown)).toEqual({
      title: FALLBACK_TITLE,
      body: markdown,
    });
  });

  it('пустой заголовок не считается названием', () => {
    expect(splitVttgEulaTitle('# \nТекст').title).toBe(FALLBACK_TITLE);
  });
});

describe('каналы лицензионного соглашения VTTG', () => {
  it('релиз открыт и тем, кому доки закрыты', () => {
    expect(getVttgEulaChannels([])).toEqual(['release']);
  });

  it('канал разработки — только тем, кому открыты его доки', () => {
    expect(getVttgEulaChannels(['dev'])).toEqual(['release', 'dev']);
    expect(getVttgEulaChannels(['release', 'dev'])).toEqual(['release', 'dev']);
  });
});

describe('адрес и ключ данных соглашения VTTG', () => {
  it('у релиза адрес без канала, у dev — с каналом', () => {
    expect(getVttgEulaRoute('release')).toEqual({
      path: '/vttg/eula',
      query: {},
    });

    expect(getVttgEulaRoute('dev')).toEqual({
      path: '/vttg/eula',
      query: { channel: 'dev' },
    });
  });

  it('у каждого канала свой ключ данных', () => {
    expect(getVttgEulaDataKey('release')).not.toBe(getVttgEulaDataKey('dev'));
  });
});
