<script setup lang="ts">
  import {
    SUPPORT_EMAIL,
    SUPPORT_EMAIL_HREF,
    SUPPORT_EMAIL_ICON,
  } from '~/shared/consts';
  import { HamburgerIcon, SvgLogo } from '~ui/icon';
  import { useVttgDocsAccess } from '~vttg-docs/composables';

  import { SidebarPopover } from '../popover';
  import {
    applyMenuSectionsAccess,
    MENU_DOCUMENTS,
    MENU_LINKS,
    MENU_SECTION_COLUMNS,
    MENU_SITE_DESCRIPTION,
    MENU_SITE_TITLE,
    MENU_SUPPORT,
    MENU_TOOLS,
  } from './model';
  import { MenuContacts, MenuDocuments, MenuSection, MenuSupport } from './ui';

  // Дровер мультикласса открывают из меню редко, а тянет он таблицы классов,
  // подбор записей каталога и галерею. Меню стоит на каждой странице, поэтому
  // дровер грузится отдельным чанком при первом открытии
  const MulticlassDrawer = defineAsyncComponent(() =>
    import('~classes/multiclass-drawer').then(
      (drawerModule) => drawerModule.MulticlassDrawer,
    ),
  );

  const overlay = useOverlay();

  const { docsPath: vttgDocsPath } = useVttgDocsAccess();

  /** Разделы меню по колонкам, без закрытых посетителю пунктов. */
  const menuColumns = computed(() =>
    MENU_SECTION_COLUMNS.map((columnSections) =>
      applyMenuSectionsAccess(columnSections, {
        'vttg-docs': vttgDocsPath.value,
      }),
    ),
  );

  const multiclassDrawer = overlay.create(MulticlassDrawer, {
    props: {
      url: '',
      name: {
        rus: '',
        eng: '',
      },
      parent: undefined,
      onClose: () => multiclassDrawer.close(),
    },
    destroyOnClose: true,
  });

  const ACTION_HANDLERS: Record<string, () => void> = {
    'open-multiclass': () => multiclassDrawer.open(),
  };

  /**
   * Выполняет действие пункта меню, у которого нет своей страницы.
   *
   * @param actionId ключ действия из пункта меню
   */
  function handleMenuAction(actionId: string) {
    ACTION_HANDLERS[actionId]?.();
  }
</script>

<template>
  <SidebarPopover
    popover-key="app-menu"
    is-menu
  >
    <template #trigger="{ isOpened, toggle }">
      <HamburgerIcon
        :is-active="isOpened"
        @click.left.exact.prevent="toggle"
      />
    </template>

    <template #default>
      <header class="flex items-center gap-4 px-6 py-4">
        <NuxtLink
          :class="$style.logo"
          to="/"
        >
          <SvgLogo />
        </NuxtLink>

        <div class="flex min-w-0 flex-col gap-1">
          <span class="text-2xl leading-none font-semibold text-highlighted">
            {{ MENU_SITE_TITLE }}
          </span>

          <span class="text-sm text-muted">{{ MENU_SITE_DESCRIPTION }}</span>
        </div>
      </header>

      <USeparator />

      <nav :class="$style.navigation">
        <div :class="$style.content">
          <div
            v-for="(columnSections, columnIndex) in menuColumns"
            :key="columnIndex"
            :class="$style.column"
          >
            <MenuSection
              v-for="section in columnSections"
              :key="section.label"
              v-bind="section"
              @action="handleMenuAction"
            />
          </div>

          <USeparator :class="$style.separator" />

          <MenuSection
            v-bind="MENU_TOOLS"
            wide
            :class="$style.tools"
            @action="handleMenuAction"
          />
        </div>
      </nav>

      <USeparator />

      <footer
        :class="$style.footer"
        class="bg-elevated/40 text-sm text-muted"
      >
        <div :class="$style.contacts">
          <MenuContacts :social-links="MENU_LINKS" />

          <USeparator
            :class="$style.divider"
            orientation="vertical"
            class="h-8"
          />

          <MenuSupport :support-items="MENU_SUPPORT" />

          <UButton
            :label="SUPPORT_EMAIL"
            :icon="SUPPORT_EMAIL_ICON"
            :href="SUPPORT_EMAIL_HREF"
            variant="link"
            color="neutral"
            :class="$style.email"
          />
        </div>

        <MenuDocuments
          v-bind="MENU_DOCUMENTS"
          :class="$style.documents"
        />
      </footer>
    </template>
  </SidebarPopover>
</template>

<style lang="scss" module>
  .logo {
    flex-shrink: 0;
    width: 56px;
  }

  // Колонки считаются от ширины самого меню, а не окна: меню уже окна
  .navigation {
    container-type: inline-size;
    padding: 20px 24px 24px;

    @include media-max($sm) {
      padding: 16px 12px;
    }
  }

  // Четыре колонки в ряд, на планшете — две на два, на телефоне — одна
  .content {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 24px 8px;

    @container (width >= 480px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @container (width >= 760px) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  .column {
    display: flex;
    flex-direction: column;
    gap: 24px;

    // Колонки делят между собой общие ряды сетки, поэтому заголовки соседних
    // разделов стоят на одной линии, сколько бы пунктов ни было выше
    @container (width >= 480px) {
      display: grid;
      grid-row: span 2;
      grid-template-rows: subgrid;
      align-items: start;

      // Единственный раздел колонки занимает оба ряда и не растягивает первый
      > :only-child {
        grid-row: span 2;
      }
    }

    // На узком меню инструменты поднимаются сразу под разделы справочника
    // (первые две колонки), чтобы до них не приходилось долго листать
    @container (width < 760px) {
      &:nth-child(n + 3) {
        display: block;
        grid-row: auto;
        order: 1;
      }
    }
  }

  .separator,
  .tools {
    grid-column: 1 / -1;
  }

  // На узком меню инструменты стоят между разделами, черта им не нужна
  .separator {
    @container (width < 760px) {
      display: none;
    }
  }

  .footer {
    container-type: inline-size;
  }

  .documents {
    padding: 0 24px 10px;
  }

  .contacts {
    display: flex;
    flex-direction: column;
    gap: 4px 12px;
    padding: 10px 24px;

    @container (width >= 800px) {
      flex-direction: row;
      align-items: center;
    }

    .divider {
      display: none;

      @container (width >= 800px) {
        display: inline-block;
      }
    }

    .email {
      align-self: flex-start;
      padding-left: 0;

      @container (width >= 800px) {
        align-self: auto;
        margin-left: auto;
      }
    }
  }
</style>
