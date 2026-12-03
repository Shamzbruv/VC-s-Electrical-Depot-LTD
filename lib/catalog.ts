import {SB_URL,type Product} from './config';
import {secret} from './server';

function customerDescription(description:string) {
  const note=description.search(/\bFor review before publishing\s*:/i);
  if(note===-1)return description.trim();
  return description.slice(0,note).trim()+'\n\nConfirm the exact model, specifications and availability with the depot when requesting a quote.';
}

export async function catalog({strict=false}:{strict?:boolean}={}):Promise<Product[]> {
  try {
    const response=await fetch(SB_URL+'/rest/v1/products?select=id,name,slug,sku,category,description,image,unit,specs,status,updated_at&status=eq.published&sample=eq.false&order=name',{
      signal:AbortSignal.timeout(5000),headers:{apikey:secret('SUPABASE_ANON_KEY')},cache:'no-store',
    });
    if(!response.ok)throw Error('The catalogue is temporarily unavailable.');
    const products=await response.json() as Product[];
    return products.map(product=>({...product,description:customerDescription(product.description||'')}));
  }catch(error){
    if(strict)throw error;
    return [];
  }
}

export async function content(slug:string){try{const r=await fetch(SB_URL+'/rest/v1/content?status=eq.published&slug=eq.'+encodeURIComponent(slug),{signal:AbortSignal.timeout(5000),headers:{apikey:secret('SUPABASE_ANON_KEY')},cache:'no-store'});return (await r.json() as any[])[0]}catch{return null}}
