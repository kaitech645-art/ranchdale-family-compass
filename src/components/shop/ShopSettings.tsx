import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Save, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PageHeading, Field } from '@/components/admin/shared';
import { staffShopQuery } from '@/lib/shop/queries';
import { settingsSchema } from '@/lib/shop/model';
import { saveSettings } from '@/lib/shop/shop.functions';
export function ShopSettings(){const {data}=useSuspenseQuery(staffShopQuery);const [form,setForm]=useState(data.settings);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const client=useQueryClient();const save=useServerFn(saveSettings);return <><PageHeading title="Shop settings" subtitle="Ranchdale Academy uniform shop"><Button asChild variant="outline"><Link to="/staff"><ArrowLeft/>Inventory</Link></Button></PageHeading><form className="max-w-2xl space-y-6 border-t pt-6" onSubmit={async e=>{e.preventDefault();setError('');const parsed=settingsSchema.safeParse(form);if(!parsed.success){setError(parsed.error.issues[0]?.message??'Check the settings');return;}setBusy(true);try{await save({data:parsed.data});await Promise.all([client.invalidateQueries({queryKey:['staff-uniform-shop']}),client.invalidateQueries({queryKey:['uniform-shop']})]);toast.success('Shop settings saved');}catch(e){setError(e instanceof Error?e.message:'Unable to save settings');}finally{setBusy(false);}}}>{([['whatsapp_number','School WhatsApp number'],['airtel_name','Airtel Money account name'],['airtel_number','Airtel Money number']] as const).map(([key,label])=><Field key={key} label={label}><Input type={key==='airtel_name'?'text':'tel'} required={key==='whatsapp_number'} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/></Field>)}<Field label="Collection days and times"><Textarea rows={4} value={form.collection_info} onChange={e=>setForm({...form,collection_info:e.target.value})}/></Field><Field label="Size guide"><Textarea rows={6} value={form.size_guide} onChange={e=>setForm({...form,size_guide:e.target.value})}/></Field>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}<Button disabled={busy}><Save/>{busy?'Saving…':'Save settings'}</Button></form></>;}