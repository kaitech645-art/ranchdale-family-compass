import type { QueryClient } from '@tanstack/react-query';
import { meQuery } from './queries';
import { canView, type ModuleKey } from './roles';

export function adminHead(name: string) {
  const title = `${name} | Ranchdale staff`;
  const description = `Ranchdale Academy staff administration — ${name.toLowerCase()}.`;
  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  };
}

export async function loadModule(queryClient: QueryClient, module: ModuleKey) {
  const me = await queryClient.ensureQueryData(meQuery);
  if (!canView(me.roles, module)) {
    throw new Error('You do not have permission to view this section.');
  }
  return me;
}
