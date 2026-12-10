import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowRight, MessageCircle, Copy, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/admin/shared';
import {
  getOfflineDemoSession,
  hasSupabaseConfig,
  isConnectionError,
} from '@/integrations/supabase/client';
import {
  cancelStoredOrder,
  placeStoredOrder,
} from '@/lib/shop/offline-parent-store';
import { parentAccountQuery, parentOrdersQuery } from '@/lib/shop/order-queries';
import { placeOrder, cancelOrder } from '@/lib/shop/orders.functions';
import { shopQuery } from '@/lib/shop/queries';
import {
  enquiryLines,
  price,
  parseOrderItems,
  orderWhatsappMessage,
  canParentCancel,
} from '@/lib/shop/model';
import { shopWhatsappLink } from '@/lib/whatsapp';
import type { Tables } from '@/integrations/supabase/types';
import { useShop, SignInPrompt, ShopSkeleton } from './shared';

export function Checkout() {
  const { user, ready } = useShop();
  return !ready ? (
    <ShopSkeleton />
  ) : !user ? (
    <SignInPrompt title="Sign in to place your order" text="Your bag is saved while you sign in." />
  ) : (
    <CheckoutForm userId={user.id} userEmail={user.email ?? ''} />
  );
}

function CheckoutForm({ userId, userEmail }: { userId: string; userEmail: string }) {
  const { data: account } = useSuspenseQuery(parentAccountQuery(userId));
  const { data: shop } = useSuspenseQuery(shopQuery);
  const { lines, clear, openBag } = useShop();
  const navigate = useNavigate();
  const client = useQueryClient();
  const place = useServerFn(placeOrder);
  const [child, setChild] = useState(account.children[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!child || !account.children.some((c) => c.id === child)) {
      setChild(account.children[0]?.id ?? '');
    }
  }, [account.children, child]);

  const resolved = enquiryLines(lines, shop.items);
  const total = resolved.reduce((t, l) => t + l.quantity * l.variant.price, 0);
  const valid = resolved.length > 0 && resolved.length === lines.length && resolved.every((l) => l.available);
  const complete = !!account.profile?.full_name && !!account.profile?.whatsapp && !!account.children.length;
  const isOffline = () => !hasSupabaseConfig() || Boolean(getOfflineDemoSession());

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
      <p className="shop-label text-primary-deep">School-direct ordering</p>
      <h1 className="mt-3 text-3xl">Place your order</h1>
      {!complete ? (
        <div className="mt-8 border-y py-8">
          <p>Add your name, WhatsApp number and child before placing an order.</p>
          <Button asChild variant="cta" className="mt-5">
            <Link to="/uniforms/account">
              Complete my account
              <ArrowRight />
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-8 border-y py-6">
            <p className="mb-3 text-sm font-medium">Choose your child</p>
            <Select label="Choose your child" value={child} onChange={setChild}>
              {account.children.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.level}
                </option>
              ))}
            </Select>
            <p className="mt-4 text-sm text-muted-foreground">
              {account.profile?.full_name} · {account.profile?.whatsapp}
            </p>
          </div>
          <div className="divide-y">
            {resolved.map((l) => (
              <div className="flex justify-between gap-4 py-5" key={`${l.id}-${l.size}`}>
                <div>
                  <p className="font-medium">{l.item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Size {l.size} · {l.quantity} × {price(l.variant.price)}
                  </p>
                </div>
                <span>{price(l.quantity * l.variant.price)}</span>
              </div>
            ))}
          </div>
          <p className="flex justify-between border-y py-5 text-xl">
            <span>Total</span>
            <strong>{price(total)}</strong>
          </p>
          {!valid && (
            <p className="mt-5 text-destructive">Your bag is empty or contains unavailable items.</p>
          )}
          <Button variant="link" onClick={openBag}>
            <ShoppingBag />
            Edit bag
          </Button>
          <p className="mt-5 text-sm text-muted-foreground">
            Pay manually by Airtel Money after the school confirms availability. No payment is taken here.
          </p>
          <Button
            variant="cta"
            className="mt-6 h-12 w-full"
            disabled={busy || !valid || !child}
            onClick={async () => {
              setBusy(true);
              setError('');
              try {
                let order: { id: string; order_number: string };
                if (isOffline()) {
                  order = placeStoredOrder(userId, child, lines, shop.items, userEmail);
                } else {
                  try {
                    order = await place({ data: { childId: child, lines } });
                  } catch (err) {
                    if (isConnectionError(err)) {
                      order = placeStoredOrder(userId, child, lines, shop.items, userEmail);
                    } else {
                      throw err;
                    }
                  }
                }
                clear();
                await client.invalidateQueries({ queryKey: ['parent-orders', userId] });
                await client.invalidateQueries({ queryKey: ['staff-uniform-orders'] });
                await client.invalidateQueries({ queryKey: ['staff-reports'] });
                await navigate({ to: '/uniforms/orders/$id', params: { id: order.id } });
              } catch (e) {
                setError(e instanceof Error ? e.message : 'Unable to place order');
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Placing order…' : 'Place order'}
            <ArrowRight />
          </Button>
        </>
      )}
      {error && (
        <p role="alert" className="mt-4 text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function ParentOrders({ id }: { id?: string }) {
  const { user, ready } = useShop();
  return !ready ? (
    <ShopSkeleton />
  ) : !user ? (
    <SignInPrompt title="My orders" text="Sign in to view your private uniform orders." />
  ) : (
    <OrderList userId={user.id} userEmail={user.email ?? ''} id={id} />
  );
}

function OrderList({
  userId,
  userEmail,
  id,
}: {
  userId: string;
  userEmail: string;
  id?: string | undefined;
}) {
  const { data: orders } = useSuspenseQuery(parentOrdersQuery(userId));
  const client = useQueryClient();
  const cancel = useServerFn(cancelOrder);
  const [busy, setBusy] = useState(false);
  const selected = id ? orders.find((o) => o.id === id) : null;
  const isOffline = () => !hasSupabaseConfig() || Boolean(getOfflineDemoSession());

  if (id) {
    return selected ? (
      <OrderDetail order={selected} />
    ) : (
      <div className="px-5 py-16 text-center">
        <h1 className="text-2xl">Order unavailable</h1>
        <Button asChild variant="link">
          <Link to="/uniforms/orders">My orders</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
      <p className="shop-label text-primary-deep">Your school collection</p>
      <h1 className="mt-3 text-3xl">My orders</h1>
      {!orders.length && (
        <div className="py-16 text-center">
          <ShoppingBag className="mx-auto mb-4 text-muted-foreground" />
          <p>No orders yet.</p>
          <Button asChild variant="link">
            <Link to="/uniforms">Shop the collection</Link>
          </Button>
        </div>
      )}
      <div className="mt-8 divide-y border-y">
        {orders.map((o) => (
          <article key={o.id} className="py-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <Link
                  to="/uniforms/orders/$id"
                  params={{ id: o.id }}
                  className="font-semibold text-primary-deep underline"
                >
                  {o.order_number}
                </Link>
                <p className="mt-2 text-sm text-muted-foreground">
                  {new Date(o.created_at).toLocaleDateString('en-GB')} · {o.child_name}
                </p>
              </div>
              <div className="text-right">
                <p className="font-semibold">{price(o.total)}</p>
                <p className="mt-2 text-xs">{o.status}</p>
              </div>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              {parseOrderItems(o.items)
                .map((i) => `${i.quantity} × ${i.name} (size ${i.size})`)
                .join(', ')}
            </p>
            {canParentCancel(o.status) && (
              <Button
                className="mt-3"
                variant="ghost"
                disabled={busy}
                onClick={async () => {
                  if (!window.confirm(`Cancel order ${o.order_number}?`)) return;
                  setBusy(true);
                  try {
                    if (isOffline()) {
                      cancelStoredOrder(userId, o.id, userEmail);
                    } else {
                      try {
                        await cancel({ data: { id: o.id } });
                      } catch (err) {
                        if (isConnectionError(err)) {
                          cancelStoredOrder(userId, o.id, userEmail);
                        } else {
                          throw err;
                        }
                      }
                    }
                    await client.invalidateQueries({ queryKey: ['parent-orders', userId] });
                    await client.invalidateQueries({ queryKey: ['staff-uniform-orders'] });
                    await client.invalidateQueries({ queryKey: ['staff-reports'] });
                    toast.success('Order cancelled');
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : 'Unable to cancel');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Cancel order
              </Button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

export function OrderItems({ order }: { order: Tables<'uniform_orders'> }) {
  return (
    <>
      <div className="divide-y">
        {parseOrderItems(order.items).map((i, n) => (
          <div key={n} className="flex justify-between gap-3 py-4 text-sm">
            <div>
              <p className="font-medium">{i.name}</p>
              <p className="mt-1 text-muted-foreground">
                Size {i.size} · {i.quantity} × {price(i.price)}
              </p>
            </div>
            <span>{price(i.quantity * i.price)}</span>
          </div>
        ))}
      </div>
      <p className="flex justify-between border-y py-5 text-xl">
        <span>Total</span>
        <strong>{price(order.total)}</strong>
      </p>
    </>
  );
}

function OrderDetail({ order }: { order: Tables<'uniform_orders'> }) {
  const {
    data: { settings },
  } = useSuspenseQuery(shopQuery);
  const summary = { ...order, items: parseOrderItems(order.items) };

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
      <p className="shop-label text-success">{order.status}</p>
      <h1 className="mt-3 text-3xl">Order {order.order_number}</h1>
      <p className="mt-4 text-sm text-muted-foreground">
        {order.parent_name} · {order.child_name}, {order.child_level}
      </p>
      <div className="mt-8">
        <OrderItems order={order} />
      </div>
      <section className="mt-10">
        <h2 className="text-2xl">Pay by Airtel Money</h2>
        {settings.airtel_name && settings.airtel_number ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-y py-5">
            <div>
              <p className="font-medium">{settings.airtel_name}</p>
              <p className="mt-1 text-lg">{settings.airtel_number}</p>
            </div>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(settings.airtel_number);
                  toast.success('Number copied');
                } catch {
                  toast.error('Please copy the number manually');
                }
              }}
            >
              <Copy />
              Copy number
            </Button>
          </div>
        ) : (
          <p className="mt-5 text-sm text-muted-foreground">
            Ask the school for the confirmed Airtel Money name and number before paying.
          </p>
        )}
        <ol className="mt-6 list-decimal space-y-3 pl-5 text-sm text-muted-foreground">
          <li>Send your order to the school on WhatsApp to confirm availability and total.</li>
          <li>Confirm the account name shown on Airtel Money before sending money.</li>
          <li>Send proof of payment with your order number.</li>
          <li>Collect at school once your order is ready.</li>
        </ol>
        <div className="mt-8 grid gap-3">
          {(['order', 'proof'] as const).map((kind) => (
            <Button
              key={kind}
              asChild
              variant={kind === 'order' ? 'cta' : 'outline'}
              className="h-auto min-h-12 whitespace-normal"
            >
              <a
                href={shopWhatsappLink(settings.whatsapp_number, orderWhatsappMessage(summary, kind))}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle />
                {kind === 'order' ? 'Send order on WhatsApp' : 'Send proof of payment on WhatsApp'}
              </a>
            </Button>
          ))}
        </div>
        <p className="mt-6 whitespace-pre-line text-sm text-muted-foreground">
          {settings.collection_info || 'Collection days and times will be confirmed by the school.'}
        </p>
      </section>
      <Button asChild variant="link" className="mt-8">
        <Link to="/uniforms/orders">Back to my orders</Link>
      </Button>
    </div>
  );
}
