<script setup lang="ts">
  import type { CatalogModule } from '../../model';

  import { useVttgGameSystems } from '../../composables';
  import {
    CARD_VERSION_PREFIX,
    CATALOG_DATE_FORMAT,
    CATALOG_UPDATED_PREFIX,
    getCatalogModuleAuthorLabel,
    getCatalogModuleLinks,
    getModuleIcon,
  } from '../../model';

  /**
   * Модуль открытого каталога VTTG: что за модуль, чей, под какие системы и
   * где его взять.
   */
  const { module } = defineProps<{
    module: CatalogModule;
  }>();

  const { format } = useDayjs();
  const { getSystemNames } = useVttgGameSystems();

  const icon = computed(() => getModuleIcon(module.icon));

  const version = computed(() => `${CARD_VERSION_PREFIX}${module.version}`);

  const author = computed(() => getCatalogModuleAuthorLabel(module));

  const systemNames = computed(() => getSystemNames(module.systemIds));

  const links = computed(() => getCatalogModuleLinks(module));

  const updatedAt = computed(
    () =>
      `${CATALOG_UPDATED_PREFIX} ${format(module.updatedAt, CATALOG_DATE_FORMAT)}`,
  );
</script>

<template>
  <UCard
    variant="subtle"
    :ui="{ root: 'flex h-full flex-col', body: 'flex flex-1 flex-col gap-3' }"
  >
    <div class="flex min-w-0 items-start gap-3">
      <UIcon
        :name="icon"
        class="size-8 shrink-0 text-primary"
      />

      <div class="min-w-0">
        <h2 class="text-base font-semibold break-words text-highlighted">
          {{ module.name }}
        </h2>

        <div class="flex flex-wrap items-center gap-x-2 text-xs text-muted">
          <span>{{ version }}</span>

          <span v-if="author">{{ author }}</span>
        </div>
      </div>
    </div>

    <p
      v-if="module.description"
      class="text-sm whitespace-pre-line text-default"
    >
      {{ module.description }}
    </p>

    <div class="flex flex-wrap gap-1">
      <UBadge
        v-for="systemName in systemNames"
        :key="systemName"
        color="neutral"
        variant="outline"
        size="md"
      >
        {{ systemName }}
      </UBadge>
    </div>

    <div class="mt-auto flex flex-wrap items-end justify-between gap-2 pt-1">
      <div class="flex flex-wrap gap-x-4 gap-y-1">
        <ULink
          v-for="link in links"
          :key="link.label"
          :to="link.to"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 text-sm"
        >
          <UIcon :name="link.icon" />

          {{ link.label }}
        </ULink>
      </div>

      <span class="text-xs text-dimmed">{{ updatedAt }}</span>
    </div>
  </UCard>
</template>
