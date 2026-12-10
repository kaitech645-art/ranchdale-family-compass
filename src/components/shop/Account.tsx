import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { LogOut, Plus, Pencil, Trash2, Save, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { hasSupabaseConfig, supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, Select } from '@/components/admin/shared';
import { parentAccountQuery } from '@/lib/shop/order-queries';
import { saveParentProfile, saveChild, deleteChild } from '@/lib/shop/orders.functions';
import { childSchema, parentProfileSchema } from '@/lib/shop/model';
import { authReturnUrl } from '@/lib/site-links';
import { useShop, ShopSkeleton } from './shared';
import type { z } from 'zod';

export function Account() {
  const { user, ready } = useShop();
  return !ready ? (
    <ShopSkeleton />
  ) : user ? (
    <Profile
      key={user.id}
      userId={user.id}
      userEmail={user.email ?? ''}
      initialFullName={
        typeof user.user_metadata?.['full_name'] === 'string' ? user.user_metadata['full_name'] : ''
      }
      initialWhatsapp={
        typeof user.user_metadata?.['whatsapp'] === 'string' ? user.user_metadata['whatsapp'] : ''
      }
    />
  ) : (
    <ParentAuth />
  );
}

function ParentAuth() {
  const client = useQueryClient();
  const saveProfile = useServerFn(saveParentProfile);
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (!hasSupabaseConfig()) {
        throw new Error('Parent accounts are temporarily unavailable. Please try again later.');
      }

      if (mode === 'forgot') {
        const r = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: authReturnUrl('/reset-password', window.location.origin),
        });
        if (r.error) throw r.error;
        setMessage('If an account exists, a password reset link will arrive by email.');
      } else if (mode === 'signup') {
        const cleanProfile = parentProfileSchema.parse({
          full_name: fullName,
          whatsapp: whatsapp.replace(/\s/g, ''),
        });
        const r = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: authReturnUrl('/uniforms/account', window.location.origin),
            data: {
              full_name: cleanProfile.full_name,
              whatsapp: cleanProfile.whatsapp,
            },
          },
        });
        if (r.error) throw r.error;

        if (r.data.session && r.data.user) {
          await saveProfile({ data: cleanProfile });
          await client.invalidateQueries({ queryKey: ['parent-account', r.data.user.id] });
          await client.invalidateQueries({ queryKey: ['parent-orders', r.data.user.id] });
        } else {
          setMessage('Check your email and confirm your account before signing in.');
        }
      } else {
        const r = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (r.error) throw r.error;
        if (r.data.user) {
          await client.invalidateQueries({ queryKey: ['parent-account', r.data.user.id] });
          await client.invalidateQueries({ queryKey: ['parent-orders', r.data.user.id] });
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-5 py-14 sm:py-20">
      <p className="shop-label text-primary-deep">Your school collection</p>
      <h1 className="mt-3 text-3xl">
        {mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Welcome back'}
      </h1>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {mode === 'signup' && (
          <>
            <Field label="Parent name">
              <Input
                type="text"
                autoComplete="name"
                maxLength={120}
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </Field>
            <Field label="WhatsApp number">
              <Input
                type="tel"
                autoComplete="tel"
                placeholder="e.g. 0972235211"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value.replace(/\s/g, ''))}
                required
              />
            </Field>
          </>
        )}
        <Field label="Email address">
          <Input
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        {mode !== 'forgot' && (
          <Field label="Password">
            <Input
              type="password"
              minLength={8}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Field>
        )}
        {mode === 'signup' && (
          <p className="text-xs text-muted-foreground">We use your details only to process your uniform orders.</p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="text-sm text-success">
            {message}
          </p>
        )}
        <Button variant="cta" className="h-12 w-full" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}
          <ArrowRight />
        </Button>
      </form>
      <div className="mt-4 flex flex-wrap justify-between gap-2">
        <Button
          variant="link"
          onClick={() => {
            setMode(mode === 'signup' ? 'login' : 'signup');
            setError('');
            setMessage('');
          }}
        >
          {mode === 'signup' ? 'Already have an account? Sign in' : 'Create account'}
        </Button>
        <Button
          variant="link"
          onClick={() => {
            setMode(mode === 'forgot' ? 'login' : 'forgot');
            setError('');
            setMessage('');
          }}
        >
          {mode === 'forgot' ? 'Back to sign in' : 'Forgot password?'}
        </Button>
      </div>
    </div>
  );
}

