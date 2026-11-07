/** One option of the user's final menu, as returned by `GET /user/:userId/menu`. */
export interface MenuNode {
  id: number;
  title: string;
  description: string;
  /** Empty for a group that only holds children. */
  routeUrl: string;
  icon: string;
  level: number;
  positionNumber: number;
  parentId: number | null;
  children: MenuNode[];
}
