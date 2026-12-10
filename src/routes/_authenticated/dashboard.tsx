import { useEffect, useState } from 'react';
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { classesQuery, currentTerm, meQuery, studentsQuery, termsQuery } from '@/lib/admin/queries';
import { adminHead, loadModule } from '@/lib/admin/page';
import { canEdit } from '@/lib/admin/roles';
import { deleteStudents } from '@/lib/admin/students.functions';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Cell,
  DataTable,
  Missing,
  Modal,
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
  const queryClient = useQueryClient();
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: students } = useSuspenseQuery(studentsQuery);
  const { data: classes } = useSuspenseQuery(classesQuery);
  const { data: terms } = useSuspenseQuery(termsQuery);
  const removeStudents = useServerFn(deleteStudents);

  const [query, setQuery] = useState(searchParams.q ?? '');
  const [classFilter, setClassFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pendingDelete, setPendingDelete] = useState<{ ids: string[]; label: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setQuery(searchParams.q ?? '');
  }, [searchParams.q]);

  useEffect(() => {
    const validIds = new Set(students.map((s) => s.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [students]);

  const canManageStudents = canEdit(me.roles, 'students');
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

  const selectedSet = new Set(selectedIds);
  const visibleIds = filtered.map((s) => s.id);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));

  function updateSearch(nextValue: string) {
    setQuery(nextValue);
    const trimmed = nextValue.trim();
    void navigate({
      search: trimmed ? { q: trimmed } : {},
      replace: true,
    });
  }

  function toggleStudent(id: string, checked: boolean) {
    setSelectedIds((prev) => {
      if (checked) {
        return prev.includes(id) ? prev : [...prev, id];
      }
      return prev.filter((item) => item !== id);
    });
  }

  function toggleAllVisible(checked: boolean) {
    if (checked) {
      setSelectedIds((prev) => [...new Set([...prev, ...visibleIds])]);
    } else {
      const visible = new Set(visibleIds);
      setSelectedIds((prev) => prev.filter((id) => !visible.has(id)));
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      const result = await removeStudents({ data: { ids: pendingDelete.ids } });
      setPendingDelete(null);
      setSelectedIds([]);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['students'] }),
        queryClient.invalidateQueries({ queryKey: ['balances'] }),
        queryClient.invalidateQueries({ queryKey: ['payments'] }),
        queryClient.invalidateQueries({ queryKey: ['payments-monthly'] }),
        queryClient.invalidateQueries({ queryKey: ['attendance-daily'] }),
      ]);
      toast.success(
        result.deletedCount === 1
          ? '1 student removed'
          : `${result.deletedCount} students removed`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to remove students');
    } finally {
      setBusy(false);
    }
  }

  const headers = [
    ...(canManageStudents
      ? [
          <Checkbox
            key="select-all"
            aria-label="Select all visible students"
            checked={allVisibleSelected}
            onCheckedChange={(checked) => toggleAllVisible(checked === true)}
          />,
        ]
      : []),
    'Student No',
    'Name',
    'Class',
    'Gender',
    'Guardian',
    'Phone',
    'Status',
    ...(canManageStudents ? ['Action'] : []),
  ];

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
          <p className="mt-2 text-lg font-semibold">
            {activeTerm ? `Term ${activeTerm.term_no} (${activeTerm.academic_year})` : 'No active term'}
          </p>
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

        {canManageStudents && students.length > 0 && (
          <div
            role="region"
            aria-label="Delete students toolbar"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-card px-4 py-3"
          >
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-medium">
                {selectedIds.length > 0
                  ? `${selectedIds.length} selected`
                  : 'Select students to remove'}
              </span>
              {visibleIds.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => toggleAllVisible(!allVisibleSelected)}
                >
                  {allVisibleSelected ? 'Deselect shown' : `Select all shown (${visibleIds.length})`}
                </Button>
              )}
              {selectedIds.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => setSelectedIds([])}
                >
                  Clear selection
                </Button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={busy || selectedIds.length === 0}
                onClick={() =>
                  setPendingDelete({
                    ids: selectedIds,
                    label:
                      selectedIds.length === 1
                        ? 'the selected student'
                        : `${selectedIds.length} selected students`,
                  })
                }
              >
                <Trash2 />
                Delete selected ({selectedIds.length})
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive"
                disabled={busy}
                onClick={() =>
                  setPendingDelete({
                    ids: students.map((s) => s.id),
                    label: `all ${students.length} enrolled students`,
                  })
                }
              >
                <Trash2 />
                Remove all ({students.length})
              </Button>
            </div>
          </div>
        )}

        <DataTable
          headers={headers}
          empty={filtered.length === 0}
          emptyMessage={students.length === 0 ? 'No students yet' : 'No students match your search'}
        >
          {filtered.map((student) => {
            const fullName = `${student.first_name} ${student.last_name}`;
            return (
              <tr key={student.id}>
                {canManageStudents && (
                  <Cell>
                    <Checkbox
                      aria-label={`Select ${fullName}`}
                      checked={selectedSet.has(student.id)}
                      onCheckedChange={(checked) => toggleStudent(student.id, checked === true)}
                    />
                  </Cell>
                )}
                <Cell className="font-mono text-xs">{student.student_no}</Cell>
                <Cell className="font-medium">{fullName}</Cell>
                <Cell>{student.classes?.name ?? '—'}</Cell>
                <Cell>{student.gender}</Cell>
                <Cell>{student.guardian_name}</Cell>
                <Cell className="tabular-nums">{student.guardian_phone}</Cell>
                <Cell>
                  <Status value={student.status} />
                </Cell>
                {canManageStudents && (
                  <Cell>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${fullName}`}
                      title={`Delete ${fullName}`}
                      disabled={busy}
                      onClick={() =>
                        setPendingDelete({
                          ids: [student.id],
                          label: `${fullName} (${student.student_no})`,
                        })
                      }
                    >
                      <Trash2 className="text-destructive" />
                    </Button>
                  </Cell>
                )}
              </tr>
            );
          })}
        </DataTable>
      </section>

      <Modal
        title="Remove students?"
        open={!!pendingDelete}
        onClose={() => {
          if (!busy) setPendingDelete(null);
        }}
      >
        <p className="text-sm text-muted-foreground">
          This will permanently remove <strong>{pendingDelete?.label}</strong> along with their
          attendance and payment history. This action cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => setPendingDelete(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={busy}
            onClick={() => void confirmDelete()}
          >
            <Trash2 />
            {busy ? 'Removing…' : 'Delete permanently'}
          </Button>
        </div>
      </Modal>
    </>
  );
}
