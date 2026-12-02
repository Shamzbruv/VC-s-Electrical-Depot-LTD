import type {Product} from '../lib/config';
import type {Promotion} from '../lib/campaigns';

export default function SalePromotion({sale,products}:{sale:Promotion|null;products:Product[]}) {
  if(!sale)return null;
  const byId=new Map(products.map(product=>[product.id,product]));
  const selected=sale.productIds.flatMap(id=>{
    const product=byId.get(id);
    return product?[product]:[];
  });
  if(!selected.length)return null;
  const end=new Intl.DateTimeFormat('en-JM',{dateStyle:'long',timeZone:'America/Jamaica'}).format(new Date(sale.ends+'T12:00:00-05:00'));
  return <section className="wrap section" id="current-sale" data-website-ignore aria-labelledby="sale-title">
    <div className="sale-heading">
      <div><p className="eyebrow">{sale.type}</p><h2 id="sale-title">{sale.name}</h2><p>{sale.details}</p><p>Available through {end}, Jamaica time. Request a quote to confirm pricing and stock.</p></div>
      <strong className="sale-discount">{sale.discount}% off</strong>
    </div>
    <div className="sale-grid">{selected.map(product=>{
      const quote=new URLSearchParams({product:product.name,sku:product.sku,promotion:sale.name});
      return <article className="sale-product" key={product.id}>
        <a href={'/product/'+encodeURIComponent(product.slug)}><img src={product.image} alt={product.name} width="320" height="210" loading="lazy"/></a>
        <div><span className="sale-pill">{sale.discount}% off</span>
        <h3><a href={'/product/'+encodeURIComponent(product.slug)}>{product.name}</a></h3>
        <a className="text-link" href={'/quotes?'+quote.toString()}>Request sale quote</a></div>
      </article>;
    })}</div>
  </section>;
}
