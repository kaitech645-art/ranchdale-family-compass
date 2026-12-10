import { useEffect, useState } from 'react';
import { createFileRoute, Link, useNavigate, useSearch } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { classesQuery, currentTerm, meQuery, studentsQuery, termsQuery } from '@/lib/admin/queries';
import { adminHead, loadModule } from '@/lib/admin/page';
import {
  listAllStoredParentData,
  subscribeStoredParents,
  type StoredParentAccount,
} from '@/lib/shop/offline-parent-store';
import { getOfflineStaffOrders } from '@/lib/admin/offline-data';
import {
  Cell,
  DataTable,
  Missing,
  ModuleError,
  PageHeading,
  Pending,
  SearchInput,
  Select,
  Status,
} from '@/components/admin/shared';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/_authenticated/dashboard')({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search['q'] === 'string' && search['q'].trim() ? { q: search['q'] } : {},
  head: () => adminHead('Overview & Students'),
  loader: async ({ context }) => {
    const [me] = await Promise.all([
      loadModule(context.queryClient, 'overview'),
      context.queryClient.ensureQueryData(studentsQuery),
      context.queryClient.ensureQueryData(classesQuery),
      context.queryClient.ensureQueryData(termsQuery),
    ]);
    return me;
  },
  pendingComponent: Pending,
  errorComponent: ({ error }) => <ModuleError error={error} />,
  notFoundComponent: Missing,
  component: Overview,
});

function Overview() {
  const searchParams = useSearch({ from: '/_authenticated/dashboard' });
  const navigate = useNavigate({ from: '/dashboard' });
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: students } = useSuspenseQuery(studentsQuery);
  const { data: classes } = useSuspenseQuery(classesQuery);
  const { data: terms } = useSuspenseQuery(termsQuery);

  const [query, setQuery] = useState(searchParams.q ?? '');
  const [classFilter, setClassFilter] = useState('');
  const [storedParents, setStoredParents] = useState<StoredParentAccount[]>(() =>
    listAllStoredParentData().parents,
  );

  useEffect(() => {
    setQuery(searchParams.q ?? '');
  }, [searchParams.q]);

  useEffect(() => {
    setStoredParents(listAllStoredParentData().parents);
    return subscribeStoredParents(() => {
      setStoredParents(listAllStoredParentData().parents);
    });
  }, []);

  const activeTerm = currentTerm(terms);
  const activeCount = students.filter((s) => s.status === 'active').length;
  const termText = activeTerm ? `Term ${activeTerm.term_no} · ${activeTerm.academic_year}` : 'Current term';

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = students.filter((s) => {
    const matchesClass = !classFilter || s.class_id === classFilter;
    if (!matchesClass) return false;
    if (!normalizedQuery) return true;
    const haystack = [
      s.student_no,
      `${s.first_name} ${s.last_name}`,
      s.classes?.name ?? '',
      s.guardian_name,
      s.guardian_phone,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const filteredParents = storedParents.filter((p) => {
    if (!normalizedQuery) return true;
    const haystack = [
      p.fullName,
      p.email,
      p.whatsapp,
      ...p.children.map((c) => `${c.name} ${c.level} ${c.gender}`),
      ...p.orders.map((o) => `${o.order_number} ${o.status}`),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const storedOrderCount = storedParents.reduce((sum, p) => sum + p.orders.length, 0);
  const totalUniformOrders = storedOrderCount + getOfflineStaffOrders().orders.length;

  function updateSearch(nextValue: string) {
    setQuery(nextValue);
    const trimmed = nextValue.trim();
    void navigate({
      search: trimmed ? { q: trimmed } : {},
      replace: true,
    });
  }

  return (
    <>
      <PageHeading
        title={`Welcome, ${me.fullName}`}
        subtitle={`${termText} · Student directory and school portal overview`}
      />

      <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-md border bg-card p-5">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Active pupils</p>
          <p className="mt-2 text-3xl font-bold tabular-nums">{activeCount}</p>
        </article>
        <article className="rounded-md border bg-card p-5">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Classes</p>
          <p className="mt-2 text-3xl font-bold tabular-nums">{classes.length}</p>
        </article>
        <article className="rounded-md border bg-card p-5">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Parent accounts</p>
          <p className="mt-2 text-3xl font-bold tabular-nums">{storedParents.length}</p>
        </article>
        <article className="rounded-md border bg-card p-5">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Uniform orders</p>
          <p className="mt-2 text-3xl font-bold tabular-nums">{totalUniformOrders}</p>
        </article>
      </section>

      <section aria-labelledby="student-directory-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="student-directory-heading" className="text-xl font-semibold">
              Student search &amp; directory
            </h2>
            <p className="text-sm text-muted-foreground">
              Showing {filtered.length} of {students.length} enrolled pupils
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            <SearchInput
              value={query}
              onChange={updateSearch}
              placeholder="Search name, student no. or guardian…"
            />
            <Select label="Filter by class" value={classFilter} onChange={setClassFilter}>
              <option value="">All classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <DataTable
          headers={['Student No', 'Name', 'Class', 'Gender', 'Guardian', 'Phone', 'Status']}
          empty={filtered.length === 0}
        >
          {filtered.map((student) => (
            <tr key={student.id}>
              <Cell className="font-mono text-xs">{student.student_no}</Cell>
              <Cell className="font-medium">
                {student.first_name} {student.last_name}
              </Cell>
              <Cell>{student.classes?.name ?? '—'}</Cell>
              <Cell>{student.gender}</Cell>
              <Cell>{student.guardian_name}</Cell>
              <Cell className="tabular-nums">{student.guardian_phone}</Cell>
              <Cell>
                <Status value={student.status} />
              </Cell>
            </tr>
          ))}
        </DataTable>
      </section>

      <section aria-labelledby="parent-accounts-heading" className="mt-10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="parent-accounts-heading" className="text-xl font-semibold">
              Registered parent accounts &amp; children
            </h2>
            <p className="text-sm text-muted-foreground">
              Showing {filteredParents.length} of {storedParents.length} registered parent accounts
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/staff/orders">View all uniform orders</Link>
          </Button>
        </div>

        <DataTable
          headers={['Parent', 'Email', 'WhatsApp', 'Children', 'Orders']}
          empty={filteredParents.length === 0}
        >
          {filteredParents.map((parent) => (
            <tr key={parent.userId}>
              <Cell className="font-medium">{parent.fullName || 'Not provided'}</Cell>
              <Cell>{parent.email || '—'}</Cell>
              <Cell className="tabular-nums">{parent.whatsapp || '—'}</Cell>
              <Cell>
                {parent.children.length > 0
                  ? parent.children.map((c) => `${c.name} (${c.level}, ${c.gender})`).join('; ')
                  : 'No children saved'}
              </Cell>
              <Cell className="tabular-nums">{parent.orders.length}</Cell>
            </tr>
          ))}
        </DataTable>
      </section>
    </>
  );
}
