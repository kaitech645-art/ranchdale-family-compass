import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useLocation } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard,
  ClipboardCheck,
  Wallet,
  Menu,
  X,
  Moon,
  Sun,
  LogOut,
  Search,
  ArrowUpRight,
  ShoppingBag,
  Settings,
  KeyRound,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { meQuery } from '@/lib/admin/queries';
import { canView, canManageShop, canReadOrders, primaryRole, ROLE_LABELS, type ModuleKey } from '@/lib/admin/roles';
import { useAdminTheme } from '@/hooks/use-admin-theme';
import { signOutOfflineDemo, supabase } from '@/integrations/supabase/client';
import emblem from '@/assets/ranchdale-emblem.png';
import { toast } from 'sonner';

const nav = [
  { to: '/dashboard', label: 'Overview & Students', key: 'overview', icon: LayoutDashboard },
  { to: '/staff', label: 'Uniform inventory', key: 'shop', icon: ShoppingBag },
  { to: '/staff/orders', label: 'Orders', key: 'orders', icon: ClipboardCheck },
  { to: '/staff/reports', label: 'Reports', key: 'reports', icon: Wallet },
  { to: '/staff/settings', label: 'Shop settings', key: 'shop', icon: Settings },
  { to: '/staff/password', label: 'Change password', key: 'account', icon: KeyRound },
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const { data: me } = useSuspenseQuery(meQuery);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { dark, toggle } = useAdminTheme();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const role = primaryRole(me.roles);
  const visibleNav = nav.filter((n) =>
    n.key === 'shop'
      ? canManageShop(me.roles)
      : n.key === 'orders' || n.key === 'account'
        ? canReadOrders(me.roles)
        : canView(me.roles, n.key as ModuleKey),
  );

  async function logout() {
    await queryClient.cancelQueries();
    queryClient.clear();
    signOutOfflineDemo();
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(error.message);
      return;
    }
    await navigate({ to: '/staff/login', replace: true });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = search.trim();
    void navigate({
      to: '/dashboard',
      search: trimmed ? { q: trimmed } : {},
    });
  }

  const sidebar = (
    <>
      <div className="flex items-center gap-3 border-b border-sidebar-border px-6 py-7">
        <img src={emblem} alt="Ranchdale Academy logo" className="size-12 object-contain" />
        <div>
          <span className="font-display text-lg font-bold text-primary">RANCHDALE</span>
          <p className="text-xs tracking-[0.25em] text-[color:var(--chart-3)]">STAFF PORTAL</p>
        </div>
      </div>
      <p className="px-6 pb-3 pt-7 text-xs font-semibold uppercase text-sidebar-foreground/50">School management</p>
      <nav className="space-y-1 px-3">
        {visibleNav.map((n) => (
          <Button
            key={n.to}
            asChild
            variant="ghost"
            className={`h-11 w-full justify-start px-3 ${
              location.pathname === n.to
                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                : 'text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
            }`}
          >
            <Link to={n.to} onClick={() => setOpen(false)}>
              <n.icon className="mr-1" />
              {n.label}
            </Link>
          </Button>
        ))}
      </nav>
      <div className="mt-auto border-t border-sidebar-border p-4">
        <Button
          asChild
          variant="ghost"
          className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <Link to="/">
            <ArrowUpRight />
            School website
          </Link>
        </Button>
        <div className="mt-4 flex items-center gap-3 px-2">
          <div className="grid size-9 shrink-0 place-items-center rounded-full bg-sidebar-accent text-sm font-bold">
            {me.fullName[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{me.fullName}</p>
            <p className="text-xs text-sidebar-foreground/60">{role ? ROLE_LABELS[role] : 'Staff'}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          className="mt-3 w-full justify-start text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={() => void logout()}
        >
          <LogOut />
          Sign out
        </Button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        {sidebar}
      </aside>
      {open && (
        <div className="no-print fixed inset-0 z-50 bg-foreground/40 lg:hidden">
          <aside className="flex h-full w-64 flex-col bg-sidebar text-sidebar-foreground">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close menu"
              className="absolute left-52 top-2"
              onClick={() => setOpen(false)}
            >
              <X />
            </Button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="min-w-0 lg:ml-60 print:ml-0">
        <header className="no-print flex min-h-20 items-center justify-between gap-4 border-b bg-card px-4 sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Button variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden" onClick={() => setOpen(true)}>
              <Menu />
            </Button>
            <form className="relative w-full max-w-sm" onSubmit={handleSearchSubmit}>
              <Search className="absolute left-0 top-2.5 size-4 text-muted-foreground" />
              <Input
                className="border-none bg-transparent pl-7 shadow-none"
                aria-label="Search students"
                placeholder="Search students…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </form>
          </div>
          <span className="hidden text-xs text-muted-foreground md:block">Lusaka, Zambia</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={dark ? 'Light mode' : 'Dark mode'}
            onClick={toggle}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        </header>
        <main className="mx-auto max-w-screen-2xl p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
