<script setup lang="ts">
  import type { VttgFaqGroup } from '../model';

  import {
    getVttgFaqLinkButtons,
    VTTG_FAQ_REQUIREMENT_COLUMNS,
  } from '../model';

  /**
   * Раздел страницы частых вопросов: заголовок с якорем для оглавления и
   * вопросы-аккордеон. Ответы остаются в разметке и в свёрнутом виде — их видят
   * поиск и поиск по странице в браузере.
   */
  const { group } = defineProps<{
    group: VttgFaqGroup;
  }>();

  /** Вопросы с готовыми кнопками ссылок под ответом. */
  const accordionItems = computed(() =>
    group.entries.map((faqEntry) => ({
      ...faqEntry,
      linkButtons: getVttgFaqLinkButtons(faqEntry.links ?? []),
    })),
  );

  const route = useRoute();

  /** Раскрытые вопросы. Вопрос из якоря в адресе раскрыт сразу, ещё на сервере. */
  const openedValues = ref<string[]>(
    getHashEntryValue(route.hash) ? [route.hash.slice(1)] : [],
  );

  /*
   * При переходе с другой страницы раздел монтируется посреди смены страниц —
   * прокрутка дожидается её конца.
   */
  if (import.meta.client) {
    onBeforeUnmount(
      useNuxtApp().hooks.hookOnce('page:finish', scrollToHashEntry),
    );
  }

  onMounted(scrollToHashEntry);

  watch(
    () => route.hash,
    (hash) => {
      const entryValue = getHashEntryValue(hash);

      if (!entryValue) {
        return;
      }

      if (!openedValues.value.includes(entryValue)) {
        openedValues.value = [...openedValues.value, entryValue];
      }

      nextTick(scrollToHashEntry);
    },
  );

  /** Значение вопроса этого раздела, на который указывает якорь, если есть. */
  function getHashEntryValue(hash: string): string | undefined {
    const value = hash.slice(1);

    return group.entries.some((faqEntry) => faqEntry.value === value)
      ? value
      : undefined;
  }

  /** Прокрутка к вопросу из якоря: роутер к якорям не прокручивает. */
  function scrollToHashEntry() {
    const entryValue = getHashEntryValue(route.hash);

    if (!entryValue) {
      return;
    }

    document.getElementById(entryValue)?.scrollIntoView({ block: 'start' });
  }
</script>

<template>
  <section class="flex scroll-mt-24 flex-col gap-3">
    <h2
      :id="group.id"
      class="flex items-center gap-2 text-xl font-semibold text-highlighted"
    >
      <UIcon
        :name="group.icon"
        class="size-6 shrink-0 text-primary"
      />

      {{ group.title }}
    </h2>

    <UAccordion
      v-model="openedValues"
      type="multiple"
      :items="accordionItems"
      :unmount-on-hide="false"
      :ui="{
        item: 'border-default',
        trigger: 'py-4 text-base font-medium text-highlighted cursor-pointer',
        body: 'flex flex-col gap-3 pb-4 text-sm leading-6 text-toned',
      }"
    >
      <template #default="{ item }">
        <span
          :id="item.value"
          class="scroll-mt-24"
        >
          {{ item.label }}
        </span>
      </template>

      <template #body="{ item }">
        <p
          v-for="paragraph in item.paragraphs"
          :key="paragraph"
        >
          {{ paragraph }}
        </p>

        <div
          v-for="requirementTable in item.requirementTables"
          :key="requirementTable.title"
          class="flex flex-col gap-2"
        >
          <h3 class="text-sm font-semibold text-highlighted">
            {{ requirementTable.title }}
          </h3>

          <!-- На узком экране таблица прокручивается вбок, текст не сжимается. -->
          <div class="overflow-x-auto rounded-md border border-default">
            <table class="w-full min-w-xl table-fixed text-left text-sm">
              <thead class="bg-elevated text-highlighted">
                <tr>
                  <th class="w-28 px-3 py-2 font-medium">
                    {{ VTTG_FAQ_REQUIREMENT_COLUMNS.label }}
                  </th>

                  <th class="px-3 py-2 font-medium">
                    {{ VTTG_FAQ_REQUIREMENT_COLUMNS.minimum }}
                  </th>

                  <th class="px-3 py-2 font-medium">
                    {{ VTTG_FAQ_REQUIREMENT_COLUMNS.recommended }}
                  </th>
                </tr>
              </thead>

              <tbody class="divide-y divide-default">
                <tr
                  v-for="requirementRow in requirementTable.rows"
                  :key="requirementRow.label"
                >
                  <th
                    scope="row"
                    class="px-3 py-2 align-top font-medium text-highlighted"
                  >
                    {{ requirementRow.label }}
                  </th>

                  <td class="px-3 py-2 align-top">
                    {{ requirementRow.minimum }}
                  </td>

                  <td class="px-3 py-2 align-top">
                    {{ requirementRow.recommended }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <ul
          v-if="item.points"
          class="flex list-disc flex-col gap-1 pl-5"
        >
          <li
            v-for="point in item.points"
            :key="point"
          >
            {{ point }}
          </li>
        </ul>

        <div
          v-if="item.linkButtons.length"
          class="flex flex-wrap gap-2"
        >
          <UButton
            v-for="linkButton in item.linkButtons"
            :key="linkButton.to"
            v-bind="linkButton"
          />
        </div>
      </template>
    </UAccordion>
  </section>
</template>
