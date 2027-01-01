import { BastionFacilityDrawer } from '~bastions/drawer';

/**
 * Описание сооружения из справочника дровером поверх страницы бастиона.
 *
 * @param facilityUrl Адрес сооружения в справочнике.
 * @returns Открытие дровера.
 */
export function useFacilityDrawer(facilityUrl: string) {
  const overlay = useOverlay();

  const drawer = overlay.create(BastionFacilityDrawer, {
    props: {
      url: facilityUrl,
      onClose: () => drawer.close(),
    },
    destroyOnClose: true,
  });

  /** Открывает описание. */
  function openFacilityDrawer(): void {
    drawer.open();
  }

  return { openFacilityDrawer };
}
