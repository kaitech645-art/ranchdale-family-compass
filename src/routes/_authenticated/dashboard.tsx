import { useEffect, useState } from 'react';
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { classesQuery, currentTerm, meQuery, studentsQuery, termsQuery } from '@/lib/admin/queries';
import { adminHead, loadModule } from '@/lib/admin/page';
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

  useEffect(() => {
    setQuery(searchParams.q ?? '');
  }, [searchParams.q]);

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

      <section className="mb-8 grid gap-4 sm:grid-cols-3">
        <article className="rounded-md border bg-card p-5">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Active pupils</p>
          <p className="mt-2 text-3xl font-bold tabular-nums">{activeCount}</p>
        </article>
        <article className="rounded-md border bg-card p-5">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Classes</p>
          <p className="mt-2 text-3xl font-bold tabular-nums">{classes.length}</p>
        </article>
        <article className="rounded-md border bg-card p-5">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Active term</p>
          <p className="mt-2 text-lg font-semibold">{activeTerm ? `Term ${activeTerm.term_no} (${activeTerm.academic_year})` : 'No active term'}</p>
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
          emptyMessage={students.length === 0 ? 'No students yet' : 'No students match your search'}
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
    </>
  );
}
