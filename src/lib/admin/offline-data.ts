import type { Database, Tables } from '@/integrations/supabase/types';
import type { AppRole } from './roles';
import { sampleShopItems, fallbackShopSettings } from '@/lib/shop/sample-shop';
import {
  parseOrderItems,
  type Item,
  type ItemInput,
  type OrderItem,
  type OrderStatus,
  type ShopSettings,
} from '@/lib/shop/model';
import { lusakaDate, type ReportOrder } from '@/lib/shop/reports';

export const OFFLINE_DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';
const NOW_ISO = '2026-09-15T08:00:00.000Z';

export interface OfflineMe {
  id: string;
  email: string;
  fullName: string;
  roles: AppRole[];
  staff: Pick<
    Tables<'staff'>,
    'id' | 'staff_no' | 'first_name' | 'last_name' | 'title' | 'position'
  > | null;
}

export const offlineDemoMe: OfflineMe = {
  id: OFFLINE_DEMO_USER_ID,
  email: 'admin@ranchdale.academy',
  fullName: 'Chanda Mulenga',
  roles: ['super_admin'],
  staff: {
    id: '00000000-0000-4000-8000-000000000010',
    staff_no: 'RA-STF-001',
    first_name: 'Chanda',
    last_name: 'Mulenga',
    title: 'Mr',
    position: 'School Administrator',
  },
};

export const sampleTerms: Tables<'terms'>[] = [
  {
    id: '00000000-0000-4000-8000-000000000201',
    academic_year: 2026,
    term_no: 3,
    start_date: '2026-09-07',
    end_date: '2026-12-04',
    is_current: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000202',
    academic_year: 2026,
    term_no: 2,
    start_date: '2026-05-11',
    end_date: '2026-08-07',
    is_current: false,
  },
];