function Profile({
  userId,
  userEmail,
  initialFullName,
  initialWhatsapp,
}: {
  userId: string;
  userEmail: string;
  initialFullName: string;
  initialWhatsapp: string;
}) {
  const { data } = useSuspenseQuery(parentAccountQuery(userId));
  const client = useQueryClient();
  const save = useServerFn(saveParentProfile);
  const saveKid = useServerFn(saveChild);
  const remove = useServerFn(deleteChild);
  const [name, setName] = useState(data.profile?.full_name ?? initialFullName);
  const [phone, setPhone] = useState(data.profile?.whatsapp ?? initialWhatsapp);
  const [child, setChild] = useState<z.infer<typeof childSchema> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setName(data.profile?.full_name ?? initialFullName);
    setPhone(data.profile?.whatsapp ?? initialWhatsapp);
  }, [data.profile?.full_name, data.profile?.whatsapp, initialFullName, initialWhatsapp]);

  async function perform(fn: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try {
      await fn();
      await client.invalidateQueries({ queryKey: ['parent-account', userId] });
      await client.invalidateQueries({ queryKey: ['staff-uniform-orders'] });
      toast.success('Details saved');
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="shop-label text-primary-deep">Parent account</p>
          <h1 className="mt-2 text-3xl">My account</h1>
          {userEmail && <p className="mt-1 text-sm text-muted-foreground">{userEmail}</p>}
        </div>
        <Button
          variant="ghost"
          onClick={async () => {
            await client.cancelQueries();
            client.clear();
            const { error: signOutErr } = await supabase.auth.signOut({ scope: 'local' });
            if (signOutErr) {
              toast.error(signOutErr.message);
            }
          }}
        >
          <LogOut />
          Sign out
        </Button>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link to="/uniforms/orders">My orders</Link>
        </Button>
        <Button asChild variant="cta">
          <Link to="/uniforms/checkout">
            Continue to order
            <ArrowRight />
          </Link>
        </Button>
      </div>
      <form
        className="mt-10 grid gap-5 border-y py-8 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          await perform(async () => {
            const parsed = parentProfileSchema.parse({ full_name: name, whatsapp: phone });
            return save({ data: parsed });
          });
        }}
      >
        <Field label="Parent name">
          <Input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="WhatsApp number">
          <Input
            type="tel"
            placeholder="e.g. 0972235211"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\s/g, ''))}
          />
        </Field>
        <Button disabled={busy} className="sm:col-span-2 sm:justify-self-start">
          <Save />
          Save my details
        </Button>
      </form>
      <section className="mt-10">
        <div className="flex flex-wrap justify-between gap-3">
          <h2 className="text-2xl">My children</h2>
          <Button variant="outline" onClick={() => setChild({ name: '', level: '', gender: 'Boy' })}>
            <Plus />
            Add child
          </Button>
        </div>
        <div className="mt-5 divide-y">
          {data.children.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 py-5">
              <div>
                <p className="font-medium">{c.name}</p>
                <p className="text-sm text-muted-foreground">
                  {c.level} · {c.gender}
                </p>
              </div>
              <div className="flex">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Edit ${c.name}`}
                  onClick={() => setChild(childSchema.parse(c))}
                >
                  <Pencil />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${c.name}`}
                  disabled={busy}
                  onClick={async () => {
                    if (!window.confirm(`Remove ${c.name} from your saved children?`)) return;
                    await perform(async () => remove({ data: { id: c.id } }));
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
        </div>
        {!data.children.length && <p className="py-6 text-sm text-muted-foreground">No saved children yet.</p>}
        {child && (
          <form
            className="mt-5 space-y-4 border-y py-6"
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await perform(async () => {
                const parsed = childSchema.parse(child);
                return saveKid({ data: parsed });
              });
              if (ok) setChild(null);
            }}
          >
            <Field label="Child's name">
              <Input required value={child.name} onChange={(e) => setChild({ ...child, name: e.target.value })} />
            </Field>
            <Field label="Level / class">
              <Input
                required
                placeholder="e.g. Lower Primary / Grade 2"
                value={child.level}
                onChange={(e) => setChild({ ...child, level: e.target.value })}
              />
            </Field>
            <Field label="Boy or girl">
              <Select
                label="Boy or girl"
                value={child.gender}
                onChange={(gender) => setChild({ ...child, gender: gender === 'Girl' ? 'Girl' : 'Boy' })}
              >
                <option>Boy</option>
                <option>Girl</option>
              </Select>
            </Field>
            <div className="flex gap-3">
              <Button disabled={busy}>
                <Save />
                Save child
              </Button>
              <Button variant="ghost" type="button" onClick={() => setChild(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </section>
      {error && (
        <p role="alert" className="mt-5 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
