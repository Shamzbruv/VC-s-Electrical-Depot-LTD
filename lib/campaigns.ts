export const campaignRoutes = {
  promotion: '/info/storefront-promotion',
  theme: '/info/storefront-theme',
  popups: '/info/storefront-popups',
} as const;

export const saleTypes = ['Christmas Sale','New Year Sale','Easter Sale','Summer Sale','Independence Sale','Black Friday','Clearance','Special Offer'] as const;

export const themes = [
  {id:'classic', name:'Classic', greeting:'', detail:'VC’s original navy-and-gold storefront.'},
  {id:'new-year', name:'New Year', greeting:'Happy New Year', detail:'Gold fireworks over a midnight-plum sky.'},
  {id:'valentine', name:'Valentine’s', greeting:'Happy Valentine’s Day', detail:'Rose-coloured hearts and a satin ribbon.'},
  {id:'easter', name:'Easter', greeting:'Happy Easter', detail:'Patterned eggs and a wash of spring colour.'},
  {id:'summer', name:'Summer Sale', greeting:'Summer at VC’s', detail:'A golden sunrise and rolling Caribbean waves.'},
  {id:'independence', name:'Emancipation & Independence', greeting:'Celebrating Jamaica', detail:'Green, gold and black ribbons inspired by the Jamaican flag.'},
  {id:'heroes', name:'National Heroes Day', greeting:'National Heroes Day', detail:'A bronze medallion with a warm, commemorative glow.'},
  {id:'black-friday', name:'Black Friday', greeting:'Black Friday', detail:'Electric bolts and bold industrial stripes.'},
  {id:'christmas', name:'Christmas', greeting:'Merry Christmas', detail:'Falling snow, glowing string lights and the festive logo.'},
] as const;

export type ThemeId=typeof themes[number]['id'];
export const findTheme=(value:unknown)=>themes.find(theme=>theme.id===value);
export type Promotion={
  enabled:boolean; name:string; type:typeof saleTypes[number]; discount:number;
  starts:string; ends:string; details:string; productIds:string[];
};
export const emptyPromotion:Promotion={
  enabled:false,name:'',type:'Christmas Sale',discount:0,starts:'',ends:'',details:'',productIds:[],
};

export function jamaicaDay(now=new Date()) {
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Jamaica',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  return ['year','month','day'].map(key=>parts.find(part=>part.type===key)?.value).join('-');
}

export function validDate(value:string) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const day=new Date(value+'T00:00:00Z');
  return !Number.isNaN(+day)&&day.toISOString().slice(0,10)===value;
}

export function validatePromotion(value:unknown,publishing=false):Promotion {
  const raw=value && typeof value==='object' ? value as Partial<Promotion> : {};
  const {enabled,name,type,starts,ends,details,productIds}=raw;
  const discount=raw.discount??0;
  if(typeof enabled!=='boolean'||typeof name!=='string'||name.length>90||!type||!saleTypes.includes(type)||
      typeof discount!=='number'||!Number.isFinite(discount)||discount<0||discount>100||
      typeof starts!=='string'||typeof ends!=='string'||(starts!==''&&!validDate(starts))||
      (ends!==''&&!validDate(ends))||(starts&&ends&&starts>ends)||typeof details!=='string'||details.length>600||
      !Array.isArray(productIds)||productIds.length>60||!productIds.every(id=>typeof id==='string'&&/^[\w-]{1,80}$/.test(id))) {
    throw Error('Check the sale details. Leave the percentage blank or enter up to 100%, and use an end date on or after the start date.');
  }
  if(publishing&&enabled&&(!name.trim()||!starts||!ends||!productIds.length)){
    throw Error('To publish an active sale, enter a title, both dates and at least one public product.');
  }
  return {enabled,name:name.trim(),type,discount,starts,ends,details:details.trim(),productIds:[...new Set(productIds)]};
}

export function promotionStatus(sale:Promotion,day=jamaicaDay()) {
  if(!sale.enabled)return 'Off';
  if(sale.starts>day)return 'Scheduled';
  if(sale.ends<day)return 'Ended';
  return 'Live';
}

export type CampaignRecord={revision:number;draft:Record<string,unknown>;published:Record<string,unknown>};
