<script setup lang="ts">
  import type { ItemKitEntry } from '~items/model';

  import {
    createEmptyKitEntry,
    ITEM_EDITOR_SECTIONS,
    ITEM_KIT_LABELS,
    MIN_ITEM_KIT_QUANTITY,
  } from '~items/model';
  import { EditorArrayControls } from '~ui/editor';
  import { SelectItem } from '~ui/select';

  /**
   * Набор и счётчик использований предмета.
   *
   * Позиции набора берутся только из раздела «Предметы»: наборы из книг
   * состоят из обычного снаряжения, а лист персонажа распаковывает их
   * каталожными предметами.
   */
  const contents = defineModel<Array<ItemKitEntry>>('contents', {
    required: true,
  });

  const uses = defineModel<number | null | undefined>('uses');

  /**
   * Снимок названия карточки — запасной вид, если карточку потом удалят.
   *
   * @param entry позиция набора.
   * @param refs выбранные карточки с их названиями.
   */
  function setEntryName(
    entry: ItemKitEntry,
    refs: Array<{ url: string; name: string }>,
  ): void {
    entry.name = refs[0]?.name;
  }

  /** Заводит первую позицию: у пустого списка строк с управлением ещё нет. */
  function addFirstEntry(): void {
    contents.value.push(createEmptyKitEntry());
  }
</script>

<template>
  <UCard variant="subtle">
    <template #header>
      <h2 class="truncate text-base text-highlighted">
        {{ ITEM_EDITOR_SECTIONS.kit }}
      </h2>
    </template>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-24">
      <UFormField
        class="md:col-span-8"
        :label="ITEM_KIT_LABELS.uses"
        :help="ITEM_KIT_LABELS.usesHint"
        name="uses"
      >
        <UInputNumber
          v-model="uses"
          :placeholder="ITEM_KIT_LABELS.usesPlaceholder"
          :min="MIN_ITEM_KIT_QUANTITY"
          class="w-full"
        />
      </UFormField>

      <div class="col-span-full">
        <p class="text-sm font-medium text-default">
          {{ ITEM_KIT_LABELS.contents }}
        </p>

        <p class="text-sm text-muted">
          {{ ITEM_KIT_LABELS.contentsHint }}
        </p>
      </div>

      <UForm
        v-for="(entry, index) in contents"
        :key="index"
        class="col-span-full grid grid-cols-1 gap-4 md:grid-cols-24"
        attach
        :state="entry"
      >
        <UFormField
          class="col-span-full md:col-span-9"
          :label="ITEM_KIT_LABELS.item"
          name="url"
        >
          <SelectItem
            v-model="entry.url"
            @select="setEntryName(entry, $event)"
          />
        </UFormField>

        <UFormField
          class="col-span-full md:col-span-4"
          :label="ITEM_KIT_LABELS.quantity"
          name="quantity"
        >
          <UInputNumber
            v-model="entry.quantity"
            :placeholder="ITEM_KIT_LABELS.quantityPlaceholder"
            :min="MIN_ITEM_KIT_QUANTITY"
          />
        </UFormField>

        <UFormField
          class="col-span-full md:col-span-7"
          :label="ITEM_KIT_LABELS.description"
          name="description"
        >
          <UInput
            v-model="entry.description"
            :placeholder="ITEM_KIT_LABELS.descriptionPlaceholder"
          />
        </UFormField>

        <EditorArrayControls
          v-model="contents"
          :item="entry"
          :empty-object="createEmptyKitEntry()"
          :index="index"
          cols="4"
          allow-remove-last
        />
      </UForm>

      <div
        v-if="!contents.length"
        class="col-span-full flex justify-center"
      >
        <UButton
          :label="ITEM_KIT_LABELS.addItem"
          @click.left.exact.prevent="addFirstEntry"
        />
      </div>
    </div>
  </UCard>
</template>
