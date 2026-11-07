/** Profile as returned by container.API. */
export interface Profile {
  id: number;
  name: string;
  description: string;
  active: boolean;
}

export interface ProfileInput {
  name: string;
  description: string;
  active: boolean;
}

/** One option of the menu master, flat (the tree is built from `parentId`). */
export interface OptionMenuItem {
  id: number;
  title: string;
  description: string;
  routeUrl: string;
  icon: string;
  level: number;
  positionNumber: number;
  parentId: number | null;
}

export interface OptionMenuInput {
  title: string;
  description: string;
  routeUrl: string;
  icon: string;
  level: number;
  positionNumber: number;
  parentId: number | null;
}

/** A user as returned by container.API: never carries the password. */
export interface UserSummary {
  id: string;
  email: string;
  active: boolean;
}

export interface UserCreateInput {
  email: string;
  password: string;
}

/** An empty or absent `password` keeps the current one. */
export interface UserUpdateInput {
  email: string;
  password?: string;
  active: boolean;
}
