import { useEffect, useState } from 'react';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Download, Printer, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PageHeading, Select, Field } from '@/components/admin/shared';
import {
  getOfflineDemoSession,
  hasSupabaseConfig,
  isConnectionError,
} from '@/integrations/supabase/client';
import {
  subscribeStoredParents,
  updateStoredStaffOrder,
} from '@/lib/shop/offline-parent-store';
import { staffOrdersQuery } from '@/lib/shop/order-queries';
import { updateStaffOrder } from '@/lib/shop/orders.functions';
import { orderStatuses, price, parseOrderItems, type OrderStatus } from '@/lib/shop/model';
import { toCSV, downloadFile } from '@/lib/admin/csv';
import type { Tables } from '@/integrations/supabase/types';
import emblem from '@/assets/ranchdale-emblem.png';
import { meQuery } from '@/lib/admin/queries';
import { canManageShop } from '@/lib/admin/roles';
import { OrderItems } from './Orders';

export function StaffOrders() {
  const { data: me } = useSuspenseQuery(meQuery);
  const editable = canManageShop(me.roles);
  const { data } = useSuspenseQuery(staffOrdersQuery);
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState('');

  useEffect(() => {
    return subscribeStoredParents(() => {
      void client.invalidateQueries({ queryKey: ['staff-uniform-orders'] });
    });
  }, [client]);

  const items = data.orders.filter(
    (o) =>
      (!status || o.status === status) &&
      `${o.order_number} ${o.parent_name} ${o.child_name}`.toLowerCase().includes(search.toLowerCase()),
  );
  const order = data.orders.find((o) => o.id === selected);

  return (
    <>
      <div className="no-print">
        <PageHeading title="Uniform orders" subtitle={`${data.orders.length} orders`}>
          <Button
            variant="outline"
            onClick={() =>
              downloadFile(
                'ranchdale-uniform-orders.csv',
                toCSV(
                  ['Order', 'Date', 'Parent', 'WhatsApp', 'Child', 'Class', 'Items', 'Total ZMW', 'Status'],
                  items.map((o) => [
                    o.order_number,
                    o.created_at,
                    o.parent_name,
                    o.parent_whatsapp,
                    o.child_name,
                    o.child_level,
                    parseOrderItems(o.items)
                      .map((i) => `${i.quantity}x ${i.name} size ${i.size}`)
                      .join('; '),
                    o.total,
                    o.status,
                  ]),
                ),
              )
            }
          >
            <Download />
            Export CSV
          </Button>
        </PageHeading>
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          <Input
            aria-label="Search orders"
            placeholder="Order number or parent name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select label="Order status filter" value={status} onChange={setStatus}>
            <option value="">All statuses</option>
            {orderStatuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </div>
        <div className="divide-y border-y">
          {items.map((o) => (
            <Button
              key={o.id}
              variant="ghost"
              className="h-auto w-full justify-between gap-4 whitespace-normal rounded-none px-2 py-5 text-left"
              onClick={() => setSelected(o.id)}
            >
              <span className="min-w-0">
                <strong className="block">
                  {o.order_number} · {o.parent_name}
                </strong>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {o.child_name} · {new Date(o.created_at).toLocaleDateString('en-GB')}
                </span>
              </span>
              <span className="shrink-0 text-right">
                {price(o.total)}
                <span className="mt-1 block text-xs">{o.status}</span>
              </span>
            </Button>
          ))}
        </div>
        {!items.length && <p className="py-12 text-center text-muted-foreground">No orders found.</p>}
      </div>
      {order && (
        <StaffOrderDetail
          key={`${order.id}-${order.updated_at}`}
          editable={editable}
          order={order}
          notes={data.notes.find((n) => n.order_id === order.id)?.notes ?? ''}
        />
      )}
    </>
  );
}

function StaffOrderDetail({
  order,
  notes,
  editable,
}: {
  order: Tables<'uniform_orders'>;
  notes: string;
  editable: boolean;
}) {
  const [status, setStatus] = useState<OrderStatus>(
    orderStatuses.find((s) => s === order.status) ?? 'Awaiting payment',
  );
  const [text, setText] = useState(notes);
  const [busy, setBusy] = useState(false);
  const update = useServerFn(updateStaffOrder);
  const client = useQueryClient();
  const isOffline = () => !hasSupabaseConfig() || Boolean(getOfflineDemoSession());

  return (
    <section className="mt-10 border-t pt-8 print:mt-0 print:border-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src={emblem} className="size-12 object-contain" alt="Ranchdale Academy logo" />
          <h2 className="text-2xl">Order {order.order_number}</h2>
        </div>
        <Button variant="outline" className="no-print" onClick={() => window.print()}>
          <Printer />
          Print order slip
        </Button>
      </div>
      <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Parent</dt>
          <dd className="mt-1">
            {order.parent_name} · {order.parent_whatsapp}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Child</dt>
          <dd className="mt-1">
            {order.child_name} · {order.child_level} · {order.child_gender}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Placed</dt>
          <dd>{new Date(order.created_at).toLocaleString('en-GB')}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Status</dt>
          <dd>{order.status}</dd>
        </div>
      </dl>
      <div className="mt-6">
        <OrderItems order={order} />
      </div>
      {editable ? (
        <form
          className="no-print mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              if (isOffline()) {
                updateStoredStaffOrder(order.id, status, text);
              } else {
                try {
                  await update({ data: { id: order.id, status, notes: text } });
                  updateStoredStaffOrder(order.id, status, text);
                } catch (err) {
                  if (isConnectionError(err)) {
                    updateStoredStaffOrder(order.id, status, text);
                  } else {
                    throw err;
                  }
                }
              }
              await client.invalidateQueries({ queryKey: ['staff-uniform-orders'] });
              await client.invalidateQueries({ queryKey: ['parent-orders'] });
              await client.invalidateQueries({ queryKey: ['staff-reports'] });
              toast.success('Order updated');
            } catch (e) {
              toast.error(e instanceof Error ? e.message : 'Unable to save order');
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Order status">
            <Select
              label="Order status"
              value={status}
              onChange={(s) => setStatus(orderStatuses.find((v) => v === s) ?? 'Awaiting payment')}
            >
              {orderStatuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label="Internal notes">
            <Textarea maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <Button disabled={busy}>
            <Save />
            {busy ? 'Saving…' : 'Save order'}
          </Button>
        </form>
      ) : (
        <div className="mt-6 border-t pt-4 text-sm">
          <h3>Internal notes</h3>
          <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{notes || 'No notes.'}</p>
        </div>
      )}
    </section>
  );
}
