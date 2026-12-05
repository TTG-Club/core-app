<script setup lang="ts">
  import { useVttgBuildGroups } from '../composables';
  import {
    detectVttgBuildId,
    findVttgDetectedBuildRow,
    getVttgDownloadPanel,
    VTTG_BUILDS_TEXT,
    VTTG_DOWNLOAD_ART,
    VTTG_DOWNLOAD_HEADING,
    VTTG_DOWNLOAD_LINKS,
    VTTG_DOWNLOAD_SECTION_ID,
    VTTG_DOWNLOAD_TEXT,
    VTTG_FAQ_EXTERNAL_LINK_REL,
    VTTG_FAQ_EXTERNAL_LINK_TARGET,
    VTTG_HERO_DEMO_LINK,
  } from '../model';
  import VttgBuildRow from './VttgBuildRow.vue';
  import VttgSectionHeading from './VttgSectionHeading.vue';

  const isMounted = useMounted();

  // Систему посетителя знает только браузер, поэтому на сервере и до
  // монтирования она не определена — разметка при гидратации совпадает.
  const detectedBuildId = computed(() =>
    isMounted.value ? detectVttgBuildId(navigator.userAgent) : undefined,
  );

  const { groups, isLoading, error, refresh } =
    useVttgBuildGroups(detectedBuildId);

  const hasError = computed(() => Boolean(error.value));

  /** Панель ждёт браузер и список сборок — до тех пор на её месте скелетон. */
  const isPanelPending = computed(
    () => !isMounted.value || (isLoading.value && !hasError.value),
  );

  // Без списка сборок рекомендовать нечего: панель зовёт выбрать сборку сама.
  const panel = computed(() =>
    getVttgDownloadPanel(
      hasError.value ? undefined : findVttgDetectedBuildRow(groups.value),
    ),
  );

  const artStyle = { backgroundImage: `url(${VTTG_DOWNLOAD_ART})` };
</script>

<template>
  <section
    :id="VTTG_DOWNLOAD_SECTION_ID"
    class="border-y border-default bg-elevated/40 py-20"
  >
    <div class="mx-auto px-6 lg:max-w-330 lg:px-8">
      <VttgSectionHeading
        :title="VTTG_DOWNLOAD_HEADING.title"
        :subtitle="VTTG_DOWNLOAD_HEADING.subtitle"
      />

      <!-- Сборка под систему посетителя -->
      <article
        class="vttg-download relative grid overflow-hidden rounded-2xl bg-elevated lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"
      >
        <div
          class="relative z-10 flex min-h-64 flex-col justify-center gap-5 p-8 lg:p-12"
        >
          <template v-if="isPanelPending">
            <USkeleton class="size-12 rounded-xl" />

            <USkeleton class="h-8 w-3/4" />

            <USkeleton class="h-5 w-1/2" />

            <USkeleton class="h-12 w-44 rounded-xl" />
          </template>

          <template v-else>
            <span
              class="flex size-12 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10"
            >
              <UIcon
                :name="panel.icon"
                class="size-6 text-primary"
              />
            </span>

            <h3 class="text-2xl font-bold text-highlighted md:text-3xl">
              {{ panel.title }}
            </h3>

            <p
              v-if="panel.description"
              class="max-w-prose text-base leading-relaxed text-toned"
            >
              {{ panel.description }}
            </p>

            <div
              v-if="panel.hasActions"
              class="flex flex-wrap gap-3"
            >
              <UButton
                v-for="action in panel.actions"
                :key="action.fileName"
                :to="action.downloadUrl"
                :target="VTTG_FAQ_EXTERNAL_LINK_TARGET"
                :rel="VTTG_FAQ_EXTERNAL_LINK_REL"
                icon="tabler:download"
                size="xl"
                color="primary"
                class="vttg-hero-button--primary vttg-hero-button"
              >
                {{ action.label }}

                <span
                  v-if="action.size"
                  class="opacity-70"
                >
                  {{ action.size }}
                </span>
              </UButton>
            </div>

            <div v-else-if="panel.hasDemoLink">
              <UButton
                v-bind="VTTG_HERO_DEMO_LINK"
                class="vttg-hero-button--secondary vttg-hero-button"
              />
            </div>
          </template>
        </div>

        <!-- Арт задан через CSS, а не тегом img: картинки из разметки Google
             считает содержимым страницы и показывает в выдаче. -->
        <div
          class="vttg-download__art relative min-h-56 lg:min-h-80"
          :style="artStyle"
          aria-hidden="true"
        >
          <div class="vttg-download__fade" />
        </div>
      </article>

      <!-- Все сборки -->
      <div
        v-if="hasError"
        class="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-default bg-default/40 px-5 py-4"
      >
        <p class="text-sm text-muted">{{ VTTG_BUILDS_TEXT.loadError }}</p>

        <UButton
          icon="tabler:refresh"
          color="neutral"
          variant="soft"
          :loading="isLoading"
          @click.left.exact.prevent="refresh()"
        >
          {{ VTTG_BUILDS_TEXT.retry }}
        </UButton>
      </div>

      <div
        v-else
        class="mt-8 grid gap-8 lg:grid-cols-2"
      >
        <div
          v-for="group in groups"
          :key="group.id"
          class="flex flex-col gap-4"
        >
          <div>
            <h3 class="text-lg font-semibold text-highlighted">
              {{ group.label }}
            </h3>

            <p class="mt-1 text-sm text-muted">
              {{ group.hint }}
            </p>
          </div>

          <ul class="flex flex-col gap-2">
            <VttgBuildRow
              v-for="row in group.rows"
              :key="row.id"
              :row
              :is-loading
              size="regular"
            />
          </ul>
        </div>
      </div>

      <div class="mt-10 flex flex-col items-center gap-2 text-center">
        <p class="text-sm text-muted">
          {{ VTTG_DOWNLOAD_TEXT.eulaNote }}
        </p>

        <div class="flex flex-wrap justify-center gap-x-4 gap-y-1">
          <UButton
            v-for="downloadLink in VTTG_DOWNLOAD_LINKS"
            :key="downloadLink.label"
            v-bind="downloadLink"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
  .vttg-download {
    box-shadow:
      0 0 0 1px color-mix(in oklch, var(--vttg-gold) 25%, transparent),
      0 24px 60px -24px rgb(0 0 0 / 70%);
  }

  .vttg-download__art {
    background-repeat: no-repeat;
    background-position: center;
    background-size: cover;
  }

  /* Арт растворяется в сторону текста: слева на широком экране, сверху на узком */
  .vttg-download__fade {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to bottom,
      var(--ui-bg-elevated) 0%,
      transparent 35%
    );
  }

  @media (width >= 1024px) {
    .vttg-download__fade {
      background: linear-gradient(
        to right,
        var(--ui-bg-elevated) 0%,
        transparent 40%
      );
    }
  }
</style>
