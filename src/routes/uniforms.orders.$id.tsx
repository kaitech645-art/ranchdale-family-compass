import { createFileRoute } from '@tanstack/react-router';
import { ParentOrders } from '@/components/shop/Orders';
import { shopHead } from '@/lib/shop/model';

function OrderDetailRoute() {
  const { id } = Route.useParams();
  return <ParentOrders id={id} />;
}

export const Route = createFileRoute('/uniforms/orders/$id')({
  head: () =>
    shopHead(
      'Uniform order confirmation',
      'Your Ranchdale Academy uniform order summary and manual payment details.',
    ),
  component: OrderDetailRoute,
});
