<script setup lang="ts">
  import type { ButtonProps } from '@nuxt/ui';

  import type { VttgDocsChannel } from '#shared/consts';
  import type { VttgDocsRoute } from '#shared/types';

  import { getVttgDocsIndexRoute } from '#shared/utils';

  import {
    VTTG_DOCS_CHANNEL_ICONS,
    VTTG_DOCS_CHANNEL_LABELS,
    VTTG_DOCS_CHANNEL_SWITCH_MIN_COUNT,
  } from '../model';

  /**
   * Переключатель канала. Показывается только тем, кому открыт не один канал.
   * По умолчанию ведёт на оглавление: страницы в каналах могут не совпадать.
   */
  const {
    channels,
    channel,
    getRoute = getVttgDocsIndexRoute,
  } = defineProps<{
    channels: VttgDocsChannel[];
    channel: VttgDocsChannel;
    /** Куда ведёт кнопка канала; у соглашения — на него же в другом канале. */
    getRoute?: (buttonChannel: VttgDocsChannel) => VttgDocsRoute;
  }>();

  /**
   * Вид кнопки: текущий канал выделен.
   *
   * @param buttonChannel канал кнопки
   */
  function getVariant(buttonChannel: VttgDocsChannel): ButtonProps['variant'] {
    return buttonChannel === channel ? 'solid' : 'subtle';
  }

  const channelButtons = computed(() =>
    channels.map((buttonChannel) => ({
      channel: buttonChannel,
      label: VTTG_DOCS_CHANNEL_LABELS[buttonChannel],
      icon: VTTG_DOCS_CHANNEL_ICONS[buttonChannel],
      to: getRoute(buttonChannel),
      variant: getVariant(buttonChannel),
    })),
  );

  const isSwitchShown = computed(
    () => channels.length >= VTTG_DOCS_CHANNEL_SWITCH_MIN_COUNT,
  );
</script>

<template>
  <UFieldGroup
    v-if="isSwitchShown"
    size="sm"
  >
    <UButton
      v-for="button in channelButtons"
      :key="button.channel"
      color="neutral"
      :variant="button.variant"
      :icon="button.icon"
      :label="button.label"
      :to="button.to"
    />
  </UFieldGroup>
</template>
