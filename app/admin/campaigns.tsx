'use client';

import {useState} from 'react';
import {Brand} from '../../components/ui';
import SeasonalScene from '../../components/seasonal-scene';
import SalePromotion,{type SaleProduct} from '../../components/sale-promotion';
import {
  campaignRoutes,emptyPromotion,findTheme,promotionStatus,saleTypes,themes,validatePromotion,
  type CampaignRecord,type Promotion,type ThemeId,
} from '../../lib/campaigns';
import {useOps} from './portal-context';
import {Feedback,Field,Panel,useAction,useWorkspace} from './workspace';

type PublicProduct=SaleProduct;

function readPromotion(value:unknown) {
  try {return validatePromotion(value);} catch {return emptyPromotion;}
}

export function Promotions() {
  const record=useWorkspace<CampaignRecord>('website',{route:campaignRoutes.promotion});
  const items=useWorkspace<PublicProduct[]>('storefront_products');
  const theme=useWorkspace<CampaignRecord>('website',{route:campaignRoutes.theme});
  return <>
    <Feedback message={record.error||items.error} failed/>
    {record.data&&items.data
      ? <PromotionForm record={record.data} products={items.data} reload={record.reload} theme={findTheme(theme.data?.published.theme)?.id||'classic'}/>
      : !record.error&&!items.error&&<p role="status">Loading sale settings…</p>}
  </>;
}

