import {Sparkles,Tag} from 'lucide-react';
import type {Product} from '../lib/config';
import {validDate,type Promotion} from '../lib/campaigns';

export type SaleProduct=Pick<Product,'id'|'name'|'slug'|'sku'|'image'>;

export default function SalePromotion({sale,products,preview=false}:{sale:Promotion|null;products:SaleProduct[];preview?:boolean}) {
  if(!sale)return null;
  const byId=new Map(products.map(product=>[product.id,product]));
  const selected=sale.productIds.flatMap(id=>{
    const product=byId.get(id);
    return product?[product]:[];
  });
  if(!selected.length&&!preview)return null;
  const end=validDate(sale.ends)
    ? new Intl.DateTimeFormat('en-JM',{dateStyle:'long',timeZone:'America/Jamaica'}).format(new Date(sale.ends+'T12:00:00-05:00'))
    : null;
  const discount=sale.discount>0?sale.discount+'% off':null;
  const offer=discount||'On sale';
  const titleId=preview?'sale-preview-title':'sale-title';
  return <section className={preview?'sale-preview':'wrap section sale-display'} id={preview?undefined:'current-sale'} data-website-ignore aria-labelledby={titleId}>
    <div className="sale-heading">
      <div className="sale-confetti" aria-hidden="true"/>
      <div className="sale-heading-copy">
        <p className="sale-kicker"><Sparkles size={17} aria-hidden="true"/>{sale.type}</p>
        <h2 id={titleId}>{sale.name||sale.type}</h2>
        {sale.details&&<p>{sale.details}</p>}
        <p>{end?'Available through '+end+'. ':''}Request a quote for sale pricing and availability.</p>
      </div>
      <strong className="sale-discount"><Tag size={20} aria-hidden="true"/>{discount||'SALE'}</strong>
    </div>
    {selected.length>0?<div className="sale-grid">{selected.map(product=>{
      const quote=new URLSearchParams({product:product.name,sku:product.sku,promotion:sale.name});
      const productHref='/product/'+encodeURIComponent(product.slug);
      const photo=<img src={product.image} alt={product.name} width="320" height="210" loading="lazy"/>;
      return <article className="sale-product" key={product.id}>
        <span className="sale-pill">{offer}</span>
        {preview?photo:<a href={productHref}>{photo}</a>}
        <div>
          <h3>{preview?product.name:<a href={productHref}>{product.name}</a>}</h3>
          {preview?<span className="sale-quote">Request sale quote</span>:<a className="sale-quote" href={'/quotes?'+quote.toString()}>Request sale quote</a>}
        </div>
      </article>;
    })}</div>:<p className="sale-preview-empty">Select products to see their sale cards here.</p>}
  </section>;
}
