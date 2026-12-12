import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Plus, Pencil, Copy, Trash2, Save, Settings, Ban, X, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Field, Select, Modal, PageHeading } from '@/components/admin/shared';
import { ProductPhoto } from './shared';
import { staffShopQuery } from '@/lib/shop/queries';
import { saveItem, deleteItems } from '@/lib/shop/shop.functions';
import { categories, genders, levels, statuses, itemSchema, type Item, type ItemInput } from '@/lib/shop/model';
import { hasSupabaseConfig, supabase } from '@/integrations/supabase/client';

const blank: ItemInput = {
  name: '',
  category: 'shirt',
  gender: 'Unisex',
  level: 'All levels',
  description: '',
  colour: '',
  material: '',
  sizes: [{ label: '', price: 0, status: 'In stock' }],
  photos: [],
  sample_photo: null,
  is_sample: false,
  active: true,
};

export function Inventory() {
  const { data } = useSuspenseQuery(staffShopQuery);
  const client = useQueryClient();
  const save = useServerFn(saveItem);
  const removeMany = useServerFn(deleteItems);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [gender, setGender] = useState('');
  const [level, setLevel] = useState('');
  const [visibility, setVisibility] = useState('');
  const [draft, setDraft] = useState<ItemInput | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pendingDelete, setPendingDelete] = useState<{ ids: string[]; label: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    const valid = new Set(data.items.map((item) => item.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => valid.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [data.items]);

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['staff-uniform-shop'] }),
      client.invalidateQueries({ queryKey: ['uniform-shop'] }),
    ]);
  }

  async function persist(value: ItemInput) {
    setBusy(true);
    try {
      await save({ data: itemSchema.parse(value) });
      await refresh();
      toast.success('Uniform saved');
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to save uniform');
      return false;
    } finally {
      setBusy(false);
    }
  }

  function edit(item?: Item) {
    setError('');
    setPreviews(item?.photoUrls ?? []);
    setDraft(item ? itemSchema.parse(item) : structuredClone(blank));
  }

  async function upload(files: FileList | null) {
    if (!files || !draft) return;
    setBusy(true);
    setError('');
    const paths: string[] = [];
    const urls: string[] = [];
    try {
      if (!hasSupabaseConfig()) {
        throw new Error('Photo storage is not configured.');
      }
      for (const file of Array.from(files)) {
        const mimeType = file.type === 'image/jpg' ? 'image/jpeg' : file.type;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
          throw new Error('Choose JPG, PNG or WebP photos.');
        }
        if (file.size > 5 * 1024 * 1024) {
          throw new Error('Each photo must be smaller than 5 MB.');
        }
        const extension = mimeType.split('/')[1] || 'jpeg';
        const path = `${crypto.randomUUID()}.${extension}`;
        const result = await supabase.storage.from('uniform-photos').upload(path, file, { contentType: mimeType });
        if (result.error) throw result.error;
        paths.push(path);
        const signed = await supabase.storage.from('uniform-photos').createSignedUrl(path, 3600);
        if (signed.error || !signed.data?.signedUrl) {
          throw new Error(signed.error?.message ?? 'Unable to generate photo preview.');
        }
        urls.push(signed.data.signedUrl);
      }
      setDraft((old) =>
        old
          ? {
              ...old,
              photos: [...old.photos, ...paths],
              sample_photo: null,
            }
          : old,
      );
      setPreviews((old) => [...old, ...urls]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to upload photos');
      if (paths.length) await supabase.storage.from('uniform-photos').remove(paths);
    } finally {
      setBusy(false);
    }
  }

  const items = data.items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) &&
      (!category || i.category === category) &&
      (!gender || i.gender === gender) &&
      (!level || i.level === level) &&
      (!visibility || String(i.active) === visibility),
  );

  const sampleItems = data.items.filter((i) => i.is_sample);
  const selectedSet = new Set(selectedIds);
  const visibleIds = items.map((i) => i.id);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));

  function toggleSelected(id: string, checked: boolean) {
    setSelectedIds((prev) => {
      if (checked) {
        return prev.includes(id) ? prev : [...prev, id];
      }
      return prev.filter((itemId) => itemId !== id);
    });
  }

  function toggleAllVisible(checked: boolean) {
    if (checked) {
      setSelectedIds((prev) => [...new Set([...prev, ...visibleIds])]);
    } else {
      const visible = new Set(visibleIds);
      setSelectedIds((prev) => prev.filter((id) => !visible.has(id)));
    }
  }

  return (
    <>
      <PageHeading title="Uniform inventory" subtitle={`${data.items.length} uniforms`}>
        <Button asChild variant="outline">
          <Link to="/uniforms">
            View shop
            <ArrowUpRight />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/staff/settings">
            <Settings />
            Shop settings
          </Link>
        </Button>
        <Button onClick={() => edit()}>
          <Plus />
          Add uniform
        </Button>
      </PageHeading>
      <div className="mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Input aria-label="Search inventory" placeholder="Search uniforms" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select label="Inventory category" value={category} onChange={setCategory}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Select label="Inventory gender" value={gender} onChange={setGender}>
          <option value="">All genders</option>
          {genders.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Select label="Inventory level" value={level} onChange={setLevel}>
          <option value="">All levels</option>
          {levels.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Select label="Visibility filter" value={visibility} onChange={setVisibility}>
          <option value="">All visibility</option>
          <option value="true">Active</option>
          <option value="false">Hidden</option>
        </Select>
      </div>
      {data.items.length > 0 && (
        <div
          role="region"
          aria-label="Remove uniforms toolbar"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border bg-card px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-medium">
              {selectedIds.length > 0 ? `${selectedIds.length} selected` : 'Select uniforms to remove'}
            </span>
            {visibleIds.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => toggleAllVisible(!allVisibleSelected)}
              >
                {allVisibleSelected ? 'Deselect shown' : `Select all shown (${visibleIds.length})`}
              </Button>
            )}
            {selectedIds.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => setSelectedIds([])}
              >
                Clear selection
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={busy || selectedIds.length === 0}
              onClick={() =>
                setPendingDelete({
                  ids: selectedIds,
                  label:
                    selectedIds.length === 1
                      ? 'the selected uniform'
                      : `${selectedIds.length} selected uniforms`,
                })
              }
            >
              <Trash2 />
              Delete selected ({selectedIds.length})
            </Button>
            {sampleItems.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive"
                disabled={busy}
                onClick={() =>
                  setPendingDelete({
                    ids: sampleItems.map((i) => i.id),
                    label: `all ${sampleItems.length} sample uniforms`,
                  })
                }
              >
                <Trash2 />
                Remove sample items ({sampleItems.length})
              </Button>
            )}
          </div>
        </div>
      )}
      <div className="divide-y border-y">
        {items.map((item) => (
          <article key={item.id} className="py-6">
            <div className="flex flex-wrap items-start gap-4">
              <Checkbox
                className="mt-2"
                aria-label={`Select ${item.name}`}
                checked={selectedSet.has(item.id)}
                onCheckedChange={(checked) => toggleSelected(item.id, checked === true)}
              />
              <div className="size-20 shrink-0 overflow-hidden rounded-md">
                <ProductPhoto item={item} />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-sans text-lg font-semibold">{item.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {item.category} · {item.gender} · {item.level}
                </p>
                <label className="mt-3 flex items-center gap-3 text-sm">
                  <Switch
                    aria-label={`Active ${item.name}`}
                    checked={item.active}
                    disabled={busy}
                    onCheckedChange={(active) => void persist({ ...item, active })}
                  />
                  {item.active ? 'Active' : 'Hidden'}
                </label>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" title="Edit uniform" aria-label={`Edit ${item.name}`} onClick={() => edit(item)}>
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Duplicate uniform"
                  aria-label={`Duplicate ${item.name}`}
                  disabled={busy}
                  onClick={() => void persist({ ...item, id: undefined, name: `${item.name} (copy)`, active: false })}
                >
                  <Copy />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Mark all sizes out of stock"
                  aria-label={`Mark ${item.name} out of stock`}
                  disabled={busy}
                  onClick={() =>
                    void persist({
                      ...item,
                      sizes: item.sizes.map((s) => ({ ...s, status: 'Out of stock' })),
                    })
                  }
                >
                  <Ban />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Delete uniform"
                  aria-label={`Delete ${item.name}`}
                  onClick={() => setPendingDelete({ ids: [item.id], label: item.name })}
                >
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {item.sizes.map((size, index) => (
                <div key={size.label} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-sm">
                    Size {size.label}
                    <span className="block text-xs text-muted-foreground">K{size.price}</span>
                  </span>
                  <Select
                    label={`${item.name} size ${size.label} stock`}
                    disabled={busy}
                    value={size.status}
                    onChange={(status) =>
                      void persist({
                        ...item,
                        sizes: item.sizes.map((s, n) =>
                          n === index ? { ...s, status: status as typeof s.status } : s,
                        ),
                      })
                    }
                  >
                    {statuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </Select>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
      {!items.length && (
        <p className="py-12 text-center text-muted-foreground">
          {data.items.length === 0 ? 'No uniforms are listed yet' : 'No uniforms match your filters.'}
        </p>
      )}
      <Modal
        title={draft?.id ? 'Edit uniform' : 'Add uniform'}
        open={!!draft}
        onClose={() => {
          if (!busy) setDraft(null);
        }}
      >
        {draft && (
          <form
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              setError('');
              const parsed = itemSchema.safeParse(draft);
              if (!parsed.success) {
                setError(parsed.error.issues[0]?.message ?? 'Check the uniform details.');
                return;
              }
              if (await persist(parsed.data)) setDraft(null);
            }}
          >
            <Field label="Name">
              <Input required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              {(['category', 'gender', 'level'] as const).map((field, n) => (
                <Field key={field} label={field.charAt(0).toUpperCase() + field.slice(1)}>
                  <Select
                    label={`Uniform ${field}`}
                    value={draft[field]}
                    onChange={(value) => setDraft({ ...draft, [field]: value })}
                  >
                    {([categories, genders, levels][n] ?? []).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </Select>
                </Field>
              ))}
            </div>
            <Field label="Description">
              <Textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              {(['colour', 'material'] as const).map((field) => (
                <Field key={field} label={field === 'colour' ? 'Colour' : 'Material'}>
                  <Input value={draft[field]} onChange={(e) => setDraft({ ...draft, [field]: e.target.value })} />
                </Field>
              ))}
            </div>
            <fieldset className="space-y-3">
              <legend className="mb-3 text-sm font-semibold">Sizes and prices (ZMW)</legend>
              {draft.sizes.map((size, n) => (
                <div key={n} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                  <Input
                    aria-label={`Size ${n + 1} label`}
                    placeholder="Size"
                    required
                    value={size.label}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sizes: draft.sizes.map((s, i) => (i === n ? { ...s, label: e.target.value } : s)),
                      })
                    }
                  />
                  <Input
                    aria-label={`Size ${n + 1} price`}
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={size.price}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sizes: draft.sizes.map((s, i) =>
                          i === n ? { ...s, price: Number(e.target.value) } : s,
                        ),
                      })
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove size ${n + 1}`}
                    disabled={draft.sizes.length === 1}
                    onClick={() =>
                      setDraft({ ...draft, sizes: draft.sizes.filter((_, i) => i !== n) })
                    }
                  >
                    <X />
                  </Button>
                  <div className="col-span-3">
                    <Select
                      label={`Size ${n + 1} stock status`}
                      value={size.status}
                      onChange={(status) =>
                        setDraft({
                          ...draft,
                          sizes: draft.sizes.map((s, i) =>
                            i === n ? { ...s, status: status as typeof s.status } : s,
                          ),
                        })
                      }
                    >
                      {statuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </Select>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setDraft({
                    ...draft,
                    sizes: [...draft.sizes, { label: '', price: 0, status: 'In stock' }],
                  })
                }
              >
                <Plus />
                Add size
              </Button>
            </fieldset>
            <Field label="Photos">
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={busy}
                onChange={(e) => void upload(e.target.files)}
              />
            </Field>
            <div className="flex flex-wrap gap-3">
              {previews.map((url, n) => (
                <div key={`${url}-${n}`} className="relative size-20">
                  <img src={url} alt={`Uniform photo ${n + 1}`} className="size-20 rounded-md object-cover" />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="absolute right-0 top-0 size-6"
                    aria-label={`Remove photo ${n + 1}`}
                    onClick={() => {
                      setDraft({ ...draft, photos: draft.photos.filter((_, i) => i !== n) });
                      setPreviews(previews.filter((_, i) => i !== n));
                    }}
                  >
                    <X />
                  </Button>
                </div>
              ))}
            </div>
            {draft.sample_photo && (
              <Button type="button" variant="outline" onClick={() => setDraft({ ...draft, sample_photo: null })}>
                Remove sample photo
              </Button>
            )}
            <label className="flex items-center gap-3 text-sm">
              <Switch checked={draft.active} onCheckedChange={(active) => setDraft({ ...draft, active })} />
              Active in public shop
            </label>
            <label className="flex items-center gap-3 text-sm">
              <Switch
                checked={draft.is_sample}
                onCheckedChange={(is_sample) => setDraft({ ...draft, is_sample })}
              />
              Sample item
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button disabled={busy} className="w-full">
              <Save />
              {busy ? 'Saving…' : 'Save uniform'}
            </Button>
          </form>
        )}
      </Modal>
      <Modal
        title="Delete uniform?"
        open={!!pendingDelete}
        onClose={() => {
          if (!busy) setPendingDelete(null);
        }}
      >
        <p className="text-sm">
          <strong>{pendingDelete?.label}</strong> will be permanently removed from the shop and inventory.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" disabled={busy} onClick={() => setPendingDelete(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={busy}
            onClick={async () => {
              if (!pendingDelete) return;
              setBusy(true);
              try {
                const res = await removeMany({ data: { ids: pendingDelete.ids } });
                setPendingDelete(null);
                setSelectedIds([]);
                await refresh();
                toast.success(
                  res.deletedCount === 1
                    ? 'Uniform deleted'
                    : `${res.deletedCount} uniforms deleted`,
                );
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Unable to delete');
              } finally {
                setBusy(false);
              }
            }}
          >
            <Trash2 />
            {busy ? 'Deleting…' : 'Delete permanently'}
          </Button>
        </div>
      </Modal>
    </>
  );
}