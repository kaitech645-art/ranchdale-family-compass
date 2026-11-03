// Money is Zambian Kwacha (ZMW), written the local way: "K 5,300.00".
export function formatZMW(amount: number | string | null | undefined): string {
  const n = Number(amount ?? 0);
  const abs = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${n < 0 ? "-" : ""}K ${abs}`;
}

export function formatZMWShort(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) return `K ${(amount / 1_000_000).toFixed(1)}m`;
  if (Math.abs(amount) >= 1_000) return `K ${(amount / 1_000).toFixed(amount >= 100_000 ? 0 : 1)}k`;
  return `K ${amount.toFixed(0)}`;
}

/** Today's date in the browser's local time zone, as YYYY-MM-DD. */
export function todayISO(): string {
  return toISODate(new Date());
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function termLabel(t: { academic_year: number; term_no: number }): string {
  return `Term ${t.term_no} ${t.academic_year}`;
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  mobile_money: "Mobile money",
  bank: "Bank",
};

export function fullName(p: { first_name: string; last_name: string; title?: string | null }): string {
  return [p.title, p.first_name, p.last_name].filter(Boolean).join(" ");
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((w) => w && !w.endsWith("."))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}