function PromotionForm({record,products,reload,theme}:{record:CampaignRecord;products:PublicProduct[];reload:()=>Promise<CampaignRecord>;theme:ThemeId}) {
  const {preview}=useOps();
  const action=useAction();
  const deletion=useAction();
  const [sale,setSale]=useState(()=>readPromotion(record.draft.promotion));
  const [search,setSearch]=useState('');
  const [message,setMessage]=useState('');
  const [saved,setSaved]=useState('');
  const [revision,setRevision]=useState(record.revision);
  const [published,setPublished]=useState(()=>readPromotion(record.published.promotion));
  const [confirm,setConfirm]=useState(false);
  const [confirmDeletion,setConfirmDeletion]=useState(false);
  const hasPromotion=record.draft.promotion!=null||record.published.promotion!=null;
  const busy=action.busy||deletion.busy;
  const publicIds=new Set(products.map(product=>product.id));
  const unavailable=sale.productIds.filter(id=>!publicIds.has(id));
  const selected=products.filter(product=>sale.productIds.includes(product.id));
  const matches=products.filter(product=>(product.name+' '+product.sku).toLowerCase().includes(search.trim().toLowerCase()));
  const update=<K extends keyof Promotion>(key:K,value:Promotion[K])=>{setSale({...sale,[key]:value});setConfirm(false);setSaved('');};
  async function refreshPromotion() {
    const next=await reload();
    setRevision(next.revision);
    setSale(readPromotion(next.draft.promotion));
    setPublished(readPromotion(next.published.promotion));
    setConfirm(false);
  }
  async function deletePromotion() {
    setMessage('');setSaved('');
    await deletion.run('campaign_delete',{revision},async()=>{
      await refreshPromotion();
      setSearch('');
      setConfirmDeletion(false);
    },'Promotion deleted.');
  }
  async function save(value:Promotion,publish:boolean) {
    setMessage('');setSaved('');
    try {validatePromotion(value,publish);} catch(error){setMessage((error as Error).message);return;}
    // Refresh the revision in place so the success message and form position survive.
    await action.run('campaign_save',{kind:'promotion',publish,revision,value},async()=>{
      await refreshPromotion();
      setSaved(publish?'Sale settings published.':'Draft saved.');
    });
  }
  return <>
    <Panel title="Current website sale" note="The website shows one promotion at a time. Products appear on the homepage and in the catalogue, with a link to request a sale quote.">
      <div className="ops-actions"><strong>{promotionStatus(published)}</strong>
        {published.name&&<span>{published.name}{published.discount>0?' · '+published.discount+'% off':''} · {published.starts} to {published.ends}</span>}
        <a href="/#current-sale" target="_blank" rel="noreferrer">View homepage</a>
        {hasPromotion&&<button type="button" className="ops-danger" disabled={preview||busy||confirmDeletion} onClick={()=>{setConfirm(false);setConfirmDeletion(true);}}>Delete promotion</button>}
      </div>
      {confirmDeletion&&<div className="campaign-review">
        <strong>Delete this promotion?</strong>
        <p>This clears the saved draft and removes the promotion from the homepage and catalogue. The selected products stay in the catalogue.</p>
        <div className="ops-actions">
          <button type="button" className="ops-danger" disabled={busy} onClick={()=>void deletePromotion()}>{deletion.busy?'Deleting…':'Confirm deletion'}</button>
          <button type="button" disabled={busy} onClick={()=>setConfirmDeletion(false)}>Cancel</button>
        </div>
      </div>}
      <Feedback message={deletion.message} failed={deletion.failed}/>
    </Panel>
    <Panel title="Edit your promotion" note="Choose a sale type, set dates and tick the eligible products. Add a percentage only if you want to advertise one. Save a draft to return later, or review and publish when ready.">
      {preview&&<p className="ops-muted">Exit role preview to save or publish changes.</p>}
      <form onSubmit={event=>{event.preventDefault();if(preview||busy||confirmDeletion)return;setMessage('');try{validatePromotion(sale,true);setConfirm(true);}catch(error){setMessage((error as Error).message);}}}>
        <div className="ops-fields">
          <Field title="Sale type"><select value={sale.type} onChange={event=>{
            const type=event.target.value as Promotion['type'];
            setSale({...sale,type,name:!sale.name||sale.name===sale.type?type:sale.name});setConfirm(false);setSaved('');
          }}>{saleTypes.map(type=><option key={type}>{type}</option>)}</select></Field>
          <Field title="Public title"><input maxLength={90} value={sale.name} onChange={e=>update('name',e.target.value)} placeholder="Christmas Sale"/></Field>
          <Field title="Percentage off (optional)" hint="Enter 20 to display 20% off. Leave blank to label the products On sale and let customers request a quote."><input type="number" step="0.01" min="0" max="100" value={sale.discount||''} onChange={e=>update('discount',Number(e.target.value))} placeholder="Leave blank for an offer without a percentage"/></Field>
          <Field title="First sale day" hint="The promotion starts at midnight in Jamaica on this day."><input type="date" value={sale.starts} onChange={e=>update('starts',e.target.value)}/></Field>
          <Field title="Last sale day" hint="This date is included. The sale ends at the end of the day in Jamaica."><input type="date" min={sale.starts||undefined} value={sale.ends} onChange={e=>update('ends',e.target.value)}/></Field>
          <label className="campaign-toggle"><input type="checkbox" checked={sale.enabled} onChange={e=>update('enabled',e.target.checked)}/> Enable this promotion when published</label>
        </div>
        <Field title="Offer details and exclusions"><textarea maxLength={600} value={sale.details} onChange={e=>update('details',e.target.value)} placeholder="Add any quantity requirements, exclusions or stock limitations."/></Field>
        <fieldset className="campaign-products">
          <legend>Sale products ({selected.length} selected)</legend>
          <p className="ops-muted">Tick the products to feature. Manage which products are public in the Products workspace.</p>
          <Field title="Find a public product"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name or SKU"/></Field>
          {selected.length>0&&<div className="campaign-chips" aria-label="Selected products">{selected.map(product=><button type="button" key={product.id} onClick={()=>update('productIds',sale.productIds.filter(id=>id!==product.id))} aria-label={'Remove '+product.name}>{product.name} ×</button>)}</div>}
          {unavailable.length>0&&<p><button type="button" onClick={()=>update('productIds',sale.productIds.filter(id=>publicIds.has(id)))}>Remove {unavailable.length} unavailable product(s)</button></p>}
          <div className="campaign-product-options">{matches.map(product=><label key={product.id}><input type="checkbox" checked={sale.productIds.includes(product.id)} disabled={sale.productIds.length>=60&&!sale.productIds.includes(product.id)} onChange={e=>update('productIds',e.target.checked?[...sale.productIds,product.id]:sale.productIds.filter(id=>id!==product.id))}/><span>{product.name}<small>{product.sku}</small></span></label>)}
          {!matches.length&&<p className="ops-muted">No public products match. Publish products in the Products tab before adding them to a sale.</p>}</div>
        </fieldset>
        <Feedback message={message||(action.failed?action.message:saved)} failed={!!message||action.failed}/>
        <div className="ops-actions">
          <button type="button" disabled={preview||busy||confirmDeletion} onClick={()=>void save(sale,false)}>Save draft</button>
          <button type="submit" className="ops-primary" disabled={preview||busy||confirmDeletion}>Review and publish</button>
        </div>
        {confirm&&<div className="campaign-review">
          <strong>{sale.enabled?(sale.name+(sale.discount>0?' · '+sale.discount+'% off':'')): 'Turn off the website promotion'}</strong>
          {sale.enabled&&<p>{selected.length} public products · {sale.starts} to {sale.ends} · {promotionStatus(sale)}</p>}
          <div className="ops-actions"><button type="button" className="ops-primary" disabled={busy||confirmDeletion} onClick={()=>void save(sale,true)}>Confirm publish</button><button type="button" onClick={()=>setConfirm(false)}>Back to editing</button></div>
        </div>}
      </form>
    </Panel>
    <Panel title="Homepage promotion preview" note="This updates as you edit. The preview stays private until you publish.">
      <div data-store-theme={theme}><SalePromotion sale={sale} products={products} preview/></div>
    </Panel>
  </>;
}

