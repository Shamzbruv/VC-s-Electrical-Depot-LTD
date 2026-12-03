import SalePromotion from '../../components/sale-promotion';
import {currentPromotion} from '../../lib/campaigns-server';
import {Header,Footer} from '../../components/ui';
import {catalog} from '../../lib/catalog';
import {absolute,brandedMetadata,pageMetadata,publicPages} from '../../lib/seo';
import {StructuredData} from '../../components/structured-data';
import Shop from './shop';

export const dynamic='force-dynamic';
type ShopParams={searchParams:Promise<{q?:string|string[];category?:string|string[]}>};
export async function generateMetadata({searchParams}:ShopParams) {
  const {q,category}=await searchParams;
  return q||category ? pageMetadata(publicPages.products,{index:false}) : brandedMetadata('products');
}
export default async function Page({searchParams}:ShopParams) {
  const [products,{q,category},sale]=await Promise.all([catalog(),searchParams,currentPromotion()]);
  return <>
    {!q&&!category&&<StructuredData data={{
      '@context':'https://schema.org','@type':'CollectionPage',name:publicPages.products.title,
      url:absolute('/shop'),isPartOf:{'@id':absolute('/#website')},
      mainEntity:{'@type':'ItemList',itemListElement:products.map((product,index)=>({
        '@type':'ListItem',position:index+1,name:product.name,url:absolute('/product/'+encodeURIComponent(product.slug)),
      }))},
    }}/>}
    <Header/><SalePromotion sale={sale} products={products}/><Shop products={products} initialSearch={typeof q==='string'?q:''} initialCategory={typeof category==='string'?category:''}/><Footer/></>;
}
