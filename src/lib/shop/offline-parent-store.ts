import type { Tables } from '@/integrations/supabase/types';
import {
  parseOrderItems,
  type Item,
  type OrderItem,
  type OrderStatus,
} from './model';
import { sampleShopItems } from './sample-shop';
import { lusakaDate, type ReportOrder } from './reports';

export const OFFLINE_PARENTS_STORAGE_KEY = 'ranchdale-offline-parent-accounts-v1';
export const OFFLINE_STAFF_ORDER_UPDATES_KEY = 'ranchdale-offline-staff-order-updates-v1';
const OFFLINE_PARENTS_EVENT = 'ranchdale-offline-parents-updated';

export interface StoredParentAccount {
  userId: string;
  email: string;
  fullName: string;
  whatsapp: string;
  password: string;
  children: Tables<'parent_children'>[];
  orders: Tables<'uniform_orders'>[];
  createdAt: string;
  updatedAt: string;
}

interface StaffOrderOverride {
  status?: OrderStatus;
  notes?: string;
  updated_at: string;
}

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function normalizeIdentifierEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function normalizeIdentifierPhone(value: string): string {
  const digits = value.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('260') && digits.length >= 12) return digits;
  if (digits.startsWith('0') && digits.length >= 10) return `260${digits.slice(1)}`;
  return digits;
}

export function offlineUserIdFor(identifier: string): string {
  const normalized = identifier.trim().toLowerCase() || 'anonymous';
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex = `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`.slice(0, 12);
  return `00000000-0000-4000-8000-${hex}`;
}

function emitParentsUpdated() {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(OFFLINE_PARENTS_EVENT));
  } catch {
    // ignore event errors
  }
}

