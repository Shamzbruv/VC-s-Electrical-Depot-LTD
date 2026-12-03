import {ArrowDown,Sparkles,Tag} from 'lucide-react';
import type {CSSProperties} from 'react';
import SaleReveal from './sale-reveal';
import type {Product} from '../lib/config';
import {validDate,type Promotion} from '../lib/campaigns';

const confetti=[
  [-150,-82,-45,'#ffdf6a'],[-112,-120,150,'#fff'],[-66,-102,48,'#ffbb57'],[-12,-134,108,'#ffe87f'],
  [48,-112,-106,'#ffe0a2'],[102,-91,65,'#56efd9'],[139,-62,-110,'#ffdf6a'],[159,-23,84,'#fff'],
  [161,30,-120,'#ffcf43'],[134,72,36,'#ffd963'],[91,108,-46,'#56efd9'],[34,118,135,'#fff'],
  [-30,127,108,'#ffd963'],[-75,108,-76,'#fff'],[-120,77,20,'#56efd9'],[-153,38,78,'#ffdf6a'],
  [-166,-8,-66,'#ffb8b7'],[-116,-53,110,'#f7ffff'],
] as const;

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
  const productsId=preview?'sale-preview-products':'sale-products';
  const title=sale.name||sale.type;
  const sameTitle=title.toLowerCase()===sale.type.toLowerCase();
  const cta=<><span>Explore sale items</span><ArrowDown size={17} aria-hidden="true"/></>;
  return <section className={preview?'sale-preview':'wrap section sale-display'} id={preview?undefined:'current-sale'} data-website-ignore aria-labelledby={titleId}>
    <div className="sale-heading" data-sale-season={sale.type==='Christmas Sale'?'christmas':'standard'}>
      <div className="sale-heading-copy">
        <p className="sale-kicker"><Sparkles size={17} aria-hidden="true"/>{sameTitle?(end?'Limited-time sale':'Sale event'):sale.type}</p>
        <h2 id={titleId}>{title}</h2>
        {sale.details&&<p className="sale-details">{sale.details}</p>}
        <p>{end?'Available through '+end+'. ':''}Request a quote for sale pricing and availability.</p>
        {selected.length>0&&<a className="sale-jump" href={'#'+productsId}>{cta}</a>}
      </div>
      <SaleReveal>
        <div className="sale-rays" aria-hidden="true"/>
        <div className="sale-confetti" aria-hidden="true">
          {confetti.map(([x,y,spin,color],index)=><i key={index} style={{
            '--piece-x':x+'px','--piece-y':y+'px','--piece-spin':spin+'deg',
            '--piece-color':color,'--piece-delay':(index%6)*38+'ms',
          } as CSSProperties}/>)}
        </div>
        <strong className={discount?'sale-discount sale-discount-percentage':'sale-discount'}><span>{discount?'SALE EVENT':'SPECIAL OFFERS'}</span><b>{discount||'SALE'}</b></strong>
        <span className="sale-star sale-star-first" aria-hidden="true">✦</span>
        <span className="sale-star sale-star-second" aria-hidden="true">✦</span>
      </SaleReveal>
    </div>
    {selected.length>0?<div className="sale-grid" id={productsId}>{selected.map(product=>{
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
