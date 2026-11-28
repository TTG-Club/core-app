<script setup lang="ts">
  import {
    DICE_CALCULATOR_CLOSE_ROUTE,
    DICE_HEADER_LABELS,
    DICE_ICONS,
  } from '../model';

  // Предыдущий адрес внутри сайта; у прямой ссылки и внешнего захода его нет.
  const backUrlSchema = z.string().startsWith('/');

  const router = useRouter();

  /**
   * Закрывает калькулятор и возвращает туда, откуда его открыли.
   *
   * Назад по истории — только если предыдущая страница была на сайте: так
   * сохраняются её прокрутка и фильтры. Тому, кто пришёл по прямой ссылке,
   * возвращаться некуда — он попадает на главную.
   */
  function close(): void {
    const backUrl = backUrlSchema.safeParse(window.history.state?.back);

    if (backUrl.success) {
      router.back();

      return;
    }

    navigateTo(DICE_CALCULATOR_CLOSE_ROUTE);
  }
</script>

<template>
  <UTooltip :text="DICE_HEADER_LABELS.close">
    <UButton
      variant="outline"
      color="neutral"
      square
      :icon="DICE_ICONS.close"
      :aria-label="DICE_HEADER_LABELS.close"
      @click.left.exact.prevent="close"
    />
  </UTooltip>
</template>
