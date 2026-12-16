<script setup lang="ts">
  import type { SourceResponse } from '~/shared/types';

  import type { EntityVersion } from './schema';

  import { GroupTag, SourceTag } from '../source-tag';
  import { ENTITY_VERSION_LABELS } from './constants';
  import { useEntityVersions } from './useEntityVersions';
  import {
    getVersionedEntity,
    getVersionLabel,
    getVersionTooltip,
  } from './utils';

  const {
    editUrl = undefined,
    source = undefined,
    linkVersions = false,
  } = defineProps<{
    /** Адрес редактирования открытой записи: по нему видны раздел и адрес. */
    editUrl?: string;
    /** Источник открытой записи: показывается, пока версия одна. */
    source?: SourceResponse;
    /**
     * Открывать другую версию ссылкой в новой вкладке, а не переключением на
     * месте: для дровера поверх чужой страницы, которому некуда переключаться.
     */
    linkVersions?: boolean;
  }>();

  const emit = defineEmits<{
    /** Открыть другую версию записи по её адресу. */
    (event: 'select', url: string): void;
  }>();

  const entity = computed(() => getVersionedEntity(editUrl));
  const versions = useEntityVersions(entity);

  /** Версии с признаком открытой: она бейджем, остальные — кнопками. */
  const versionTags = computed(() =>
    versions.value.map((version) => ({
      version,
      label: getVersionLabel(version),
      tooltip: getVersionTooltip(version),
      isCurrent: version.url === entity.value?.url,
      href: entity.value ? `/${entity.value.section}/${version.url}` : '',
    })),
  );

  /**
   * Открывает другую версию на месте: что это значит, решает шапка.
   *
   * @param version выбранная версия.
   */
  function selectVersion(version: EntityVersion): void {
    emit('select', version.url);
  }
</script>

<template>
  <div
    v-if="versionTags.length"
    class="flex flex-wrap justify-end gap-1"
  >
    <template
      v-for="tag in versionTags"
      :key="tag.version.url"
    >
      <UTooltip :text="tag.tooltip">
        <span class="flex rounded-sm bg-default">
          <UBadge
            v-if="tag.isCurrent"
            variant="solid"
            size="sm"
            :aria-label="`${ENTITY_VERSION_LABELS.current}: ${tag.tooltip}`"
          >
            {{ tag.label }}
          </UBadge>

          <UBadge
            v-else-if="linkVersions"
            as="a"
            :href="tag.href"
            target="_blank"
            variant="outline"
            color="neutral"
            size="sm"
            :aria-label="`${ENTITY_VERSION_LABELS.open}: ${tag.tooltip}`"
          >
            {{ tag.label }}
          </UBadge>

          <UBadge
            v-else
            as="button"
            type="button"
            variant="outline"
            color="neutral"
            size="sm"
            class="cursor-pointer"
            :aria-label="`${ENTITY_VERSION_LABELS.open}: ${tag.tooltip}`"
            @click.left.exact.prevent="selectVersion(tag.version)"
          >
            {{ tag.label }}
          </UBadge>
        </span>
      </UTooltip>
    </template>

    <span
      v-if="source?.group"
      class="flex rounded-sm bg-default"
    >
      <GroupTag :group="source.group" />
    </span>
  </div>

  <SourceTag
    v-else-if="source"
    :source
    show-tooltip
    show-group
  />
</template>
