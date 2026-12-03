import type {
  ScreenLinkEnd,
  ScreenLinkEndName,
  ScreenLinkLook,
  ScreenLinkReroute,
  ScreenPoint,
  ScreenRect,
} from '../model';

import {
  DM_SCREEN_LINK_OPPOSITE_END,
  DM_SCREEN_LINK_SNAP_DISTANCE,
  findScreenNearestAnchor,
  getScreenAnchors,
  hasScreenLink,
  parseScreenLinks,
  reattachScreenLink,
  rerouteScreenLinkEnds,
  resolveScreenLinkEnds,
  restyleScreenLink,
} from '../model';
import { useDmScreen } from './useDmScreen';
import { useDmScreenView } from './useDmScreenView';

/**
 * Соединения ширмы: линии со стрелкой между сторонами окон и областей.
 * Мастер включает режим кнопкой «Соединить линией» — у каждого окна и
 * области появляются точки на сторонах, и линию тянут от одной точки к
 * другой. Клик по линии выделяет её: на концах появляются ручки, за которые
 * конец переставляют на другую сторону или другое окно. Двойной клик
 * открывает настройку линии: стиль, цвет и удаление.
 *
 * Здесь общее состояние: включён ли режим, какая линия выделена, какую
 * настраивают и какой конец переставляют, а ещё сами линии, посчитанные по
 * нынешним местам окон.
 *
 * Побочные действия: `connect`, `finishReroute`, `restyle`, `removeEdited`
 * и `removeSelected` меняют ширму, а значит пишут её в localStorage или на
 * сервер.
 */
