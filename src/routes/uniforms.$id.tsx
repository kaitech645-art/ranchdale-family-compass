import { createFileRoute } from '@tanstack/react-router';
import { Product } from '@/components/shop/Product';
import { shopHead } from '@/lib/shop/model';
export const Route=createFileRoute('/uniforms/$id')({head:({params})=>shopHead('Uniform details',`Uniform sizes, prices and availability at Ranchdale Academy. Item ${params.id}.`),component:Page});
function Page(){const {id}=Route.useParams();return <Product id={id}/>;}