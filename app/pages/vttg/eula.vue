<script setup lang="ts">
  import { getVttgEulaRoute, isVttgDocsDevChannel } from '#shared/utils';
  import { UiResult } from '~ui/result';
  import { useVttgDocsChannel } from '~vttg-docs/composables';
  import {
    fetchVttgEula,
    getVttgDocsLoadFailure,
    getVttgEulaDataKey,
    VTTG_DOCS_DEV_NOTICE_ICON,
    VTTG_DOCS_PRIVATE_ROBOTS,
    VTTG_DOCS_SKELETON_COUNT,
    VTTG_EULA_DESCRIPTION,
    VTTG_EULA_DEV_NOTICE,
    VTTG_EULA_EMPTY_DESCRIPTION,
    VTTG_EULA_EMPTY_TITLE,
    VTTG_EULA_MENU_LABEL,
    VTTG_EULA_SUBTITLE,
  } from '~vttg-docs/model';
  import {
    VttgDocsArticle,
    VttgDocsChannelSwitch,
    VttgDocsLoadResult,
    VttgDocsToc,
  } from '~vttg-docs/ui';

  /**
   * Лицензионное соглашение VTTG. Текст — тот же `docs/EULA.md`, что панель
   * приложения просит принять при первом запуске: сборка VTTG выкладывает его
   * в канал обновлений, сайт читает оттуда. Новая редакция появляется здесь
   * сама, без деплоя сайта.
   */
  const requestFetch = useRequestFetch();
  const channel = useVttgDocsChannel();

  const {
    data: eulaResponse,
    status,
    error,
    refresh,
  } = await useAsyncData(
    () => getVttgEulaDataKey(channel.value),
    () => fetchVttgEula(requestFetch, channel.value),
  );

  const eula = computed(() => eulaResponse.value?.eula ?? null);
  const channels = computed(() => eulaResponse.value?.channels ?? []);
  const isLoading = computed(() => status.value === 'pending');
  const isDevChannel = computed(() => isVttgDocsDevChannel(channel.value));

  const failure = computed(() =>
    error.value ? getVttgDocsLoadFailure(error.value) : null,
  );

  /** Подсказку про dev-канал не показываем поверх заглушки «нет доступа». */
  const isDevNoticeShown = computed(() => isDevChannel.value && !failure.value);

  const title = computed(() => eula.value?.title ?? VTTG_EULA_MENU_LABEL);

  useSeoMeta({
    title,
    description: VTTG_EULA_DESCRIPTION,
    robots: () => (isDevChannel.value ? VTTG_DOCS_PRIVATE_ROBOTS : undefined),
  });
</script>

<template>
  <NuxtLayout
    name="detail"
    wide
    :title
    :subtitle="VTTG_EULA_SUBTITLE"
  >
    <template #actions>
      <VttgDocsChannelSwitch
        :channels
        :channel
        :get-route="getVttgEulaRoute"
      />
    </template>

    <div class="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_14rem]">
      <div class="flex min-w-0 flex-col gap-4">
        <UAlert
          v-if="isDevNoticeShown"
          color="warning"
          variant="subtle"
          :icon="VTTG_DOCS_DEV_NOTICE_ICON"
          :description="VTTG_EULA_DEV_NOTICE"
        />

        <div
          v-if="isLoading"
          class="flex flex-col gap-3"
        >
          <USkeleton
            v-for="skeleton in VTTG_DOCS_SKELETON_COUNT"
            :key="skeleton"
            class="h-5 w-full"
          />
        </div>

        <VttgDocsLoadResult
          v-else-if="failure"
          :failure
          @retry="refresh()"
        />

        <UiResult
          v-else-if="!eula"
          status="info"
          :title="VTTG_EULA_EMPTY_TITLE"
          :sub-title="VTTG_EULA_EMPTY_DESCRIPTION"
        />

        <VttgDocsArticle
          v-else
          :html="eula.html"
        />
      </div>

      <aside class="hidden xl:block">
        <div class="sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <VttgDocsToc
            v-if="eula"
            :headings="eula.headings"
          />
        </div>
      </aside>
    </div>
  </NuxtLayout>
</template>
