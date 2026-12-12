import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowRight,Search,SlidersHorizontal,MessageCircle,MapPin,Shirt } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { shopQuery } from '@/lib/shop/queries';
import { categories,genders,levels,price,stock } from '@/lib/shop/model';
import { ProductPhoto,StockBadge } from './shared';
import hero from '@/assets/uniform-sample-jersey.jpg';
export function Catalogue() {
  const { data } = useSuspenseQuery(shopQuery);
  const [search, setSearch] = useState('');
  const [gender, setGender] = useState('');
  const [level, setLevel] = useState('');
  const [category, setCategory] = useState('');
  const items = data.items.filter(
    (i) =>
      (!gender || i.gender === gender) &&
      (!level || i.level === level || i.level === 'All levels') &&
      (!category || i.category === category) &&
      i.name.toLowerCase().includes(search.toLowerCase()),
  );
  const hasSampleItems = data.items.some((i) => i.is_sample);

  return (
    <>
      <section className="shop-hero relative overflow-hidden bg-ink text-ink-foreground">
        <img
          src={hero}
          alt="Sample green school jersey"
          width={512}
          height={512}
          className="absolute inset-0 h-full w-full object-cover object-[center_35%]"
        />
        <div className="shop-hero-shade absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
          <p className="mb-5 text-xs font-semibold uppercase text-primary">The school collection</p>
          <h1 className="max-w-xl text-4xl font-semibold leading-tight sm:text-6xl">
            Ranchdale Academy
            <br />
            <span className="text-primary">Uniform Shop</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-ink-foreground/85">
            Ready for every school day. Choose your sizes, send an enquiry on WhatsApp, and collect at school.
          </p>
          <Button asChild variant="cta" size="lg" className="mt-7">
            <a href="#collection">
              Shop the collection
              <ArrowRight />
            </a>
          </Button>
          {hasSampleItems && (
            <p className="mt-5 text-xs text-ink-muted">
              Sample collection shown · Not the school’s confirmed uniforms
            </p>
          )}
        </div>
      </section>
      <div className="border-b bg-secondary">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-4 px-5 py-5 text-xs font-semibold sm:px-8">
          <span className="flex items-center gap-2">
            <MessageCircle className="size-4" />
            Order through WhatsApp
          </span>
          <span className="flex items-center gap-2">
            <Shirt className="size-4" />
            Sizes for every school level
          </span>
          <span className="flex items-center gap-2">
            <MapPin className="size-4" />
            Collect at Ranchdale Academy
          </span>
        </div>
      </div>
      <section id="collection" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-12 sm:px-8 sm:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase text-accent-deep">School-day essentials</p>
            <h2 className="text-3xl sm:text-4xl">The uniform collection</h2>
          </div>
          <p className="text-sm text-muted-foreground">{items.length} items</p>
        </div>
        <div className="mb-8 border-y py-5">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
              <Input
                aria-label="Search uniforms"
                placeholder="Search the collection"
                className="h-11 pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {(
              [
                [gender, setGender, genders, 'All genders'],
                [level, setLevel, levels, 'All school levels'],
                [category, setCategory, categories, 'All categories'],
              ] as const
            ).map(([v, set, options, label], idx) => (
              <select
                key={idx}
                aria-label={['Gender filter', 'Level filter', 'Category filter'][idx]}
                className="shop-select"
                value={v}
                onChange={(e) => set(e.target.value)}
              >
                <option value="">{label}</option>
                {options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ))}
          </div>
        </div>
        {hasSampleItems && (
          <p className="mb-6 text-xs text-muted-foreground">
            SAMPLE items, photos and prices are for preview only. Please confirm actual uniforms with the school.
          </p>
        )}
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-7">
          {items.map((i) => (
            <Link key={i.id} to="/uniforms/$id" params={{ id: i.id }} className="group min-w-0">
              <div className="relative aspect-square overflow-hidden rounded-md bg-muted">
                <ProductPhoto
                  item={i}
                  className="transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
                {i.is_sample && (
                  <span className="absolute left-3 top-3 rounded-sm bg-background/95 px-2 py-1 text-[10px] font-semibold uppercase">
                    Sample
                  </span>
                )}
                <span className="absolute bottom-3 right-3 grid size-8 place-items-center rounded-full bg-background text-foreground transition-colors group-hover:bg-primary">
                  <ArrowUpRightIcon />
                </span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-1">
                <span className="text-[11px] capitalize text-muted-foreground">{i.category}</span>
                <span className="text-[10px] font-semibold uppercase text-primary-deep">{i.gender}</span>
              </div>
              <h3 className="mt-1 font-sans text-sm font-semibold sm:text-lg">{i.name}</h3>
              <p className="mb-2 mt-2 text-sm font-semibold">
                From {price(Math.min(...i.sizes.map((s) => s.price)))}
              </p>
              <StockBadge status={stock(i.sizes)} />
            </Link>
          ))}
        </div>
        {!data.items.length ? (
          <div className="py-20 text-center text-muted-foreground">
            <h3>No uniforms are listed yet</h3>
          </div>
        ) : (
          !items.length && (
            <div className="py-20 text-center">
              <SlidersHorizontal className="mx-auto mb-4 text-muted-foreground" />
              <h3>No uniforms match your selection</h3>
              <Button
                variant="link"
                onClick={() => {
                  setSearch('');
                  setGender('');
                  setLevel('');
                  setCategory('');
                }}
              >
                Clear filters
              </Button>
            </div>
          )
        )}
      </section>
    </>
  );
}
function ArrowUpRightIcon() {
  return <ArrowRight className="size-4 -rotate-45" />;
}