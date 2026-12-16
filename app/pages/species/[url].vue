<script setup lang="ts">
  import type { SpeciesDetailResponse } from '~species/model';

  import { SpeciesBody } from '~species/body';
  import { useLineagePaths } from '~species/composable';
  import { getSpeciesMarkdown } from '~species/model';
  import { PageActions } from '~ui/page';
  import { UiResult } from '~ui/result';

  const {
    params: { url },
  } = useRoute();

  const sectionPath = useSectionDetailRedirect('species');

  const {
    data: species,
    error,
    refresh,
  } = await useAsyncData(`species-${url}`, () =>
    $fetch<SpeciesDetailResponse>(`/api/v2/species/${url}`),
  );

  // Запись могла переехать на новый адрес: по прежнему сервис отдаёт её же
  useEntityUrlRedirect(() => species.value?.url);

  const markdown = useEntityMarkdown(species, getSpeciesMarkdown);

  /** Возврат к странице родительского вида. */
  const backTo = computed(() => {
    const parentUrl = species.value?.parent?.url ?? species.value?.species?.url;

    return parentUrl ? `/species/${parentUrl}` : undefined;
  });

  // Происхождение листает соседние происхождения своего вида, а не список
  const lineagePaths = await useLineagePaths(
    species.value?.parent?.url ?? species.value?.species?.url,
  );

  useSeoMeta({
    title: getSeoTitle,
    description: getSeoDescription,
    // ogImage: () => getSeoImageUrl(species.value?.image),
    author: () => (species.value ? species.value.source.name.rus : undefined),
    titleTemplate: '%s | Виды и происхождения D&D 5 2024',
  });

  function getSeoTitle() {
    if (!species.value) {
      return '';
    }

    return getSlicedString(species.value.name.rus, 26);
  }

  function getSeoDescription() {
    if (!species.value) {
      return '';
    }

    const parent = species.value.parent || species.value.species;

    const type = parent ? `происхождение вида ${parent.name.rus}` : 'вид';

    return getSlicedString(
      `${species.value.name.rus} [${species.value.name.eng}] — ${type} из D&D 5 (редакция 2024 года).`,
      160,
    );
  }

  const editUrl = computed(() => `/workshop/species/${url}`);
</script>

<template>
  <NuxtLayout
    id="species-base"
    name="detail"
    :edit-url="editUrl"
    :section-path="sectionPath"
    :swipe-paths="lineagePaths"
    :title="species?.name.rus"
    :subtitle="species?.name.eng"
    :source="species?.source"
    :date-time="species?.updatedAt"
    :back-to="backTo"
    copy-text
  >
    <template #actions>
      <PageActions
        :edit-url="editUrl"
        :close-url="{ name: 'species' }"
        :markdown
      />
    </template>

    <template #default>
      <div v-if="species">
        <SpeciesBody :species="species" />
      </div>

      <UiResult
        v-else
        :error
        status="error"
        title="Ошибка"
      >
        <template #extra>
          <UButton @click.left.exact.prevent="refresh()"> Обновить </UButton>

          <UButton
            variant="ghost"
            @click.left.exact.prevent="navigateTo('/species')"
          >
            Вернуться в список
          </UButton>
        </template>
      </UiResult>
    </template>
  </NuxtLayout>
</template>
