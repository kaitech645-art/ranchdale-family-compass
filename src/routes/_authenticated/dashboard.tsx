import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { meQuery } from '@/lib/admin/queries';
import { adminHead, loadModule } from '@/lib/admin/page';
import { PageHeading, ModuleError, Missing } from '@/components/admin/shared';
export const Route = createFileRoute('/_authenticated/dashboard')({
  head: () => adminHead('Overview'),
  loader: ({ context }) => loadModule(context.queryClient,'overview'),
  errorComponent: ({ error }) => <ModuleError error={error} />,
  notFoundComponent: Missing,
  component: Overview,
});
function Overview() {
  const { data: me } = useSuspenseQuery(meQuery);
  return <PageHeading title={`Welcome, ${me.fullName}`} subtitle="The full school overview, students, attendance and fees screens are still being built." />;
}