export const useDmScreenLinks = createSharedComposable(() => {
  const {
    links: linkRecords,
    visibleWindows,
    areas,
    previewRects,
    addLink,
    update,
    close,
  } = useDmScreen();

  const { view } = useDmScreenView();

  /** Мастер тянет линии: на сторонах окон и областей видны точки. */
  const isLinking = ref(false);

  /** Выделенная линия: на её концах видны ручки. */
  const selectedId = ref<string>();

  /** Линия, которую сейчас настраивают. */
  const editedId = ref<string>();

  /** Где в окне браузера по линии нажали: там встаёт её настройка. */
  const editorPoint = shallowRef<ScreenPoint>();

  /** Конец линии, который сейчас переставляют. */
  const reroute = shallowRef<ScreenLinkReroute>();

  const links = computed(() => parseScreenLinks(linkRecords.value));

  /**
   * Окна и области на поле там, где они стоят прямо сейчас: пока что-то
   * тянут, линии идут следом. Свёрнутых окон здесь нет.
   */
  const tiles = computed(() =>
    [...areas.value, ...visibleWindows.value].map((screenWindow) => ({
      id: screenWindow.id,
      rect: previewRects.value.get(screenWindow.id) ?? screenWindow,
    })),
  );

  const tileRects = computed<ReadonlyMap<string, ScreenRect>>(
    () => new Map(tiles.value.map((tile) => [tile.id, tile.rect])),
  );

  /** Точки на сторонах всех окон и областей: к ним крепятся линии. */
  const anchors = computed(() =>
    tiles.value.flatMap((tile) =>
      getScreenAnchors({ id: tile.id, ...tile.rect }),
    ),
  );

  const reroutedLink = computed(() =>
    links.value.find((link) => link.id === reroute.value?.linkId),
  );

  /**
   * Конец линии, который остаётся на месте, пока другой переставляют: к
   * его окну переставляемый конец не крепится.
   */
  const rerouteFixedEnd = computed(() =>
    reroute.value && reroutedLink.value
      ? reroutedLink.value[DM_SCREEN_LINK_OPPOSITE_END[reroute.value.endName]]
      : undefined,
  );

  /** Точки, на которые можно сесть концу, который переставляют. */
  const rerouteAnchors = computed(() =>
    anchors.value.filter((anchor) => anchor.id !== rerouteFixedEnd.value?.id),
  );

  // Точка, на которую конец сядет, если отпустить его сейчас. Расстояние
  // притяжения задано на экране: на отдалённом поле оно то же
  const rerouteTarget = computed(() =>
    reroute.value && rerouteFixedEnd.value
      ? findScreenNearestAnchor(
          reroute.value.pointer,
          anchors.value,
          rerouteFixedEnd.value.id,
          DM_SCREEN_LINK_SNAP_DISTANCE / view.value.zoom,
        )
      : undefined,
  );

  /**
   * Линии, у которых оба конца на поле, и где эти концы стоят. Конец,
   * который переставляют, идёт за указателем или сидит на точке, к которой
   * притянулся.
   */
  const lines = computed(() =>
    links.value.flatMap((link) => {
      const ends = resolveScreenLinkEnds(link, tileRects.value);

      if (!ends) {
        return [];
      }

      const activeReroute =
        reroute.value?.linkId === link.id ? reroute.value : undefined;

      return [
        {
          link,
          ends: activeReroute
            ? rerouteScreenLinkEnds(
                ends,
                activeReroute.endName,
                rerouteTarget.value ?? { point: activeReroute.pointer },
              )
            : ends,
        },
      ];
    }),
  );

  const selectedLine = computed(() =>
    lines.value.find((line) => line.link.id === selectedId.value),
  );

  const editedLink = computed(() =>
    links.value.find((link) => link.id === editedId.value),
  );

  const isEditing = computed(() => editedLink.value !== undefined);

  const isRerouting = computed(() => reroute.value !== undefined);

  /** Включает или выключает режим, в котором тянут линии. */
  function toggleLinking(): void {
    isLinking.value = !isLinking.value;
  }

  /** Выключает режим, в котором тянут линии. */
  function stopLinking(): void {
    isLinking.value = false;
  }

  /**
   * Проводит линию между двумя сторонами и выделяет её. Саму с собой запись
   * не соединяется, а вторая такая же линия не появляется.
   * @param from - откуда идёт линия
   * @param to - куда она приходит
   */
  function connect(from: ScreenLinkEnd, to: ScreenLinkEnd): void {
    if (from.id === to.id || hasScreenLink(links.value, from, to)) {
      return;
    }

    selectedId.value = addLink(from, to);
  }

  /**
   * Выделяет линию: на её концах появляются ручки.
   * @param id - соединение
   */
  function select(id: string): void {
    selectedId.value = id;
  }

  /** Снимает выделение с линии. */
  function clearSelection(): void {
    selectedId.value = undefined;
  }

  /**
   * Конец выделенной линии начинают переставлять.
   * @param endName - какой конец взяли
   * @param pointer - где указатель на поле
   */
  function startReroute(
    endName: ScreenLinkEndName,
    pointer: ScreenPoint,
  ): void {
    if (selectedId.value) {
      reroute.value = { linkId: selectedId.value, endName, pointer };
    }
  }

  /**
   * Конец линии тянут: он идёт за указателем.
   * @param pointer - где указатель на поле
   */
  function moveReroute(pointer: ScreenPoint): void {
    if (reroute.value) {
      reroute.value = { ...reroute.value, pointer };
    }
  }

  /** Жест оборвался: линия остаётся прежней. */
  function cancelReroute(): void {
    reroute.value = undefined;
  }

  /**
   * Конец линии отпустили. Рядом с точкой он крепится к ней, если такой
   * линии ещё нет; иначе линия остаётся как была.
   */
  function finishReroute(): void {
    const finishedReroute = reroute.value;
    const movedLink = reroutedLink.value;
    const fixedEnd = rerouteFixedEnd.value;
    const reachedAnchor = rerouteTarget.value;

    reroute.value = undefined;

    if (
      !finishedReroute
      || !movedLink
      || !fixedEnd
      || !reachedAnchor
      || hasScreenLink(links.value, fixedEnd, reachedAnchor)
    ) {
      return;
    }

    update(movedLink.id, {
      path: reattachScreenLink(
        movedLink,
        finishedReroute.endName,
        reachedAnchor,
      ),
    });
  }

  /** Убирает выделенную линию. */
  function removeSelected(): void {
    if (selectedId.value) {
      close(selectedId.value);
    }

    clearSelection();
  }

  /**
   * Открывает настройку линии возле точки, где по ней нажали.
   * @param id - соединение
   * @param point - точка в окне браузера
   */
  function openEditor(id: string, point: ScreenPoint): void {
    editedId.value = id;
    editorPoint.value = point;
  }

  /** Закрывает настройку линии. */
  function closeEditor(): void {
    editedId.value = undefined;
  }

  /**
   * Меняет стиль или цвет линии, которую настраивают.
   * @param look - новый стиль, новый цвет или оба
   */
  function restyle(look: ScreenLinkLook): void {
    if (editedLink.value) {
      update(editedLink.value.id, {
        path: restyleScreenLink(editedLink.value, look),
      });
    }
  }

  /** Убирает линию, которую настраивают. */
  function removeEdited(): void {
    if (editedId.value) {
      close(editedId.value);
    }

    closeEditor();
  }

  return {
    lines,
    anchors,
    selectedLine,
    editedLink,
    isEditing,
    isRerouting,
    rerouteAnchors,
    rerouteTarget,
    isLinking: readonly(isLinking),
    editorPoint: shallowReadonly(editorPoint),
    toggleLinking,
    stopLinking,
    connect,
    select,
    clearSelection,
    startReroute,
    moveReroute,
    cancelReroute,
    finishReroute,
    removeSelected,
    openEditor,
    closeEditor,
    restyle,
    removeEdited,
  };
});
