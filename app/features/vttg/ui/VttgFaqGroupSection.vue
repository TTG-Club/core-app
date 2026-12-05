<script setup lang="ts">
  import type { VttgFaqGroup } from '../model';

  import { getVttgFaqLinkButtons } from '../model';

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
      type="multiple"
      :items="accordionItems"
      :unmount-on-hide="false"
      :ui="{
        item: 'border-default',
        trigger: 'py-4 text-base font-medium text-highlighted cursor-pointer',
        body: 'flex flex-col gap-3 pb-4 text-sm leading-6 text-toned',
      }"
    >
      <template #body="{ item }">
        <p
          v-for="paragraph in item.paragraphs"
          :key="paragraph"
        >
          {{ paragraph }}
        </p>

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
