import { OptionMenuItem } from '../../../core/domain/models/security.models';

export interface OptionTreeNode {
  item: OptionMenuItem;
  children: OptionTreeNode[];
}

/** Builds the tree from the flat list, siblings ordered by `positionNumber`. An option whose parent is missing becomes a root. */
export function buildOptionTree(items: readonly OptionMenuItem[]): OptionTreeNode[] {
  const nodes = new Map<number, OptionTreeNode>(items.map((item) => [item.id, { item, children: [] }]));
  const roots: OptionTreeNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.item.parentId === null ? undefined : nodes.get(node.item.parentId);
    (parent ? parent.children : roots).push(node);
  }
  const sort = (list: OptionTreeNode[]): OptionTreeNode[] => {
    list.sort((a, b) => a.item.positionNumber - b.item.positionNumber || a.item.title.localeCompare(b.item.title));
    for (const node of list) sort(node.children);
    return list;
  };
  return sort(roots);
}

/** Ids of every ancestor of the given options that is not itself in `ids`: the menu includes them so the tree is navigable. */
export function implicitAncestors(items: readonly OptionMenuItem[], ids: readonly number[]): Set<number> {
  const byId = new Map(items.map((item) => [item.id, item]));
  const selected = new Set(ids);
  const implicit = new Set<number>();
  for (const id of selected) {
    let parentId = byId.get(id)?.parentId ?? null;
    while (parentId !== null && !implicit.has(parentId)) {
      if (!selected.has(parentId)) implicit.add(parentId);
      parentId = byId.get(parentId)?.parentId ?? null;
    }
  }
  return implicit;
}

/** Ids of the option and everything below it. A parent can never be one of these (it would create a cycle). */
export function subtreeIds(items: readonly OptionMenuItem[], rootId: number): Set<number> {
  const ids = new Set<number>([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const item of items) {
      if (item.parentId !== null && ids.has(item.parentId) && !ids.has(item.id)) {
        ids.add(item.id);
        grew = true;
      }
    }
  }
  return ids;
}

/** Depth of an option: 1 for a root, otherwise one more than its parent. */
export function levelUnder(parent: OptionMenuItem | undefined): number {
  return parent ? parent.level + 1 : 1;
}
