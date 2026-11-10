import { createFileRoute, redirect } from '@tanstack/react-router';

// Friendly address: /admin sends staff to the dashboard (or sign-in if signed out).
export const Route = createFileRoute('/admin')({
  beforeLoad: () => {
    throw redirect({ to: '/dashboard', replace: true });
  },
});
