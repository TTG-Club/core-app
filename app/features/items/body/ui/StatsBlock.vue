<script setup lang="ts">
  import type {
    ItemDetailResponse,
    ItemKitContentResponse,
  } from '~items/model';

  import { ULink } from '#components';
  import { formatItemKitNote } from '~items/model';

  defineProps<
    Pick<ItemDetailResponse, 'cost' | 'weight' | 'uses' | 'contents'>
  >();

  const { openPreview } = useCatalogPreview();

  /**
   * Позиция набора открывается дровером, как ссылки разметки: уход на
   * страницу ради одной строки терял бы место в карточке набора.
   *
   * @param entry позиция набора со ссылкой.
   */
  function handleOpen(entry: ItemKitContentResponse): void {
    if (entry.url) {
      openPreview('items', entry.url);
    }
  }
</script>

<template>
  <div :class="$style.stats">
    <div :class="$style.item">
      <span :class="$style.name">Стоимость:</span>

      <span>{{ cost }}</span>
    </div>

    <div :class="$style.item">
      <span :class="$style.name">Вес:</span>

      <span>{{ weight }}</span>
    </div>

    <div
      v-if="uses"
      :class="$style.item"
    >
      <span :class="$style.name">Использований:</span>

      <span>{{ uses }}</span>
    </div>

    <div
      v-if="contents?.length"
      :class="[$style.item, $style.block]"
    >
      <span :class="$style.name">Содержимое набора:</span>

      <ul :class="$style.contents">
        <li
          v-for="(entry, index) in contents"
          :key="index"
        >
          <ULink
            v-if="entry.url"
            :to="`/items/${entry.url}`"
            target="_self"
            @click.left.exact.prevent.stop="handleOpen(entry)"
          >
            {{ entry.name }}
          </ULink>

          <span v-else>{{ entry.name }}</span>

          <span v-if="formatItemKitNote(entry)">
            ({{ formatItemKitNote(entry) }})
          </span>
        </li>
      </ul>
    </div>
  </div>
</template>

<style module lang="scss">
  .stats {
    container-type: inline-size;
    overflow: hidden;
    display: flex;
    flex-wrap: wrap;

    width: 100%;
    min-width: 272px;
    padding: 8px 0;
    border: 1px solid var(--ui-border);
    border-radius: 8px;

    background-color: var(--ui-bg-muted);

    .item {
      display: flex;
      flex: 1 0 100%;
      flex-direction: column;

      min-width: 100%;
      padding: 6px 16px;

      @container (width > 600px) {
        flex: 1 0 calc(100% / 3);
        min-width: calc(100% / 3);
        padding: 10px 24px;
      }

      &.block {
        flex: 1 0 100%;
        min-width: 100%;
        border-right: none;
      }

      &.duration {
        border-right: none;
      }

      .name {
        font-weight: 600;
        color: var(--ui-text-bold);
      }
    }

    .contents {
      padding-left: 20px;
      list-style: disc;
    }
  }
</style>