export function Themes() {
  const record=useWorkspace<CampaignRecord>('website',{route:campaignRoutes.theme});
  return <>
    <Feedback message={record.error} failed/>
    {record.data?<ThemeForm record={record.data} reload={record.reload}/>:!record.error&&<p role="status">Loading themes…</p>}
  </>;
}

function ThemeForm({record,reload}:{record:CampaignRecord;reload:()=>Promise<CampaignRecord>}) {
  const {preview}=useOps();
  const action=useAction();
  const live=findTheme(record.published.theme)||themes[0];
  const [chosen,setChosen]=useState<ThemeId>(()=>live.id);
  const [playback,setPlayback]=useState(0);
  const active=findTheme(chosen)||themes[0];
  return <Panel title="Choose a storefront theme" note="Select a design to preview its artwork and effects. Apply it when you’re ready to change the public storefront. Choose Classic to restore the original look.">
    <p><strong>Currently live</strong> · {live.name}</p>
    <fieldset className="campaign-themes">
      <legend className="sr-only">Seasonal themes</legend>
      {themes.map(theme=><label className="campaign-theme" data-store-theme={theme.id} key={theme.id}>
        <input type="radio" name="storefront-theme" value={theme.id} checked={chosen===theme.id} onChange={()=>setChosen(theme.id)}/>
        <span className="campaign-theme-card-art"><SeasonalScene theme={theme.id}/></span>
        <span className="campaign-theme-card-body">
          <strong>{theme.name}</strong>
          <small>{theme.detail}</small>
          {live.id===theme.id&&<span className="campaign-theme-card-live">Live on site</span>}
        </span>
      </label>)}
    </fieldset>
    <div className="campaign-theme-preview" data-store-theme={active.id}>
      <div className="campaign-preview-top"><strong>Preview · {active.name}</strong>{active.greeting&&<span className="storefront-season-greeting">{active.greeting}</span>}</div>
      <div className="campaign-preview-brand"><Brand/></div>
      <div className="campaign-preview-hero">
        {active.id!=='classic'&&<SeasonalScene key={active.id+'-'+playback} theme={active.id} loop/>}
        <div className="campaign-preview-copy"><h3>Electrical supplies.<br/>Kingston, Jamaica.</h3><span className="button amber">Browse products</span></div>
      </div>
    </div>
    <p className="ops-muted">Effects follow the visitor’s motion preferences. Christmas snow and lights loop and can be paused. Use Promotions to advertise a sale.</p>
    {preview&&<p className="ops-muted">Exit role preview to apply a theme.</p>}
    <Feedback message={action.message} failed={action.failed}/>
    <div className="campaign-preview-actions">
      <button type="button" className="ops-primary" disabled={preview||action.busy||chosen===live.id} onClick={()=>void action.run('campaign_save',{kind:'theme',publish:true,revision:record.revision,value:chosen},reload,active.name+' theme is live.')}>Apply {active.name} theme</button>
      {active.id!=='classic'&&<button type="button" className="campaign-replay-effects" onClick={()=>setPlayback(current=>current+1)}>Replay effects</button>}
    </div>
  </Panel>;
}
