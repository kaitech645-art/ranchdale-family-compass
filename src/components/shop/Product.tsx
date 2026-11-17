import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Plus,Minus,ShoppingBag,ArrowLeft,ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { shopQuery } from '@/lib/shop/queries';
import { price } from '@/lib/shop/model';
import { itemPhotos,ProductPhoto,StockBadge,useEnquiry,ShopMissing } from './shared';

function Section({title,children,open=false}:{title:string;children:React.ReactNode;open?:boolean}) {
 return <details open={open} className="group border-b py-4"><summary className="flex cursor-pointer list-none items-center justify-between shop-label text-xs">{title}<ChevronDown className="size-4 transition-transform group-open:rotate-180"/></summary><div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{children}</div></details>;
}

export function Product({id}:{id:string}) {
 const {data}=useSuspenseQuery(shopQuery);const item=data.items.find(i=>i.id===id);const [selected,setSelected]=useState('');const [quantity,setQuantity]=useState(1);const [photo,setPhoto]=useState(0);const {add}=useEnquiry();
 if(!item)return <ShopMissing/>;
 const variant=item.sizes.find(s=>s.label===selected);const photos=itemPhotos(item);const allOut=item.sizes.every(s=>s.status==='Out of stock');
 const canAdd=!!variant&&variant.status!=='Out of stock';
 const label=allOut?'Out of stock':variant?`Add to bag · ${price(variant.price*quantity)}`:'Select a size';
 return <div className="mx-auto max-w-7xl px-5 pb-28 pt-8 sm:px-8 sm:py-12">
  <Link to="/uniforms" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4"/>The collection</Link>
  <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
   <div><div className="aspect-square overflow-hidden rounded-lg border bg-muted">{photos[photo]?<img src={photos[photo]} alt={item.name} width={600} height={600} className="h-full w-full object-cover"/>:<ProductPhoto item={item}/>}</div>{photos.length>1&&<div className="mt-4 flex gap-3 overflow-x-auto">{photos.map((src,n)=><button key={src} aria-label={`View photo ${n+1}`} onClick={()=>setPhoto(n)} className={`size-20 shrink-0 overflow-hidden rounded-md border-2 ${photo===n?'border-primary':'border-transparent'}`}><img src={src} alt="" className="h-full w-full object-cover"/></button>)}</div>}</div>
   <div>
    <p className="shop-label text-[11px] text-primary-deep">{item.gender} · {item.level} · {item.category}</p>
    <h1 className="mt-3 text-3xl sm:text-5xl">{item.name}</h1>
    <p className="mt-4 text-xl font-semibold">{variant?price(variant.price):`From ${price(Math.min(...item.sizes.map(s=>s.price)))}`}</p>
    {item.is_sample&&<p className="mt-4 border-l-2 border-primary pl-3 text-sm text-muted-foreground">SAMPLE uniform, photo and prices — not confirmed school stock.</p>}
    <p className="shop-label mt-8 text-xs">Select a size</p>
    <div className="mt-3 flex flex-wrap gap-2">{item.sizes.map(s=>{const out=s.status==='Out of stock';return <button key={s.label} disabled={out} aria-pressed={selected===s.label} onClick={()=>setSelected(s.label)} className={`min-w-24 rounded-lg border px-4 py-2.5 text-left transition-colors ${out?'cursor-not-allowed opacity-50':'hover:border-foreground'} ${selected===s.label?'border-foreground bg-foreground text-background':'bg-card'}`}><span className={`block text-sm font-semibold ${out?'line-through':''}`}>{s.label}</span><span className="block text-xs opacity-80">{price(s.price)}</span>{selected!==s.label&&<StockBadge status={s.status}/>}</button>;})}</div>
    <div className="mt-6 hidden gap-3 sm:flex"><Stepper quantity={quantity} setQuantity={setQuantity}/><Button variant="cta" className="h-12 flex-1 rounded-full" disabled={!canAdd} onClick={()=>add(item,selected,quantity)}><ShoppingBag/>{label}</Button></div>
    <div className="mt-8 border-t">
     <Section title="Details" open><>{item.description}{`\n\nColour: ${item.colour||'Ask the school'}\nMaterial: ${item.material||'Ask the school'}`}</></Section>
     <Section title="Size guide">{data.settings.size_guide||'Ask the school on WhatsApp for help choosing a size.'}</Section>
     <Section title="Collection info">{data.settings.collection_info||'Collect your order at Ranchdale Academy once payment is confirmed.'}</Section>
    </div>
   </div>
  </div>
  <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t bg-background/95 p-3 backdrop-blur sm:hidden"><Stepper quantity={quantity} setQuantity={setQuantity}/><Button variant="cta" className="h-12 min-w-0 flex-1 rounded-full" disabled={!canAdd} onClick={()=>add(item,selected,quantity)}><ShoppingBag/>{label}</Button></div>
 </div>;
}
function Stepper({quantity,setQuantity}:{quantity:number;setQuantity:(f:(q:number)=>number)=>void}){return <div className="flex h-12 shrink-0 items-center rounded-full border px-1"><Button size="icon" variant="ghost" className="rounded-full" disabled={quantity<=1} aria-label="Decrease quantity" onClick={()=>setQuantity(q=>q-1)}><Minus/></Button><span className="w-6 text-center">{quantity}</span><Button size="icon" variant="ghost" className="rounded-full" aria-label="Increase quantity" onClick={()=>setQuantity(q=>Math.min(q+1,50))}><Plus/></Button></div>;}