export function subscribeStoredParents(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (event: StorageEvent) => {
    if (
      !event.key ||
      event.key === OFFLINE_PARENTS_STORAGE_KEY ||
      event.key === OFFLINE_STAFF_ORDER_UPDATES_KEY
    ) {
      listener();
    }
  };
  window.addEventListener(OFFLINE_PARENTS_EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(OFFLINE_PARENTS_EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function listStoredParentAccounts(): StoredParentAccount[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_PARENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry): entry is StoredParentAccount => Boolean(entry && typeof entry === 'object' && 'userId' in entry))
      .map((entry) => ({
        userId: String(entry.userId),
        email: typeof entry.email === 'string' ? entry.email : '',
        fullName: typeof entry.fullName === 'string' ? entry.fullName : '',
        whatsapp: typeof entry.whatsapp === 'string' ? entry.whatsapp : '',
        password: typeof entry.password === 'string' ? entry.password : '',
        children: Array.isArray(entry.children) ? entry.children : [],
        orders: Array.isArray(entry.orders) ? entry.orders : [],
        createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : new Date().toISOString(),
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

function writeStoredParentAccounts(accounts: StoredParentAccount[]) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(OFFLINE_PARENTS_STORAGE_KEY, JSON.stringify(accounts));
    emitParentsUpdated();
  } catch {
    // ignore storage quota errors
  }
}

function readStaffOrderOverrides(): Record<string, StaffOrderOverride> {
  if (!canUseStorage()) return {};
  try {
    const raw = window.localStorage.getItem(OFFLINE_STAFF_ORDER_UPDATES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, StaffOrderOverride>;
  } catch {
    return {};
  }
}

function writeStaffOrderOverrides(overrides: Record<string, StaffOrderOverride>) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(OFFLINE_STAFF_ORDER_UPDATES_KEY, JSON.stringify(overrides));
    emitParentsUpdated();
  } catch {
    // ignore storage quota errors
  }
}

function matchesAccount(account: StoredParentAccount, key: string): boolean {
  if (!key.trim()) return false;
  if (account.userId === key.trim()) return true;
  const emailKey = normalizeIdentifierEmail(key);
  if (emailKey && normalizeIdentifierEmail(account.email) === emailKey) return true;
  const phoneKey = normalizeIdentifierPhone(key);
  if (phoneKey && normalizeIdentifierPhone(account.whatsapp) === phoneKey) return true;
  return false;
}

export function findStoredParentAccount(identifierOrUserId: string): StoredParentAccount | null {
  const accounts = listStoredParentAccounts();
  return accounts.find((a) => matchesAccount(a, identifierOrUserId)) ?? null;
}

export function registerOfflineParent(input: {
  email: string;
  password: string;
  fullName?: string;
  whatsapp?: string;
}): StoredParentAccount {
  const email = input.email.trim();
  const fullName = (input.fullName ?? '').trim();
  const whatsapp = (input.whatsapp ?? '').replace(/\s/g, '').trim();
  const accounts = listStoredParentAccounts();

  const duplicate = accounts.find(
    (a) =>
      (email && matchesAccount(a, email)) ||
      (whatsapp && matchesAccount(a, whatsapp)),
  );
  if (duplicate) {
    throw new Error('An account with this email or WhatsApp number already exists. Please sign in.');
  }

  const now = new Date().toISOString();
  const account: StoredParentAccount = {
    userId: offlineUserIdFor(email || whatsapp),
    email,
    fullName,
    whatsapp,
    password: input.password,
    children: [],
    orders: [],
    createdAt: now,
    updatedAt: now,
  };

  writeStoredParentAccounts([...accounts, account]);
  return account;
}

export function authenticateOfflineParent(input: {
  identifier: string;
  password?: string;
  fullName?: string;
  whatsapp?: string;
}): StoredParentAccount {
  const identifier = input.identifier.trim();
  const accounts = listStoredParentAccounts();
  const existing = accounts.find((a) => matchesAccount(a, identifier));

  if (existing) {
    if (existing.password && input.password !== undefined && input.password !== existing.password) {
      throw new Error('Incorrect email/WhatsApp number or password.');
    }
    return existing;
  }

  const isEmail = identifier.includes('@');
  const now = new Date().toISOString();
  const account: StoredParentAccount = {
    userId: offlineUserIdFor(identifier),
    email: isEmail ? identifier : '',
    fullName: (input.fullName ?? '').trim(),
    whatsapp: isEmail ? (input.whatsapp ?? '').replace(/\s/g, '').trim() : identifier.replace(/\s/g, ''),
    password: input.password ?? '',
    children: [],
    orders: [],
    createdAt: now,
    updatedAt: now,
  };

  writeStoredParentAccounts([...accounts, account]);
  return account;
}

function ensureAccountForUser(userId: string, fallbackEmail?: string): StoredParentAccount {
  const accounts = listStoredParentAccounts();
  const found =
    accounts.find((a) => a.userId === userId) ??
    (fallbackEmail ? accounts.find((a) => matchesAccount(a, fallbackEmail)) : undefined);
  if (found) return found;

  const now = new Date().toISOString();
  const created: StoredParentAccount = {
    userId,
    email: fallbackEmail?.trim() ?? '',
    fullName: '',
    whatsapp: '',
    password: '',
    children: [],
    orders: [],
    createdAt: now,
    updatedAt: now,
  };
  writeStoredParentAccounts([...accounts, created]);
  return created;
}

export function getStoredParentAccount(
  userId: string,
  fallbackEmail?: string,
): {
  profile: Tables<'parent_profiles'> | null;
  children: Tables<'parent_children'>[];
} {
  const account =
    findStoredParentAccount(userId) ??
    (fallbackEmail ? findStoredParentAccount(fallbackEmail) : null);

  if (!account) {
    return { profile: null, children: [] };
  }

  const hasProfileDetails = Boolean(account.fullName.trim() || account.whatsapp.trim());
  const profile: Tables<'parent_profiles'> | null = hasProfileDetails
    ? {
        user_id: account.userId,
        full_name: account.fullName,
        whatsapp: account.whatsapp,
        created_at: account.createdAt,
        updated_at: account.updatedAt,
      }
    : null;

  return {
    profile,
    children: structuredClone(account.children),
  };
}

export function saveStoredParentProfile(
  userId: string,
  data: { full_name: string; whatsapp: string },
  fallbackEmail?: string,
): boolean {
  const target = ensureAccountForUser(userId, fallbackEmail);
  const now = new Date().toISOString();
  const nextAccounts = listStoredParentAccounts().map((a) =>
    a.userId === target.userId
      ? {
          ...a,
          fullName: data.full_name.trim(),
          whatsapp: data.whatsapp.replace(/\s/g, '').trim(),
          updatedAt: now,
        }
      : a,
  );
  writeStoredParentAccounts(nextAccounts);
  return true;
}

export function saveStoredChild(
  userId: string,
  data: { id?: string | undefined; name: string; level: string; gender: 'Boy' | 'Girl' },
  fallbackEmail?: string,
): { id: string } {
  const target = ensureAccountForUser(userId, fallbackEmail);
  const id = data.id ?? crypto.randomUUID();
  const now = new Date().toISOString();

  const nextAccounts = listStoredParentAccounts().map((a) => {
    if (a.userId !== target.userId) return a;
    const exists = a.children.some((c) => c.id === id);
    const nextChildren: Tables<'parent_children'>[] = exists
      ? a.children.map((c) =>
          c.id === id
            ? { ...c, name: data.name.trim(), level: data.level.trim(), gender: data.gender }
            : c,
        )
      : [
          ...a.children,
          {
            id,
            parent_id: a.userId,
            name: data.name.trim(),
            level: data.level.trim(),
            gender: data.gender,
            created_at: now,
          },
        ];
    return { ...a, children: nextChildren, updatedAt: now };
  });

  writeStoredParentAccounts(nextAccounts);
  return { id };
}

export function deleteStoredChild(userId: string, id: string, fallbackEmail?: string): boolean {
  const target =
    findStoredParentAccount(userId) ??
    (fallbackEmail ? findStoredParentAccount(fallbackEmail) : null);
  if (!target) return true;

  const now = new Date().toISOString();
  const nextAccounts = listStoredParentAccounts().map((a) =>
    a.userId === target.userId
      ? { ...a, children: a.children.filter((c) => c.id !== id), updatedAt: now }
      : a,
  );
  writeStoredParentAccounts(nextAccounts);
  return true;
}

export function getStoredParentOrders(userId: string, fallbackEmail?: string): Tables<'uniform_orders'>[] {
  const account =
    findStoredParentAccount(userId) ??
    (fallbackEmail ? findStoredParentAccount(fallbackEmail) : null);
  if (!account) return [];
  const overrides = readStaffOrderOverrides();
  return account.orders
    .map((order) => {
      const ov = overrides[order.id];
      return ov?.status
        ? { ...order, status: ov.status, updated_at: ov.updated_at }
        : order;
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function placeStoredOrder(
  userId: string,
  childId: string,
  lines: Array<{ id: string; size: string; quantity: number }>,
  catalogItems: Item[] = sampleShopItems,
  fallbackEmail?: string,
): { id: string; order_number: string } {
  const target = ensureAccountForUser(userId, fallbackEmail);
  const child = target.children.find((c) => c.id === childId) ?? target.children[0];
  if (!child) {
    throw new Error('Select a saved child before placing an order.');
  }

  const orderItems: OrderItem[] = [];
  for (const line of lines) {
    const product = catalogItems.find((i) => i.id === line.id) ?? sampleShopItems.find((i) => i.id === line.id);
    const size = product?.sizes.find((s) => s.label === line.size);
    if (product && size) {
      orderItems.push({
        id: product.id,
        name: product.name,
        size: size.label,
        quantity: line.quantity,
        price: size.price,
      });
    }
  }

  const total = orderItems.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const totalExistingOrders = listStoredParentAccounts().reduce((sum, a) => sum + a.orders.length, 0);
  const id = crypto.randomUUID();
  const orderNumber = `RA-${2001 + totalExistingOrders}`;
  const now = new Date().toISOString();

  const newOrder: Tables<'uniform_orders'> = {
    id,
    order_number: orderNumber,
    parent_id: target.userId,
    parent_name: target.fullName || target.email || 'Parent',
    parent_whatsapp: target.whatsapp || '',
    child_id: child.id,
    child_name: child.name,
    child_level: child.level,
    child_gender: child.gender,
    items: orderItems,
    total,
    status: 'Awaiting payment',
    created_at: now,
    updated_at: now,
  };

  const nextAccounts = listStoredParentAccounts().map((a) =>
    a.userId === target.userId
      ? { ...a, orders: [newOrder, ...a.orders], updatedAt: now }
      : a,
  );
  writeStoredParentAccounts(nextAccounts);
  return { id, order_number: orderNumber };
}

export function cancelStoredOrder(userId: string, orderId: string, fallbackEmail?: string): boolean {
  const target =
    findStoredParentAccount(userId) ??
    (fallbackEmail ? findStoredParentAccount(fallbackEmail) : null);
  if (!target) return true;

  const now = new Date().toISOString();
  const nextAccounts = listStoredParentAccounts().map((a) =>
    a.userId === target.userId
      ? {
          ...a,
          orders: a.orders.map((o) =>
            o.id === orderId && o.status === 'Awaiting payment'
              ? { ...o, status: 'Cancelled', updated_at: now }
              : o,
          ),
          updatedAt: now,
        }
      : a,
  );
  writeStoredParentAccounts(nextAccounts);
  return true;
}

export function listAllStoredParentData(): {
  parents: StoredParentAccount[];
  children: Array<Tables<'parent_children'> & { parent_name: string; parent_email: string; parent_whatsapp: string }>;
  orders: Tables<'uniform_orders'>[];
} {
  const parents = listStoredParentAccounts();
  const overrides = readStaffOrderOverrides();

  const children = parents.flatMap((p) =>
    p.children.map((c) => ({
      ...c,
      parent_name: p.fullName || p.email || 'Parent',
      parent_email: p.email,
      parent_whatsapp: p.whatsapp,
    })),
  );

  const orders = parents
    .flatMap((p) => p.orders)
    .map((o) => {
      const ov = overrides[o.id];
      return ov?.status ? { ...o, status: ov.status, updated_at: ov.updated_at } : o;
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return { parents, children, orders };
}

export function mergeStaffOrdersWithLocalStorage(base: {
  orders: Tables<'uniform_orders'>[];
  notes: Tables<'uniform_order_notes'>[];
}): {
  orders: Tables<'uniform_orders'>[];
  notes: Tables<'uniform_order_notes'>[];
} {
  const overrides = readStaffOrderOverrides();
  const { orders: storedOrders } = listAllStoredParentData();

  const byId = new Map<string, Tables<'uniform_orders'>>();
  for (const o of storedOrders) {
    byId.set(o.id, o);
  }
  for (const o of base.orders) {
    if (!byId.has(o.id)) {
      const ov = overrides[o.id];
      byId.set(
        o.id,
        ov?.status ? { ...o, status: ov.status, updated_at: ov.updated_at } : o,
      );
    }
  }

  const notesById = new Map<string, Tables<'uniform_order_notes'>>();
  for (const n of base.notes) {
    notesById.set(n.order_id, n);
  }
  for (const [orderId, ov] of Object.entries(overrides)) {
    if (ov.notes !== undefined) {
      notesById.set(orderId, {
        order_id: orderId,
        notes: ov.notes,
        updated_at: ov.updated_at,
      });
    }
  }

  return {
    orders: Array.from(byId.values()).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    notes: Array.from(notesById.values()),
  };
}

export function updateStoredStaffOrder(id: string, status: OrderStatus, notes: string): boolean {
  const now = new Date().toISOString();
  const accounts = listStoredParentAccounts();
  let updatedAccount = false;

  const nextAccounts = accounts.map((a) => {
    if (!a.orders.some((o) => o.id === id)) return a;
    updatedAccount = true;
    return {
      ...a,
      orders: a.orders.map((o) => (o.id === id ? { ...o, status, updated_at: now } : o)),
      updatedAt: now,
    };
  });

  if (updatedAccount) {
    writeStoredParentAccounts(nextAccounts);
  }

  const overrides = readStaffOrderOverrides();
  overrides[id] = { status, notes, updated_at: now };
  writeStaffOrderOverrides(overrides);
  return true;
}

export function mergeReportsWithLocalStorage(base: {
  orders: ReportOrder[];
  stock: { id: string; name: string; size: string; status: string; active: boolean }[];
  month: string;
  currentMonth: string;
}) {
  const overrides = readStaffOrderOverrides();
  const { orders: storedOrders } = listAllStoredParentData();
  const byId = new Map<string, ReportOrder>();

  for (const o of storedOrders) {
    const ov = overrides[o.id];
    byId.set(o.id, {
      id: o.id,
      order_number: o.order_number,
      created_at: o.created_at,
      parent_name: o.parent_name,
      child_name: o.child_name,
      child_level: o.child_level,
      child_gender: o.child_gender,
      items: parseOrderItems(o.items),
      total: o.total,
      status: ov?.status ?? o.status,
    });
  }

  for (const o of base.orders) {
    if (!byId.has(o.id)) {
      const ov = overrides[o.id];
      byId.set(o.id, ov?.status ? { ...o, status: ov.status } : o);
    }
  }

  return {
    ...base,
    currentMonth: lusakaDate(new Date()).slice(0, 7),
    orders: Array.from(byId.values()),
  };
}
