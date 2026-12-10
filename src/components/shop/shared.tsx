import { createContext, useContext, useState, useEffect } from 'react';
import {
  Link,
  Outlet,
  useNavigate,
  useLocation,
  useRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import {
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  MessageCircle,
  ArrowLeft,
  Search,
  User as UserIcon,
  ShieldCheck,
  MapPin,
  Smartphone,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { supabase } from '@/integrations/supabase/client';
import emblem from '@/assets/ranchdale-emblem.png';
import shirt from '@/assets/uniform-sample-shirt.jpg';
import skirt from '@/assets/uniform-sample-skirt.jpg';
import trousers from '@/assets/uniform-sample-trousers.jpg';
import jersey from '@/assets/uniform-sample-jersey.jpg';
import tracksuit from '@/assets/uniform-sample-tracksuit.jpg';
import pe from '@/assets/uniform-sample-pe.jpg';
import { shopQuery } from '@/lib/shop/queries';
import {
  defaultSettings,
  enquiryLines,
  enquiryMessage,
  price,
  type Item,
  type EnquiryLine,
} from '@/lib/shop/model';
import { shopWhatsappLink, toWhatsappNumber, SCHOOL_PHONE_DISPLAY } from '@/lib/whatsapp';

const samples: Record<string, string> = { shirt, skirt, trousers, jersey, tracksuit, pe };
export function itemPhotos(item: Item) {
  return item.photoUrls.length
    ? item.photoUrls
    : item.sample_photo && samples[item.sample_photo]
      ? [samples[item.sample_photo]]
      : [];
}
export function ProductPhoto({ item, className = '' }: { item: Item; className?: string }) {
  const src = itemPhotos(item)[0];
  return src ? (
    <img
      src={src}
      width={512}
      height={512}
      alt={item.name}
      loading="lazy"
      decoding="async"
      className={`h-full w-full object-cover ${className}`}
    />
  ) : (
    <div className="grid h-full min-h-32 place-items-center bg-muted text-muted-foreground">
      <ShoppingBag className="size-10" />
    </div>
  );
}
export function StockBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
        status === 'In stock'
          ? 'text-success'
          : status === 'Low stock'
            ? 'text-primary-deep'
            : 'text-muted-foreground'
      }`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

type ShopCtx = {
  add: (item: Item, size: string, quantity: number) => void;
  lines: EnquiryLine[];
  clear: () => void;
  user: User | null;
  ready: boolean;
  openBag: () => void;
};
const ShopContext = createContext<ShopCtx>({
  add: () => {},
  lines: [],
  clear: () => {},
  user: null,
  ready: false,
  openBag: () => {},
});
export const useEnquiry = () => useContext(ShopContext);
export const useShop = useEnquiry;

export function TrustStrip() {
  return (
    <div className="border-y bg-card">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-5 py-6 text-sm sm:grid-cols-3 sm:px-8">
        {[
          [ShieldCheck, 'Official Ranchdale Academy uniform'],
          [MapPin, 'Collect at school'],
          [Smartphone, 'Pay by Airtel Money'],
        ].map(([Icon, label]) => {
          const I = Icon as typeof ShieldCheck;
          return (
            <p key={label as string} className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full bg-primary-soft text-primary-deep">
                <I className="size-4" />
              </span>
              {label as string}
            </p>
          );
        })}
      </div>
    </div>
  );
}

export function ShopLayout() {
  const { data } = useSuspenseQuery(shopQuery);
  const navigate = useNavigate();
  const location = useLocation();
  const [lines, setLines] = useState<EnquiryLine[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('ranchdale-uniform-enquiry') ?? '[]');
      if (Array.isArray(stored)) {
        setLines(
          stored.filter(
            (l) =>
              typeof l.id === 'string' &&
              typeof l.size === 'string' &&
              Number.isInteger(l.quantity) &&
              l.quantity > 0,
          ),
        );
      }
    } catch {
      /* ignore malformed bag storage */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem('ranchdale-uniform-enquiry', JSON.stringify(lines));
  }, [lines, loaded]);

  useEffect(() => {
    let active = true;
    void supabase.auth
      .getUser()
      .then(({ data: authData }) => {
        if (!active) return;
        setUser(authData.user ?? null);
        setReady(true);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setReady(true);
      });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setReady(true);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const resolved = enquiryLines(lines, data.items);
  const total = resolved
    .filter((l) => l.available)
    .reduce((t, l) => t + l.quantity * l.variant.price, 0);
  const stale = resolved.length !== lines.length || resolved.some((l) => !l.available);
  const count = lines.reduce((t, l) => t + l.quantity, 0);
  const whatsappPhone = toWhatsappNumber(data.settings.whatsapp_number)
    ? data.settings.whatsapp_number
    : defaultSettings.whatsapp_number;

  function change(id: string, size: string, quantity: number) {
    setLines((old) =>
      quantity <= 0
        ? old.filter((l) => l.id !== id || l.size !== size)
        : old.map((l) => (l.id === id && l.size === size ? { ...l, quantity: Math.min(quantity, 50) } : l)),
    );
  }

  function add(item: Item, size: string, quantity: number) {
    const variant = item.sizes.find((s) => s.label === size);
    if (!variant || variant.status === 'Out of stock') return;
    setLines((old) => {
      const found = old.find((l) => l.id === item.id && l.size === size);
      return found
        ? old.map((l) => (l === found ? { ...l, quantity: Math.min(l.quantity + quantity, 50) } : l))
        : [...old, { id: item.id, size, quantity }];
    });
    setOpen(true);
  }

  function search(e: React.FormEvent) {
    e.preventDefault();
    setSearching(false);
    void navigate({ to: '/uniforms', search: q.trim() ? { q: q.trim() } : {} });
  }

  const disabled = !resolved.length || stale;

  return (
    <ShopContext.Provider value={{ add, lines, clear: () => setLines([]), user, ready, openBag: () => setOpen(true) }}>
      <div className="shop-theme min-h-dvh bg-background text-foreground">
        <div className="bg-ink px-4 py-2 text-center text-[11px] uppercase tracking-[0.14em] text-ink-foreground">
          Collect at school · Pay by Airtel Money
        </div>
        <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
            <Link to="/uniforms" className="flex min-w-0 items-center gap-2.5">
              <img
                src={emblem}
                alt="Ranchdale Academy logo"
                width={44}
                height={44}
                className="size-10 shrink-0 object-contain sm:size-11"
              />
              <div className="min-w-0 leading-tight">
                <span className="block truncate font-display text-base sm:text-lg">Ranchdale Academy</span>
                <span className="shop-label block text-[9px] text-muted-foreground">Uniform shop</span>
              </div>
            </Link>
            <form onSubmit={search} className="relative hidden max-w-xs flex-1 md:block">
              <Search className="absolute left-4 top-3 size-4 text-muted-foreground" />
              <input
                aria-label="Search uniforms"
                placeholder="Search uniforms"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="shop-select pl-10"
              />
            </form>
            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Search"
                onClick={() => setSearching(!searching)}
              >
                <Search />
              </Button>
              <Button asChild variant="ghost" size="icon" aria-label={user ? 'My account' : 'Sign in'}>
                <Link to="/uniforms/account">
                  <UserIcon />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                aria-label={`My bag (${count})`}
                onClick={() => setOpen(true)}
              >
                <ShoppingBag />
                {count > 0 && (
                  <span
                    key={count}
                    className="shop-pop absolute right-0.5 top-0.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground"
                  >
                    {count}
                  </span>
                )}
              </Button>
            </div>
          </div>
          {searching && (
            <form onSubmit={search} className="border-t px-4 py-3 md:hidden">
              <input
                autoFocus
                aria-label="Search uniforms"
                placeholder="Search uniforms"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="shop-select"
              />
            </form>
          )}
        </header>
        <main key={location.pathname} className="shop-page">
          <Outlet />
        </main>
        <footer className="mt-16 border-t bg-ink text-ink-foreground">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
            <div>
              <img src={emblem} alt="Ranchdale Academy logo" width={56} height={56} className="size-14 object-contain" />
              <p className="mt-4 font-display text-xl">Ranchdale Academy</p>
              <p className="mt-1 text-sm italic text-ink-muted">Where Fluency Meets Excellence</p>
            </div>
            <div className="flex flex-col gap-3 text-sm">
              <p className="shop-label text-ink-muted">Shop</p>
              <Link to="/uniforms">Uniform collection</Link>
              <Link to="/uniforms/how-to-order">How to order &amp; pay</Link>
              <Link to="/uniforms/orders">My orders</Link>
              <Link to="/uniforms/account">My account</Link>
            </div>
            <div className="flex flex-col gap-3 text-sm">
              <p className="shop-label text-ink-muted">Visit</p>
              <p>Ranchdale area, near Obama, Lusaka</p>
              <a href="mailto:ranchdalea@gmail.com">ranchdalea@gmail.com</a>
              <a
                href={shopWhatsappLink(whatsappPhone, 'Hello Ranchdale Academy, I have a question about uniforms.')}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp {SCHOOL_PHONE_DISPLAY}
              </a>
            </div>
            <div className="flex flex-col gap-3 text-sm">
              <p className="shop-label text-ink-muted">School</p>
              <a href={data.settings.website_url || '/'} className="inline-flex items-center gap-2">
                <ArrowLeft className="size-4" />
                School website
              </a>
              <Link to="/staff/login" className="text-xs text-ink-muted">
                Staff login
              </Link>
            </div>
          </div>
          <p className="border-t border-ink-line py-5 text-center text-xs text-ink-muted">
            © {new Date().getFullYear()} Ranchdale Academy
          </p>
        </footer>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent className="shop-theme flex w-full flex-col overflow-y-auto bg-background sm:max-w-md">
            <SheetTitle className="font-display text-2xl font-medium">Your bag</SheetTitle>
            <SheetDescription>
              {count} {count === 1 ? 'item' : 'items'} · availability confirmed by the school
            </SheetDescription>
            <div className="flex-1 py-4">
              {!lines.length ? (
                <div className="py-16 text-center text-muted-foreground">
                  <ShoppingBag className="mx-auto mb-4 size-10" />
                  Your bag is empty.
                  <Button asChild variant="link" className="mt-2 block">
                    <Link to="/uniforms" onClick={() => setOpen(false)}>
                      Shop the collection
                    </Link>
                  </Button>
                </div>
              ) : (
                resolved.map((l) => (
                  <div key={`${l.id}-${l.size}`} className="flex gap-4 border-b py-4">
                    <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                      <ProductPhoto item={l.item} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{l.item.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Size {l.size} · {price(l.variant.price)} each
                      </p>
                      {!l.available && (
                        <p className="mt-1 text-xs text-destructive">No longer available — remove this item</p>
                      )}
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-1 rounded-full border">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8 rounded-full"
                            aria-label={`Decrease ${l.item.name}`}
                            onClick={() => change(l.id, l.size, l.quantity - 1)}
                          >
                            <Minus />
                          </Button>
                          <span className="w-5 text-center text-sm">{l.quantity}</span>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8 rounded-full"
                            aria-label={`Increase ${l.item.name}`}
                            onClick={() => change(l.id, l.size, l.quantity + 1)}
                          >
                            <Plus />
                          </Button>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Remove ${l.item.name}`}
                          onClick={() => change(l.id, l.size, 0)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            {stale && (
              <div className="mb-3 text-sm text-destructive">
                Some items have changed.{' '}
                <Button
                  variant="link"
                  className="h-auto p-0"
                  onClick={() =>
                    setLines(
                      lines.filter((l) => resolved.some((r) => r.id === l.id && r.size === l.size && r.available)),
                    )
                  }
                >
                  Remove unavailable items
                </Button>
              </div>
            )}
            <div className="flex justify-between border-t py-4 text-lg">
              <span>Total</span>
              <span className="font-semibold">{price(total)}</span>
            </div>
            <Button
              variant="cta"
              className="h-12 w-full rounded-full"
              disabled={disabled}
              onClick={() => {
                setOpen(false);
                void navigate({ to: '/uniforms/checkout' });
              }}
            >
              Place order
              <ArrowRight />
            </Button>
            <Button
              asChild
              variant="ghost"
              className={`mt-2 w-full ${disabled ? 'pointer-events-none opacity-50' : ''}`}
            >
              <a
                href={shopWhatsappLink(whatsappPhone, enquiryMessage(resolved))}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={disabled}
              >
                <MessageCircle />
                Or ask on WhatsApp first
              </a>
            </Button>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              No online payment. Pay by Airtel Money after ordering.
            </p>
          </SheetContent>
        </Sheet>
      </div>
    </ShopContext.Provider>
  );
}

