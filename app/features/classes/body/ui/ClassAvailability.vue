<script setup lang="ts">
  import type { ClassLinkResponse } from '../../model';

  import {
    CLASS_AVAILABILITY_LABELS,
    getSubclassContextPath,
  } from '../../model';

  const {
    url,
    availableFor,
    contextUrl = undefined,
    linksDisabled = false,
  } = defineProps<{
    /** Адрес подкласса. */
    url: string;

    /** Классы, которым доступен подкласс: родительский первым. */
    availableFor: Array<ClassLinkResponse>;

    /** Класс, в контексте которого подкласс открыт сейчас. */
    contextUrl?: string;

    /**
     * Показывает классы без ссылок: в дровере и предпросмотре переход на
     * страницу увёл бы из них.
     */
    linksDisabled?: boolean;
  }>();

  interface AvailabilityEntry {
    url: string;
    label: string;
    to: string | undefined;
    variant: 'soft' | 'outline';
    color: 'primary' | 'neutral';
  }

  /** Классы подкласса со ссылками на подкласс в контексте каждого из них. */
  const entries = computed<Array<AvailabilityEntry>>(() => {
    const homeClassUrl = availableFor[0]?.url;

    const currentUrl = contextUrl ?? homeClassUrl;

    return availableFor.map((classLink) => {
      const isCurrent = classLink.url === currentUrl;

      return {
        url: classLink.url,
        label: classLink.name.rus,
        to: linksDisabled
          ? undefined
          : getSubclassContextPath(url, classLink.url, homeClassUrl),
        // Класс, от которого показана страница, выделен
        variant: isCurrent ? 'soft' : 'outline',
        color: isCurrent ? 'primary' : 'neutral',
      };
    });
  });
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 text-sm">
    <span class="text-secondary">
      {{ CLASS_AVAILABILITY_LABELS.availableFor }}
    </span>

    <template
      v-for="entry in entries"
      :key="entry.url"
    >
      <ULink
        v-if="entry.to"
        :to="entry.to"
      >
        <UBadge
          :variant="entry.variant"
          :color="entry.color"
        >
          {{ entry.label }}
        </UBadge>
      </ULink>

      <UBadge
        v-else
        :variant="entry.variant"
        :color="entry.color"
      >
        {{ entry.label }}
      </UBadge>
    </template>
  </div>
</template>
