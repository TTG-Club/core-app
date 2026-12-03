<script setup lang="ts">
  import type { CatalogModule, CatalogSortOrder } from '~vttg-modules/model';

  import { UiResult } from '~ui/result';
  import { VttgCatalogModuleCard } from '~vttg-modules/catalog';
  import { useVttgGameSystems } from '~vttg-modules/composables';
  import {
    CATALOG_DEFAULT_SORT_ORDER,
    CATALOG_DESCRIPTION,
    CATALOG_EMPTY_DESCRIPTION,
    CATALOG_EMPTY_TITLE,
    CATALOG_LOAD_ERROR_TITLE,
    CATALOG_NOT_FOUND_DESCRIPTION,
    CATALOG_NOT_FOUND_TITLE,
    CATALOG_SEARCH_ICON,
    CATALOG_SEARCH_PLACEHOLDER,
    CATALOG_SEO_DESCRIPTION,
    CATALOG_SKELETON_COUNT,
    CATALOG_SORT_ICON,
    CATALOG_SORT_ITEMS,
    CATALOG_SUBMIT_LABEL,
    CATALOG_SUBTITLE,
    CATALOG_SYSTEMS_PLACEHOLDER,
    CATALOG_TITLE,
    fetchCatalogModules,
    filterCatalogModules,
    getCatalogCountLabel,
    getVttgModulesErrorMessage,
    RETRY_LABEL,
    SUBMIT_ICON,
    VTTG_MODULES_CATALOG_ASYNC_KEY,
    VTTG_MODULES_ROUTE,
  } from '~vttg-modules/model';
  import { VTTG_LANDING_PATH } from '~vttg/model';

  useSeoMeta({
    title: CATALOG_TITLE,
    description: CATALOG_SEO_DESCRIPTION,
  });

  const requestFetch = useRequestFetch();

  const {
    data: modules,
    status,
    error,
    refresh,
  } = await useAsyncData(
    VTTG_MODULES_CATALOG_ASYNC_KEY,
    () => fetchCatalogModules(requestFetch),
    { default: (): Array<CatalogModule> => [] },
  );

  const { systems } = useVttgGameSystems();

  const search = ref('');
  const selectedSystemIds = ref<Array<string>>([]);
  const sortOrder = ref<CatalogSortOrder>(CATALOG_DEFAULT_SORT_ORDER);

  const isLoading = computed(() => status.value === 'pending');

  const visibleModules = computed(() =>
    filterCatalogModules(modules.value, {
      query: search.value,
      systemIds: selectedSystemIds.value,
      sortOrder: sortOrder.value,
    }),
  );

  const isEmpty = computed(() => modules.value.length === 0);

  const isNothingFound = computed(() => visibleModules.value.length === 0);

  const countLabel = computed(() =>
    getCatalogCountLabel(visibleModules.value.length, modules.value.length),
  );

  const errorMessage = computed(() => getVttgModulesErrorMessage(error.value));

  /** Перечитывает каталог после ошибки. */
  async function retry(): Promise<void> {
    await refresh();
  }
</script>

<template>
  <NuxtLayout
    name="detail"
    :title="CATALOG_TITLE"
    :subtitle="CATALOG_SUBTITLE"
    :back-to="VTTG_LANDING_PATH"
  >
    <template #actions>
      <UButton
        size="md"
        :icon="SUBMIT_ICON"
        :to="VTTG_MODULES_ROUTE"
      >
        {{ CATALOG_SUBMIT_LABEL }}
      </UButton>
    </template>

    <template #default>
      <div class="flex min-w-0 flex-col gap-4">
        <p class="text-sm leading-6 text-toned">
          {{ CATALOG_DESCRIPTION }}
        </p>

        <template v-if="isLoading">
          <div class="grid gap-3 md:grid-cols-2">
            <USkeleton
              v-for="index in CATALOG_SKELETON_COUNT"
              :key="index"
              class="h-44 w-full"
            />
          </div>
        </template>

        <UiResult
          v-else-if="error"
          status="error"
          :title="CATALOG_LOAD_ERROR_TITLE"
          :sub-title="errorMessage"
        >
          <template #extra>
            <UButton @click.left.exact.prevent="retry">
              {{ RETRY_LABEL }}
            </UButton>
          </template>
        </UiResult>

        <UiResult
          v-else-if="isEmpty"
          status="info"
          :title="CATALOG_EMPTY_TITLE"
          :sub-title="CATALOG_EMPTY_DESCRIPTION"
        />

        <template v-else>
          <div class="flex flex-col gap-2 md:flex-row md:items-center">
            <UInput
              v-model="search"
              :icon="CATALOG_SEARCH_ICON"
              :placeholder="CATALOG_SEARCH_PLACEHOLDER"
              size="md"
              class="w-full md:flex-1"
            />

            <div class="flex gap-2">
              <USelectMenu
                v-model="selectedSystemIds"
                multiple
                value-key="id"
                label-key="name"
                :items="systems"
                :search-input="false"
                :placeholder="CATALOG_SYSTEMS_PLACEHOLDER"
                size="md"
                class="min-w-0 flex-1 md:w-52 md:flex-none"
              />

              <USelect
                v-model="sortOrder"
                :items="CATALOG_SORT_ITEMS"
                :icon="CATALOG_SORT_ICON"
                size="md"
                class="min-w-0 flex-1 md:w-56 md:flex-none"
              />
            </div>
          </div>

          <span class="text-sm text-muted">
            {{ countLabel }}
          </span>

          <UiResult
            v-if="isNothingFound"
            status="info"
            :title="CATALOG_NOT_FOUND_TITLE"
            :sub-title="CATALOG_NOT_FOUND_DESCRIPTION"
          />

          <div
            v-else
            class="grid gap-3 md:grid-cols-2"
          >
            <VttgCatalogModuleCard
              v-for="module in visibleModules"
              :key="module.id"
              :module
            />
          </div>
        </template>
      </div>
    </template>
  </NuxtLayout>
</template>