export function ShopSkeleton() {
  return (
    <div className="shop-theme min-h-dvh bg-background">
      <div className="h-8 bg-ink" />
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <div className="shop-skeleton h-56 sm:h-80" />
        <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i}>
              <div className="shop-skeleton aspect-[4/5]" />
              <div className="shop-skeleton mt-3 h-4 w-3/4" />
              <div className="shop-skeleton mt-2 h-3 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ShopError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    console.error(
      '[Uniform Shop Error]',
      error instanceof Error ? error.message : String(error),
    );
  }, [error]);

  return (
    <div className="shop-theme mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="text-2xl font-semibold">We couldn&apos;t load the uniform shop right now</h1>
      <p role="alert" className="mt-4 text-muted-foreground">
        Please try again in a moment, or message the school on WhatsApp for help with your uniform enquiry.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          variant="cta"
          onClick={() => {
            void queryClient.invalidateQueries({ queryKey: ['uniform-shop'] });
            void router.invalidate();
            reset();
          }}
        >
          <RefreshCw />
          Try again
        </Button>
        <Button asChild variant="outline">
          <a
            href={shopWhatsappLink(
              defaultSettings.whatsapp_number,
              'Hello Ranchdale Academy, I need help ordering school uniforms.',
            )}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle />
            Message the school on WhatsApp
          </a>
        </Button>
      </div>
    </div>
  );
}

export function ShopMissing() {
  return <div className="px-5 py-24 text-center">This uniform is not available.</div>;
}

export function SignInPrompt({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-md px-5 py-20 text-center">
      <UserIcon className="mx-auto size-10 text-primary" />
      <h1 className="mt-5 text-3xl">{title}</h1>
      <p className="mt-3 text-muted-foreground">{text}</p>
      <div className="mt-7 flex flex-col items-center gap-3">
        <Button asChild variant="cta" className="h-12 rounded-full px-8">
          <Link to="/uniforms/account">Sign in or create account</Link>
        </Button>
      </div>
    </div>
  );
}
