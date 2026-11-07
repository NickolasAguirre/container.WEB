import { OptionMenuItem } from '../../../core/domain/models/security.models';
import { buildOptionTree, implicitAncestors, levelUnder, subtreeIds } from './option-tree';

const option = (id: number, title: string, parentId: number | null, positionNumber = 1): OptionMenuItem => ({
  id,
  title,
  description: '',
  routeUrl: '',
  icon: 'file',
  level: 1,
  positionNumber,
  parentId,
});

// 1 Seguridad ─┬ 2 Usuarios ── 4 Detalle
//              └ 3 Perfiles
// 5 Inicio
const ITEMS = [option(1, 'Seguridad', null, 2), option(2, 'Usuarios', 1, 1), option(3, 'Perfiles', 1, 2), option(4, 'Detalle', 2), option(5, 'Inicio', null, 1)];

describe('option-tree', () => {
  describe('buildOptionTree', () => {
    it('nests children under their parent and orders siblings by position', () => {
      const tree = buildOptionTree(ITEMS);
      expect(tree.map((node) => node.item.title)).toEqual(['Inicio', 'Seguridad']);
      expect(tree[1].children.map((node) => node.item.title)).toEqual(['Usuarios', 'Perfiles']);
      expect(tree[1].children[0].children.map((node) => node.item.title)).toEqual(['Detalle']);
    });

    it('treats an option whose parent is missing as a root', () => {
      const tree = buildOptionTree([option(7, 'Huérfana', 99)]);
      expect(tree.map((node) => node.item.id)).toEqual([7]);
    });

    it('returns an empty tree for no options', () => {
      expect(buildOptionTree([])).toEqual([]);
    });
  });

  describe('implicitAncestors', () => {
    it('lists the ancestors of the chosen options that are not chosen themselves', () => {
      expect([...implicitAncestors(ITEMS, [4])].sort()).toEqual([1, 2]);
    });

    it('does not list an ancestor that is chosen', () => {
      expect([...implicitAncestors(ITEMS, [4, 2])]).toEqual([1]);
    });

    it('is empty for root options and for no selection', () => {
      expect(implicitAncestors(ITEMS, [5]).size).toBe(0);
      expect(implicitAncestors(ITEMS, []).size).toBe(0);
    });
  });

  describe('subtreeIds', () => {
    it('includes the option and everything below it', () => {
      expect([...subtreeIds(ITEMS, 1)].sort()).toEqual([1, 2, 3, 4]);
      expect([...subtreeIds(ITEMS, 2)].sort()).toEqual([2, 4]);
    });

    it('is just the option for a leaf', () => {
      expect([...subtreeIds(ITEMS, 3)]).toEqual([3]);
    });
  });

  describe('levelUnder', () => {
    it('is 1 without a parent and one more than the parent otherwise', () => {
      expect(levelUnder(undefined)).toBe(1);
      expect(levelUnder({ ...option(1, 'Padre', null), level: 2 })).toBe(3);
    });
  });
});
