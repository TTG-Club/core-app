<script setup lang="ts">
  import type { ItemDetailResponse } from '~items/model';

  import { ItemBody } from '~items/body';
  import { getItemMarkdown } from '~items/model';
  import { PageActions } from '~ui/page';

  const route = useRoute();

  const sectionPath = useSectionDetailRedirect('items');

  const { data: item } = await useAsyncData(`item-${route.params.url}`, () =>
    $fetch<ItemDetailResponse>(`/api/v2/items/${route.params.url}`),
  );

  // Запись могла переехать на новый адрес: по прежнему сервис отдаёт её же
  useEntityUrlRedirect(() => item.value?.url);

  const markdown = useEntityMarkdown(item, getItemMarkdown);

  useSeoMeta({
    title: getSeoTitle,
    description: getSeoDescription,
    // ogImage: () => getSeoImageUrl(item.value?.image),
    author: () => (item.value ? item.value.source.name.rus : undefined),
    titleTemplate: '%s | Предметы D&D 5 2024',
  });

  function getSeoTitle() {
    if (!item.value) {
      return '';
    }

    return getSlicedString(item.value.name.rus, 36);
  }

  function getSeoDescription() {
    if (!item.value) {
      return '';
    }

    return getSlicedString(
      `${item.value.name.rus} [${item.value.name.eng}] — ${item.value.types.toLocaleLowerCase() || 'предмет снаряжения'} из D&D 5 (редакция 2024 года).`,
      160,
    );
  }

  const editUrl = computed(() => `/workshop/items/${route.params.url}`);
</script>

<template>
  <NuxtLayout
    name="detail"
    :edit-url="editUrl"
    :section-path="sectionPath"
    :title="item?.name.rus"
    :subtitle="item?.name.eng"
    :source="item?.source"
    :date-time="item?.updatedAt"
    copy-text
  >
    <template #actions>
      <PageActions
        :edit-url="editUrl"
        :close-url="{ name: 'items' }"
        :markdown
      />
    </template>

    <template #default>
      <ItemBody
        v-if="item"
        :item
      />

      <USkeleton
        v-else
        :title="false"
        :paragraph="{ rows: 4 }"
      />
    </template>
  </NuxtLayout>
</template>