export const sampleStaff: Tables<'staff'>[] = [
  {
    id: '00000000-0000-4000-8000-000000000010',
    staff_no: 'RA-STF-001',
    first_name: 'Chanda',
    last_name: 'Mulenga',
    title: 'Mr',
    position: 'School Administrator',
    email: 'admin@ranchdale.academy',
    phone: '+260972235211',
    gender: 'Male',
    address: 'Ranchdale Area, Lusaka',
    contract_status: 'permanent',
    employed_on: '2021-01-10',
    subjects: ['Administration'],
    user_id: OFFLINE_DEMO_USER_ID,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: '00000000-0000-4000-8000-000000000011',
    staff_no: 'RA-STF-002',
    first_name: 'Grace',
    last_name: 'Mwanza',
    title: 'Mrs',
    position: 'Headteacher',
    email: 'headteacher@ranchdale.academy',
    phone: '+260977441122',
    gender: 'Female',
    address: 'Obama Area, Lusaka',
    contract_status: 'permanent',
    employed_on: '2020-02-01',
    subjects: ['English', 'Literacy'],
    user_id: null,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: '00000000-0000-4000-8000-000000000012',
    staff_no: 'RA-STF-003',
    first_name: 'Kelvin',
    last_name: 'Sichone',
    title: 'Mr',
    position: 'Senior Primary Teacher',
    email: 'ksichone@ranchdale.academy',
    phone: '+260966332211',
    gender: 'Male',
    address: 'Chelstone, Lusaka',
    contract_status: 'permanent',
    employed_on: '2022-05-03',
    subjects: ['Mathematics', 'Science'],
    user_id: null,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
];

export const sampleClasses: Tables<'classes'>[] = [
  {
    id: '00000000-0000-4000-8000-000000000301',
    name: 'Reception A',
    grade: 0,
    stream: 'A',
    class_teacher_id: sampleStaff[1]!.id,
  },
  {
    id: '00000000-0000-4000-8000-000000000302',
    name: 'Grade 1A',
    grade: 1,
    stream: 'A',
    class_teacher_id: sampleStaff[1]!.id,
  },
  {
    id: '00000000-0000-4000-8000-000000000303',
    name: 'Grade 2A',
    grade: 2,
    stream: 'A',
    class_teacher_id: sampleStaff[2]!.id,
  },
  {
    id: '00000000-0000-4000-8000-000000000304',
    name: 'Grade 4A',
    grade: 4,
    stream: 'A',
    class_teacher_id: sampleStaff[2]!.id,
  },
  {
    id: '00000000-0000-4000-8000-000000000305',
    name: 'Grade 6A',
    grade: 6,
    stream: 'A',
    class_teacher_id: sampleStaff[2]!.id,
  },
  {
    id: '00000000-0000-4000-8000-000000000306',
    name: 'Grade 7A',
    grade: 7,
    stream: 'A',
    class_teacher_id: sampleStaff[1]!.id,
  },
];

export type OfflineStudentWithClass = Tables<'students'> & {
  classes: Pick<Tables<'classes'>, 'name' | 'grade'> | null;
};

export const sampleStudents: OfflineStudentWithClass[] = [
  {
    id: '00000000-0000-4000-8000-000000000401',
    student_no: 'RA-2026-001',
    first_name: 'Mwila',
    last_name: 'Banda',
    gender: 'Male',
    date_of_birth: '2018-04-12',
    enrolled_on: '2024-01-15',
    class_id: sampleClasses[2]!.id,
    classes: { name: 'Grade 2A', grade: 2 },
    guardian_name: 'Mary Banda',
    guardian_phone: '+260977123456',
    address: 'Ranchdale, Lusaka',
    photo_path: null,
    status: 'active',
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: '00000000-0000-4000-8000-000000000402',
    student_no: 'RA-2026-002',
    first_name: 'Luyando',
    last_name: 'Banda',
    gender: 'Female',
    date_of_birth: '2021-08-22',
    enrolled_on: '2026-01-12',
    class_id: sampleClasses[0]!.id,
    classes: { name: 'Reception A', grade: 0 },
    guardian_name: 'Mary Banda',
    guardian_phone: '+260977123456',
    address: 'Ranchdale, Lusaka',
    photo_path: null,
    status: 'active',
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: '00000000-0000-4000-8000-000000000403',
    student_no: 'RA-2026-003',
    first_name: 'Thabo',
    last_name: 'Phiri',
    gender: 'Male',
    date_of_birth: '2016-02-19',
    enrolled_on: '2023-01-09',
    class_id: sampleClasses[3]!.id,
    classes: { name: 'Grade 4A', grade: 4 },
    guardian_name: 'Joseph Phiri',
    guardian_phone: '+260966891234',
    address: 'Obama, Lusaka',
    photo_path: null,
    status: 'active',
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: '00000000-0000-4000-8000-000000000404',
    student_no: 'RA-2026-004',
    first_name: 'Mutale',
    last_name: 'Zulu',
    gender: 'Female',
    date_of_birth: '2019-11-03',
    enrolled_on: '2025-01-13',
    class_id: sampleClasses[1]!.id,
    classes: { name: 'Grade 1A', grade: 1 },
    guardian_name: 'Sylvia Zulu',
    guardian_phone: '+260975554321',
    address: 'Avondale, Lusaka',
    photo_path: null,
    status: 'active',
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: '00000000-0000-4000-8000-000000000405',
    student_no: 'RA-2026-005',
    first_name: 'Natasha',
    last_name: 'Tembo',
    gender: 'Female',
    date_of_birth: '2014-06-30',
    enrolled_on: '2022-01-10',
    class_id: sampleClasses[4]!.id,
    classes: { name: 'Grade 6A', grade: 6 },
    guardian_name: 'Patrick Tembo',
    guardian_phone: '+260955224466',
    address: 'Chelstone, Lusaka',
    photo_path: null,
    status: 'active',
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: '00000000-0000-4000-8000-000000000406',
    student_no: 'RA-2026-006',
    first_name: 'Bwalya',
    last_name: 'Mwamba',
    gender: 'Male',
    date_of_birth: '2013-09-14',
    enrolled_on: '2021-01-11',
    class_id: sampleClasses[5]!.id,
    classes: { name: 'Grade 7A', grade: 7 },
    guardian_name: 'Grace Mwamba',
    guardian_phone: '+260978998877',
    address: 'Ranchdale, Lusaka',
    photo_path: null,
    status: 'active',
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
];

export const sampleBalances: Tables<'student_term_balances'>[] = sampleStudents.map((s, idx) => ({
  academic_year: 2026,
  amount_due: 2800,
  amount_paid: idx % 2 === 0 ? 2800 : 1800,
  balance: idx % 2 === 0 ? 0 : 1000,
  class_id: s.class_id,
  class_name: s.classes?.name ?? null,
  first_name: s.first_name,
  grade: s.classes?.grade ?? null,
  guardian_name: s.guardian_name,
  guardian_phone: s.guardian_phone,
  last_name: s.last_name,
  status: s.status,
  student_id: s.id,
  student_no: s.student_no,
  term_id: sampleTerms[0]!.id,
  term_no: 3,
}));

export const sampleFeeStructures: Tables<'fee_structures'>[] = [
  {
    id: '00000000-0000-4000-8000-000000000501',
    term_id: sampleTerms[0]!.id,
    grade: 0,
    item: 'Pre-Grade Tuition',
    amount: 2400,
  },
  {
    id: '00000000-0000-4000-8000-000000000502',
    term_id: sampleTerms[0]!.id,
    grade: 1,
    item: 'Lower Primary Tuition',
    amount: 2800,
  },
  {
    id: '00000000-0000-4000-8000-000000000503',
    term_id: sampleTerms[0]!.id,
    grade: 5,
    item: 'Upper Primary Tuition',
    amount: 3100,
  },
];

export type OfflinePaymentWithStudent = Tables<'payments'> & {
  students:
    | (Pick<Tables<'students'>, 'first_name' | 'last_name' | 'student_no'> & {
        classes: Pick<Tables<'classes'>, 'name'> | null;
      })
    | null;
};

export const samplePayments: OfflinePaymentWithStudent[] = [
  {
    id: '00000000-0000-4000-8000-000000000601',
    student_id: sampleStudents[0]!.id,
    term_id: sampleTerms[0]!.id,
    amount: 2800,
    method: 'Airtel Money',
    paid_on: '2026-09-08',
    receipt_no: 'RCP-2026-014',
    reference: 'AM-882910',
    notes: 'Term 3 tuition settled in full',
    received_by: OFFLINE_DEMO_USER_ID,
    created_at: NOW_ISO,
    students: {
      first_name: sampleStudents[0]!.first_name,
      last_name: sampleStudents[0]!.last_name,
      student_no: sampleStudents[0]!.student_no,
      classes: { name: 'Grade 2A' },
    },
  },
];

export const samplePaymentsMonthly: Tables<'payments_monthly'>[] = [
  {
    term_id: sampleTerms[0]!.id,
    month: '2026-09',
    method: 'Airtel Money',
    payments: 4,
    total: 9800,
  },
];

export const sampleAttendanceDaily: Tables<'attendance_daily'>[] = [
  {
    class_id: sampleClasses[2]!.id,
    date: '2026-09-15',
    present: 24,
    absent: 1,
    total: 25,
  },
];

export const sampleAbsenceReport: Database['public']['Functions']['absence_report']['Returns'] = [];

// Mutable offline shop + orders store so UI edits persist during a session without DB
let offlineShopItems: Item[] = structuredClone(sampleShopItems);
let offlineShopSettings: ShopSettings = structuredClone(fallbackShopSettings);

const offlineParentProfiles = new Map<string, Tables<'parent_profiles'>>([
  [
    OFFLINE_DEMO_USER_ID,
    {
      user_id: OFFLINE_DEMO_USER_ID,
      full_name: 'Mary Banda',
      whatsapp: '+260977123456',
      created_at: NOW_ISO,
      updated_at: NOW_ISO,
    },
  ],
]);

let offlineParentChildren: Tables<'parent_children'>[] = [
  {
    id: '00000000-0000-4000-8000-000000000701',
    parent_id: OFFLINE_DEMO_USER_ID,
    name: 'Mwila Banda',
    level: 'Lower Primary / Grade 2',
    gender: 'Boy',
    created_at: NOW_ISO,
  },
  {
    id: '00000000-0000-4000-8000-000000000702',
    parent_id: OFFLINE_DEMO_USER_ID,
    name: 'Luyando Banda',
    level: 'Pre-Grade / Reception',
    gender: 'Girl',
    created_at: NOW_ISO,
  },
];

function recentIsoDaysAgo(daysAgo: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return date.toISOString();
}

let offlineOrders: Tables<'uniform_orders'>[] = [
  {
    id: '00000000-0000-4000-8000-000000000801',
    order_number: 'RA-1001',
    parent_id: OFFLINE_DEMO_USER_ID,
    parent_name: 'Mary Banda',
    parent_whatsapp: '+260977123456',
    child_id: '00000000-0000-4000-8000-000000000701',
    child_name: 'Mwila Banda',
    child_level: 'Lower Primary / Grade 2',
    child_gender: 'Boy',
    items: [
      {
        id: sampleShopItems[0]!.id,
        name: 'School Uniform Shirt',
        size: 'Age 7-8',
        quantity: 2,
        price: 150,
      },
      {
        id: sampleShopItems[2]!.id,
        name: 'Tailored School Trousers',
        size: 'Age 7-8',
        quantity: 1,
        price: 195,
      },
    ],
    total: 495,
    status: 'Collected',
    created_at: recentIsoDaysAgo(5),
    updated_at: recentIsoDaysAgo(3),
  },
  {
    id: '00000000-0000-4000-8000-000000000802',
    order_number: 'RA-1002',
    parent_id: OFFLINE_DEMO_USER_ID,
    parent_name: 'Mary Banda',
    parent_whatsapp: '+260977123456',
    child_id: '00000000-0000-4000-8000-000000000702',
    child_name: 'Luyando Banda',
    child_level: 'Pre-Grade / Reception',
    child_gender: 'Girl',
    items: [
      {
        id: sampleShopItems[1]!.id,
        name: 'Pleated School Skirt',
        size: 'Age 5-6',
        quantity: 2,
        price: 170,
      },
      {
        id: sampleShopItems[3]!.id,
        name: 'Ranchdale School Jersey',
        size: 'Small',
        quantity: 1,
        price: 240,
      },
    ],
    total: 580,
    status: 'Payment received',
    created_at: recentIsoDaysAgo(2),
    updated_at: recentIsoDaysAgo(1),
  },
  {
    id: '00000000-0000-4000-8000-000000000803',
    order_number: 'RA-1003',
    parent_id: '00000000-0000-4000-8000-000000000002',
    parent_name: 'Joseph Phiri',
    parent_whatsapp: '+260966891234',
    child_id: null,
    child_name: 'Thabo Phiri',
    child_level: 'Lower Primary / Grade 4',
    child_gender: 'Boy',
    items: [
      {
        id: sampleShopItems[4]!.id,
        name: 'Sports Tracksuit',
        size: 'Medium',
        quantity: 1,
        price: 410,
      },
    ],
    total: 410,
    status: 'Awaiting payment',
    created_at: recentIsoDaysAgo(0),
    updated_at: recentIsoDaysAgo(0),
  },
];

let offlineOrderNotes: Tables<'uniform_order_notes'>[] = [
  {
    order_id: '00000000-0000-4000-8000-000000000801',
    notes: 'Collected by parent at school office.',
    updated_at: recentIsoDaysAgo(3),
  },
  {
    order_id: '00000000-0000-4000-8000-000000000802',
    notes: 'Airtel Money confirmation received. Packing items for collection.',
    updated_at: recentIsoDaysAgo(1),
  },
];

export function getOfflineShopData() {
  return {
    items: structuredClone(offlineShopItems),
    settings: structuredClone(offlineShopSettings),
  };
}

export function saveOfflineShopItem(input: ItemInput): { id: string } {
  const id = input.id ?? crypto.randomUUID();
  const existing = offlineShopItems.find((i) => i.id === id);
  const nextItem: Item = {
    ...input,
    id,
    photoUrls: existing?.photoUrls ?? [],
  };
  if (existing) {
    offlineShopItems = offlineShopItems.map((i) => (i.id === id ? nextItem : i));
  } else {
    offlineShopItems = [...offlineShopItems, nextItem];
  }
  return { id };
}

export function deleteOfflineShopItem(id: string): boolean {
  offlineShopItems = offlineShopItems.filter((i) => i.id !== id);
  return true;
}

export function saveOfflineShopSettings(settings: ShopSettings): boolean {
  offlineShopSettings = structuredClone(settings);
  return true;
}

export function getOfflineParentAccount(userId: string) {
  const profile =
    offlineParentProfiles.get(userId) ??
    offlineParentProfiles.get(OFFLINE_DEMO_USER_ID) ??
    null;
  const children = offlineParentChildren.filter(
    (c) => c.parent_id === userId || c.parent_id === OFFLINE_DEMO_USER_ID,
  );
  return { profile: structuredClone(profile), children: structuredClone(children) };
}

export function saveOfflineParentProfile(
  userId: string,
  data: { full_name: string; whatsapp: string },
) {
  const now = new Date().toISOString();
  const existing = offlineParentProfiles.get(userId);
  offlineParentProfiles.set(userId, {
    user_id: userId,
    full_name: data.full_name,
    whatsapp: data.whatsapp,
    created_at: existing?.created_at ?? now,
    updated_at: now,
  });
  return true;
}

export function saveOfflineChild(
  userId: string,
  data: { id?: string | undefined; name: string; level: string; gender: 'Boy' | 'Girl' },
) {
  const id = data.id ?? crypto.randomUUID();
  const existing = offlineParentChildren.find((c) => c.id === id);
  if (existing) {
    offlineParentChildren = offlineParentChildren.map((c) =>
      c.id === id ? { ...c, name: data.name, level: data.level, gender: data.gender } : c,
    );
  } else {
    offlineParentChildren = [
      ...offlineParentChildren,
      {
        id,
        parent_id: userId,
        name: data.name,
        level: data.level,
        gender: data.gender,
        created_at: new Date().toISOString(),
      },
    ];
  }
  return { id };
}

export function deleteOfflineChild(id: string) {
  offlineParentChildren = offlineParentChildren.filter((c) => c.id !== id);
  return true;
}

export function getOfflineParentOrders(userId: string): Tables<'uniform_orders'>[] {
  return structuredClone(
    offlineOrders.filter((o) => o.parent_id === userId || o.parent_id === OFFLINE_DEMO_USER_ID),
  );
}

export function placeOfflineOrder(
  userId: string,
  childId: string,
  lines: Array<{ id: string; size: string; quantity: number }>,
) {
  const account = getOfflineParentAccount(userId);
  const child = account.children.find((c) => c.id === childId) ?? account.children[0];
  const orderItems: OrderItem[] = [];
  for (const line of lines) {
    const product = offlineShopItems.find((i) => i.id === line.id);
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
  const total = orderItems.reduce((sum, i) => sum + i.quantity * i.price, 0);
  const id = crypto.randomUUID();
  const orderNumber = `RA-${1000 + offlineOrders.length + 1}`;
  const now = new Date().toISOString();
  const newOrder: Tables<'uniform_orders'> = {
    id,
    order_number: orderNumber,
    parent_id: userId,
    parent_name: account.profile?.full_name ?? 'Parent',
    parent_whatsapp: account.profile?.whatsapp ?? '+260972235211',
    child_id: child?.id ?? null,
    child_name: child?.name ?? 'Student',
    child_level: child?.level ?? 'Primary',
    child_gender: child?.gender ?? 'Boy',
    items: orderItems,
    total,
    status: 'Awaiting payment',
    created_at: now,
    updated_at: now,
  };
  offlineOrders = [newOrder, ...offlineOrders];
  return { id, order_number: orderNumber };
}

export function cancelOfflineOrder(id: string) {
  const now = new Date().toISOString();
  offlineOrders = offlineOrders.map((o) =>
    o.id === id && o.status === 'Awaiting payment' ? { ...o, status: 'Cancelled', updated_at: now } : o,
  );
  return true;
}

export function getOfflineStaffOrders() {
  return {
    orders: structuredClone(offlineOrders),
    notes: structuredClone(offlineOrderNotes),
  };
}

export function updateOfflineStaffOrder(id: string, status: OrderStatus, notes: string) {
  const now = new Date().toISOString();
  offlineOrders = offlineOrders.map((o) => (o.id === id ? { ...o, status, updated_at: now } : o));
  const existingNote = offlineOrderNotes.find((n) => n.order_id === id);
  if (existingNote) {
    offlineOrderNotes = offlineOrderNotes.map((n) =>
      n.order_id === id ? { ...n, notes, updated_at: now } : n,
    );
  } else {
    offlineOrderNotes = [...offlineOrderNotes, { order_id: id, notes, updated_at: now }];
  }
  return true;
}

export function getOfflineReports(requestedMonth = '') {
  const currentMonth = lusakaDate(new Date()).slice(0, 7);
  const month =
    /^\d{4}-(0[1-9]|1[0-2])$/.test(requestedMonth) &&
    Number(requestedMonth.slice(0, 4)) >= 2000 &&
    Number(requestedMonth.slice(0, 4)) <= 2100
      ? requestedMonth
      : currentMonth;

  const orders: ReportOrder[] = offlineOrders.map((o) => ({
    id: o.id,
    order_number: o.order_number,
    created_at: o.created_at,
    parent_name: o.parent_name,
    child_name: o.child_name,
    child_level: o.child_level,
    child_gender: o.child_gender,
    items: parseOrderItems(o.items),
    total: o.total,
    status: o.status,
  }));

  const stock: { id: string; name: string; size: string; status: string; active: boolean }[] = [];
  for (const item of offlineShopItems) {
    for (const size of item.sizes) {
      if (size.status !== 'In stock') {
        stock.push({
          id: item.id,
          name: item.name,
          size: size.label,
          status: size.status,
          active: item.active,
        });
      }
    }
  }

  return { orders, stock, month, currentMonth };
}
