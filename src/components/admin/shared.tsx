import type { ReactNode } from 'react';
import { useRouter } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Search, Inbox, ArrowUpDown, Loader2 } from 'lucide-react';

export function PageHeading({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Ranchdale Academy / Administration</p>
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <div className="flex flex-wrap gap-2 no-print">{children}</div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

export function Select({
  label,
  value,
  onChange,
  children,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className="h-9 min-w-0 rounded-md border border-input bg-background px-3 text-sm"
    >
      {children}
    </select>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search names or numbers…',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative min-w-0 flex-1">
      <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
      <Input
        aria-label="Search records"
        className="pl-9"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function DataTable({
  headers,
  children,
  empty = false,
  emptyMessage = 'No records found',
}: {
  headers: ReactNode[];
  children: ReactNode;
  empty?: boolean;
  emptyMessage?: string;
}) {
  return (
    <div className="overflow-x-auto border-y border-border bg-card">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/70 text-xs uppercase text-muted-foreground">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
      {empty && (
        <div className="py-14 text-center text-muted-foreground">
          <Inbox className="mx-auto mb-3 size-7" />
          <p>{emptyMessage}</p>
        </div>
      )}
    </div>
  );
}

export function SortHeader({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" className="-ml-3" onClick={onClick}>
      {children}
      <ArrowUpDown className="size-3" />
    </Button>
  );
}

export function Cell({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 ${className}`}>{children}</td>;
}

export function Status({ value }: { value: string }) {
  const tone = ['active', 'present', 'permanent'].includes(value)
    ? 'bg-success-soft text-success'
    : ['absent', 'suspended', 'withdrawn'].includes(value)
      ? 'bg-danger-soft text-destructive'
      : 'bg-warning-soft text-warning';
  return <span className={`inline-flex rounded px-2 py-1 text-xs font-semibold capitalize ${tone}`}>{value.replace('_', ' ')}</span>;
}

export function Modal({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function Pending() {
  return (
    <div className="flex min-h-60 items-center justify-center gap-3 text-muted-foreground">
      <Loader2 className="size-5 animate-spin" />
      Loading school records…
    </div>
  );
}

export function ModuleError({ error }: { error: unknown }) {
  const router = useRouter();
  return (
    <div role="alert" className="p-6">
      <h1 className="text-xl font-bold">Unable to refresh live records</h1>
      <p className="my-3 text-muted-foreground">{error instanceof Error ? error.message : String(error)}</p>
      <Button onClick={() => void router.invalidate()}>Try again</Button>
    </div>
  );
}

export function Missing() {
  return <p className="p-6">Record not found.</p>;
}

export function checkResult(result: { error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message);
}
