import { MenuNode } from '../core/domain/models/menu.models';
import { IconName, isIconName } from '../shared/icon';

export interface NavLink {
  id: number;
  /** Empty for a group that only holds children. */
  path: string;
  label: string;
  icon: IconName;
  children: NavLink[];
}

const FALLBACK_ICON: IconName = 'file';

/** Turns the API menu tree into sidebar links; an icon name the app does not know falls back to a generic one. */
export function toNavLinks(nodes: readonly MenuNode[]): NavLink[] {
  return nodes.map((node) => ({
    id: node.id,
    path: node.routeUrl,
    label: node.title,
    icon: isIconName(node.icon) ? node.icon : FALLBACK_ICON,
    children: toNavLinks(node.children),
  }));
}
