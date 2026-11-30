import { describe, expect, it } from 'vitest';

import { getVttgSystemsUpstreamPath } from '#server/utils/vttgSystemsProxy';

describe('переписывание пути в реестр игровых систем VTTG', () => {
  it('свой префикс сайта заменяется версией API сервиса', () => {
    expect(getVttgSystemsUpstreamPath('/api/vttg-systems/submissions/my')).toBe(
      '/api/v1/submissions/my',
    );
  });

  it('query-строка очереди модерации сохраняется', () => {
    expect(
      getVttgSystemsUpstreamPath(
        '/api/vttg-systems/moderation/submissions?status=PENDING&page=0&size=20',
      ),
    ).toBe('/api/v1/moderation/submissions?status=PENDING&page=0&size=20');
  });
});

describe('ограничение прокси реестра систем своим префиксом', () => {
  it('чужой и похожий по началу путь не обслуживаются', () => {
    expect(() =>
      getVttgSystemsUpstreamPath('/api/vttg-modules/submissions'),
    ).toThrow();

    expect(() =>
      getVttgSystemsUpstreamPath('/api/vttg-systems-secret/submissions'),
    ).toThrow();
  });

  it('выход за пределы префикса через .. не пропускается', () => {
    expect(() =>
      getVttgSystemsUpstreamPath('/api/vttg-systems/../auth/me'),
    ).toThrow();
  });
});
