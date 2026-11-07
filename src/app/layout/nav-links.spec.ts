import { MenuNode } from '../core/domain/models/menu.models';
import { toNavLinks } from './nav-links';

const node = (id: number, icon: string, children: MenuNode[] = []): MenuNode => ({
  id,
  title: `Opción ${id}`,
  description: '',
  routeUrl: `/o${id}`,
  icon,
  level: 1,
  positionNumber: id,
  parentId: null,
  children,
});

describe('toNavLinks', () => {
  it('maps the tree keeping the children', () => {
    const links = toNavLinks([node(1, 'dashboard', [node(2, 'table')])]);

    expect(links).toEqual([
      {
        id: 1,
        path: '/o1',
        label: 'Opción 1',
        icon: 'dashboard',
        children: [{ id: 2, path: '/o2', label: 'Opción 2', icon: 'table', children: [] }],
      },
    ]);
  });

  it('falls back to a generic icon when the name is unknown', () => {
    expect(toNavLinks([node(1, 'no-such-icon')])[0].icon).toBe('file');
  });

  it('does not treat inherited object keys as icons', () => {
    expect(toNavLinks([node(1, 'toString')])[0].icon).toBe('file');
  });
});
