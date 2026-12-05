<script setup lang="ts">
  import { VttgDocsToc } from '~vttg-docs/ui';
  import {
    getVttgFaqHeadings,
    VTTG_FAQ_EXTERNAL_LINK_REL,
    VTTG_FAQ_EXTERNAL_LINK_TARGET,
    VTTG_FAQ_GROUPS,
    VTTG_FAQ_INTRO,
    VTTG_FAQ_PAGE,
    VTTG_FAQ_SEO,
    VTTG_FAQ_SUPPORT_LABEL,
    VTTG_LANDING_PATH,
    VTTG_SUPPORT_LINK,
  } from '~vttg/model';
  import { VttgFaqGroupSection } from '~vttg/ui';

  /**
   * Частые вопросы о виртуальном столе: разделы с вопросами-аккордеоном и
   * оглавление по разделам справа.
   */
  useSeoMeta({
    title: VTTG_FAQ_SEO.title,
    description: VTTG_FAQ_SEO.description,
  });

  const headings = getVttgFaqHeadings(VTTG_FAQ_GROUPS);
</script>

<template>
  <NuxtLayout
    name="detail"
    wide
    :title="VTTG_FAQ_PAGE.title"
    :subtitle="VTTG_FAQ_PAGE.subtitle"
    :back-to="VTTG_LANDING_PATH"
  >
    <div class="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_14rem]">
      <div class="flex min-w-0 flex-col gap-8">
        <div class="flex flex-col gap-3">
          <p class="text-sm leading-6 text-toned">
            {{ VTTG_FAQ_INTRO }}
          </p>

          <div v-if="VTTG_SUPPORT_LINK">
            <UButton
              :to="VTTG_SUPPORT_LINK.url"
              :icon="VTTG_SUPPORT_LINK.icon"
              :label="VTTG_FAQ_SUPPORT_LABEL"
              :target="VTTG_FAQ_EXTERNAL_LINK_TARGET"
              :rel="VTTG_FAQ_EXTERNAL_LINK_REL"
              color="neutral"
              variant="subtle"
              size="sm"
            />
          </div>
        </div>

        <VttgFaqGroupSection
          v-for="group in VTTG_FAQ_GROUPS"
          :key="group.id"
          :group
        />
      </div>

      <aside class="hidden xl:block">
        <div class="sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <VttgDocsToc :headings />
        </div>
      </aside>
    </div>
  </NuxtLayout>
</template>
