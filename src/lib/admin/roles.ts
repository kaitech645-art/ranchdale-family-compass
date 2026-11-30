// Who can open and change each part of the staff dashboard.
// The database enforces the same rules; this file only decides what the screen shows.

export type AppRole = "super_admin" | "headteacher" | "bursar" | "teacher" | "director";

export const ROLE_LABELS: Record<AppRole, string> = {
  super_admin: "Super Admin",
  headteacher: "Headteacher",
  bursar: "Bursar",
  teacher: "Teacher",
  director: "Director",
};

export const ALL_ROLES: AppRole[] = ["super_admin", "director", "headteacher", "bursar", "teacher"];

export type ModuleKey =
  | "overview"
  | "students"
  | "staff"
  | "attendance"
  | "fees"
  | "academics"
  | "announcements"
  | "timetable"
  | "reports"
  | "users"
  | "settings";

export const MODULE_ACCESS: Record<ModuleKey, AppRole[]> = {
  overview: ["super_admin", "headteacher", "bursar", "teacher"],
  students: ["super_admin", "headteacher", "bursar", "teacher"],
  staff: ["super_admin", "headteacher"],
  attendance: ["super_admin", "headteacher", "teacher"],
  fees: ["super_admin", "headteacher", "bursar"],
  academics: ["super_admin", "headteacher", "teacher"],
  announcements: ["super_admin", "headteacher", "bursar", "teacher"],
  timetable: ["super_admin", "headteacher", "teacher"],
  reports: ["super_admin", "headteacher", "bursar", "teacher", "director"],
  users: ["super_admin"],
  settings: ["super_admin"],
};

export type EditAction = "students" | "staff" | "attendance" | "fees";

export const EDIT_ACCESS: Record<EditAction, AppRole[]> = {
  students: ["super_admin", "headteacher"],
  staff: ["super_admin", "headteacher"],
  attendance: ["super_admin", "headteacher"],
  fees: ["super_admin", "bursar"],
};

export function canView(roles: readonly AppRole[], module: ModuleKey): boolean {
  return roles.some((r) => MODULE_ACCESS[module].includes(r));
}

export function canEdit(roles: readonly AppRole[], action: EditAction): boolean {
  return roles.some((r) => EDIT_ACCESS[action].includes(r));
}

/** The highest-ranked role, used for labels. */
export function primaryRole(roles: readonly AppRole[]): AppRole | null {
  return ALL_ROLES.find((r) => roles.includes(r)) ?? null;
}

export const SHOP_EDIT_ROLES: AppRole[] = ['super_admin', 'headteacher', 'bursar', 'teacher'];
export const ORDER_READ_ROLES: AppRole[] = [...SHOP_EDIT_ROLES, 'director'];
export function canManageShop(roles: readonly AppRole[]) { return roles.some(r => SHOP_EDIT_ROLES.includes(r)); }
export function canReadOrders(roles: readonly AppRole[]) { return roles.some(r => ORDER_READ_ROLES.includes(r)); }
