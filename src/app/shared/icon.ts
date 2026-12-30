import { Component, computed, input } from '@angular/core';
import {
  LucideArrowDown,
  LucideArrowLeft,
  LucideArrowUp,
  LucideBanknote,
  LucideBell,
  LucideCamera,
  LucideCheck,
  LucideChevronDown,
  LucideChevronRight,
  LucideClipboardList,
  LucideDynamicIcon,
  LucideFile,
  LucideFileText,
  LucideImage,
  LucideInbox,
  LucideLayoutDashboard,
  LucideMenu,
  LucideMessageCircle,
  LucideMinus,
  LucideMoon,
  LucidePackage,
  LucidePalette,
  LucidePencil,
  LucidePhone,
  LucidePlus,
  LucideSearch,
  LucideShieldCheck,
  LucideShoppingBag,
  LucideSlidersHorizontal,
  LucideSmartphone,
  LucideStickyNote,
  LucideSun,
  LucideTable,
  LucideTag,
  LucideTrash,
  LucideTriangleExclamationPoint,
  LucideUpload,
  LucideUsers,
  LucideWallet,
  LucideWrench,
  LucideX,
  type LucideIconData,
} from '@lucide/angular';

/**
 * Iconos de la aplicación (Lucide). Las claves son los nombres que guardan las opciones de menú en la API:
 * no se renombran (hacerlo exigiría cambiar datos); solo se añaden. Para uno nuevo: importarlo arriba y añadirlo aquí.
 */
const ICONS = {
  // Nombres que ya usan las opciones de menú
  instructions: LucideFileText.icon,
  phone: LucidePhone.icon,
  chat: LucideMessageCircle.icon,
  sun: LucideSun.icon,
  moon: LucideMoon.icon,
  menu: LucideMenu.icon,
  close: LucideX.icon,
  search: LucideSearch.icon,
  back: LucideArrowLeft.icon,
  alert: LucideTriangleExclamationPoint.icon,
  inbox: LucideInbox.icon,
  check: LucideCheck.icon,
  upload: LucideUpload.icon,
  file: LucideFile.icon,
  table: LucideTable.icon,
  image: LucideImage.icon,
  note: LucideStickyNote.icon,
  trash: LucideTrash.icon,
  pencil: LucidePencil.icon,
  plus: LucidePlus.icon,
  dashboard: LucideLayoutDashboard.icon,
  'arrow-up': LucideArrowUp.icon,
  'arrow-down': LucideArrowDown.icon,
  minus: LucideMinus.icon,
  // Nuevos, para elegir un icono que diga lo que hace cada opción
  orders: LucideClipboardList.icon,
  sales: LucideShoppingBag.icon,
  users: LucideUsers.icon,
  package: LucidePackage.icon,
  tag: LucideTag.icon,
  settings: LucideSlidersHorizontal.icon,
  wallet: LucideWallet.icon,
  cash: LucideBanknote.icon,
  camera: LucideCamera.icon,
  bell: LucideBell.icon,
  wrench: LucideWrench.icon,
  smartphone: LucideSmartphone.icon,
  shield: LucideShieldCheck.icon,
  palette: LucidePalette.icon,
  chevron: LucideChevronRight.icon,
  'chevron-down': LucideChevronDown.icon,
} as const satisfies Record<string, LucideIconData>;

export type IconName = keyof typeof ICONS;

/** Every icon the app can draw, for pickers. */
export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export function isIconName(value: string): value is IconName {
  return Object.hasOwn(ICONS, value);
}

/** Icono decorativo (aria-hidden); `size` es una clase de tamaño de Tailwind (`size-5`). */
@Component({
  selector: 'app-icon',
  imports: [LucideDynamicIcon],
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  template: `<svg [lucideIcon]="data()" [class]="size()" [strokeWidth]="1.8"></svg>`,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input('size-5');
  protected readonly data = computed(() => ICONS[this.name()]);
}
