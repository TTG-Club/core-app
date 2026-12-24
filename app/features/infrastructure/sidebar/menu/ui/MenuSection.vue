<script setup lang="ts">
  import type { ButtonProps } from '@nuxt/ui';

  import type { MenuItem, MenuLink } from '../model';

  import { useMenuLinks } from '../composables';
  import { MENU_SOON_LABEL } from '../model';

  type MenuLinkAppearance = Pick<
    ButtonProps,
    'variant' | 'color' | 'activeColor' | 'ui'
  >;

  const { items } = defineProps<{
    label: string;
    items: Array<MenuItem>;
    /** Раздел во всю ширину меню: пункты встают рядами в колонки меню */
    wide?: boolean;
  }>();

  const emit = defineEmits<{
    action: [actionId: string];
  }>();

  const menuLinks = useMenuLinks(() => items);

  /** Пункты раздела вместе с оформлением кнопки. */
  const links = computed(() =>
    menuLinks.value.map((menuLink) => ({
      ...menuLink,
      appearance: getLinkAppearance(menuLink),
    })),
  );

  /**
   * Оформление кнопки пункта: выделенный пункт — с рамкой и своим цветом.
   *
   * @param menuLink пункт меню
   */
  function getLinkAppearance(menuLink: MenuLink): MenuLinkAppearance {
    const { highlighted } = menuLink;

    return {
      variant: highlighted ? 'outline' : 'ghost',
      color: highlighted ? 'warning' : 'neutral',
      activeColor: highlighted ? 'warning' : 'primary',
      ui: {
        base: 'justify-start gap-2.5 px-2.5 py-2 text-left font-normal',
        leadingIcon: highlighted
          ? 'size-4.5 text-warning'
          : 'size-4.5 text-muted',
        trailingIcon: 'size-3.5 text-dimmed',
      },
    };
  }

  /**
   * Сообщает меню о нажатии на пункт-действие; пункт-ссылка переходит сам.
   *
   * @param link нажатый пункт
   */
  function handleItemClick(link: MenuLink) {
    if (link.action) {
      emit('action', link.action);
    }
  }
</script>

<template>
  <section>
    <h3 class="mb-1.5 px-2.5 text-lg leading-6 font-semibold text-highlighted">
      {{ label }}
    </h3>

    <ul :class="[$style.list, { [$style.wide]: wide }]">
      <li
        v-for="link in links"
        :key="link.key"
      >
        <!--
          Обычный @click без .prevent: у пункта-ссылки отменённый клик
          не дал бы NuxtLink перейти в раздел.
        -->
        <UButton
          :to="link.to"
          :icon="link.icon"
          :trailing-icon="link.trailingIcon"
          :disabled="link.disabled"
          v-bind="link.appearance"
          active-variant="soft"
          block
          :class="$style.item"
          :active-class="$style.active"
          @click="handleItemClick(link)"
        >
          <!-- Пометка переходит под подпись, когда рядом с ней не помещается -->
          <span
            class="flex min-w-0 grow flex-wrap items-center justify-between gap-x-2 gap-y-1 wrap-break-word whitespace-normal"
          >
            {{ link.label }}

            <UBadge
              v-if="link.disabled"
              :label="MENU_SOON_LABEL"
              size="sm"
              variant="subtle"
              color="neutral"
            />
          </span>
        </UButton>
      </li>
    </ul>
  </section>
</template>

<style lang="scss" module>
  .list {
    display: grid;
    gap: 2px 8px;
  }

  // Колонки те же, что у сетки разделов (см. .content в AppMenu), поэтому
  // пункты стоят ровно под ними, а новые добавляют ряд снизу
  .wide {
    @container (width >= 480px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @container (width >= 760px) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  // Иконка пункта подхватывает цвет текста при наведении и на текущем разделе
  .item {
    &:hover,
    &.active {
      :global(.iconify) {
        color: currentcolor;
      }
    }
  }
</style>
