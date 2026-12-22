<script setup lang="ts">
  import type { ClassLinkResponse } from '../model';

  import { ClassDrawer } from '~classes/drawer';
  import { useListView } from '~infrastructure/list-presentation/composable';
  import { CardLink } from '~ui/link';

  import { CLASS_CONTEXT_QUERY_KEY } from '../model';
  import { LinkPreview, LinkSubclasses } from './ui';

  const { characterClass, contextClassUrl = undefined } = defineProps<{
    characterClass: ClassLinkResponse;

    /**
     * Класс, от которого открывается подкласс: один подкласс бывает доступен
     * нескольким классам. У самого класса не задаётся.
     */
    contextClassUrl?: string;
  }>();

  const { isDesktop } = useDevice();
  const { isSplitActive } = useLayoutWidth();
  const { isRows } = useListView();
  const overlay = useOverlay();

  const drawer = overlay.create(ClassDrawer, {
    props: {
      url: characterClass.url,
      onClose: () => drawer.close(),
    },
    destroyOnClose: true,
  });

  const { isOpened, handleOpen } = useSectionLink(
    characterClass.url,
    drawer.id,
    () => drawer.open(),
    { [CLASS_CONTEXT_QUERY_KEY]: contextClassUrl },
  );

  const url = computed(() => `/classes/${characterClass.url}`);
</script>

<template>
  <CardLink
    :to="url"
    :name="characterClass.name"
    :image="characterClass.image"
    :image-frame="characterClass.imageFrame"
    :source="characterClass.source"
    :has-actions="characterClass.hasSubclasses"
    :is-opened="isOpened"
    :row="isRows"
    tile
    @open-drawer="handleOpen"
  >
    <template #actions>
      <LinkPreview
        v-if="isDesktop && !isSplitActive"
        :url="characterClass.url"
      />

      <LinkSubclasses
        v-if="characterClass.hasSubclasses"
        :url="characterClass.url"
      />
    </template>
  </CardLink>
</template>
