<script setup lang="ts">
  import type { ClassLinkResponse } from '../../model';

  import { CLASS_AVAILABILITY_LABELS, getSubclassPath } from '../../model';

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
  }

  /**
   * Другие классы подкласса со ссылками на подкласс в контексте каждого из
   * них. Класс, от которого страница показана, не повторяется: он уже стоит
   * в кнопке «Класс» над таблицей.
   */
  const entries = computed<Array<AvailabilityEntry>>(() => {
    const currentUrl = contextUrl ?? availableFor[0]?.url;

    return availableFor
      .filter((classLink) => classLink.url !== currentUrl)
      .map((classLink) => ({
        url: classLink.url,
        label: classLink.name.rus,
        to: linksDisabled ? undefined : getSubclassPath(classLink.url, url),
      }));
  });
</script>

<template>
  <div
    v-if="entries.length"
    class="flex flex-wrap items-center gap-2 text-sm"
  >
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
          variant="outline"
          color="neutral"
        >
          {{ entry.label }}
        </UBadge>
      </ULink>

      <UBadge
        v-else
        variant="outline"
        color="neutral"
      >
        {{ entry.label }}
      </UBadge>
    </template>
  </div>
</template>
