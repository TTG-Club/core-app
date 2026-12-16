<script setup lang="ts">
  import type { Dayjs } from 'dayjs';
  import type { RouteLocationRaw } from 'vue-router';

  import type { SourceResponse } from '~/shared/types';

  import { EntityVersionTags } from '~ui/entity-versions';

  const {
    copyText = false,
    subtitle = undefined,
    source = undefined,
    dateTime = undefined,
    dateTimeFormat = 'LLL',
    backTo = undefined,
    editUrl = undefined,
    linkVersions = false,
  } = defineProps<{
    title: string | undefined;
    copyText?: boolean;
    subtitle?: string;
    dateTime?: string | number | Date | Dayjs | null;
    dateTimeFormat?: string;
    source?: SourceResponse;
    backTo?: RouteLocationRaw;
    /** Адрес редактирования записи: по нему грузятся её версии из других источников. */
    editUrl?: string;
    /** Открывать другую версию ссылкой в новой вкладке, а не на месте. */
    linkVersions?: boolean;
  }>();

  defineEmits<{
    /** Открыть другую версию записи по её адресу. */
    (event: 'select-version', url: string): void;
  }>();

  const { format } = useDayjs();
  const { copy } = useCopyAndShare();

  const formattedDateTime = computed(() => {
    if (!dateTime) {
      return undefined;
    }

    return format(dateTime, dateTimeFormat);
  });
</script>

<template>
  <div class="flex w-full flex-col gap-2">
    <div class="flex items-center gap-1">
      <UButton
        v-if="backTo"
        icon="tabler:arrow-left"
        variant="ghost"
        color="neutral"
        size="sm"
        square
        class="mr-1 -ml-2"
        @click.left.exact.prevent="navigateTo(backTo)"
      />

      <h2
        v-if="title"
        class="truncate text-lg text-(--ui-text-highlighted)"
        :class="{ 'cursor-pointer': copyText }"
        @click.left.exact.prevent="copy(title)"
      >
        {{ title }}
      </h2>

      <USkeleton
        v-else
        class="h-6 w-1/2"
      />

      <div
        v-if="$slots.actions"
        class="ml-auto flex shrink-0 gap-1"
      >
        <slot name="actions" />
      </div>
    </div>

    <div
      v-if="subtitle || formattedDateTime || source"
      class="flex items-center gap-1"
    >
      <span
        v-if="subtitle"
        class="truncate text-sm text-secondary"
        :class="{ 'cursor-pointer': copyText }"
        @click.left.exact.prevent="copy(subtitle)"
      >
        {{ subtitle }}
      </span>

      <div class="ml-auto flex shrink-0 gap-1">
        <span
          v-if="formattedDateTime"
          class="hidden text-sm text-secondary md:block"
        >
          {{ formattedDateTime }}
        </span>

        <EntityVersionTags
          :edit-url
          :source
          :link-versions
          @select="$emit('select-version', $event)"
        />
      </div>
    </div>
  </div>
</template>
