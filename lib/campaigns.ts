export const campaignRoutes = {
  promotion: '/info/storefront-promotion',
  theme: '/info/storefront-theme',
  popups: '/info/storefront-popups',
} as const;

export const saleTypes = ['Christmas Sale','New Year Sale','Easter Sale','Summer Sale','Independence Sale','Black Friday','Clearance','Special Offer'] as const;

export const themes = [
  {id:'classic', name:'Classic', accent:'#ffbf00', dark:'#20326b', detail:'The original navy and gold.'},
  {id:'new-year', name:'New Year', accent:'#e6c675', dark:'#272139', detail:'Champagne gold and midnight plum.'},
  {id:'valentine', name:'Valentine’s', accent:'#ffc5d4', dark:'#76264b', detail:'Rose and burgundy.'},
  {id:'easter', name:'Easter', accent:'#d8e59c', dark:'#443773', detail:'Lilac and spring green.'},
  {id:'summer', name:'Summer Sale', accent:'#ffd35e', dark:'#0a5965', detail:'Sunshine and Caribbean teal.'},
  {id:'independence', name:'Emancipation & Independence', accent:'#ffcf43', dark:'#0b4c34', detail:'Jamaican green, gold and black.'},
  {id:'heroes', name:'National Heroes Day', accent:'#f1ce8a', dark:'#47301e', detail:'Bronze and warm gold.'},
  {id:'black-friday', name:'Black Friday', accent:'#ffe16b', dark:'#202123', detail:'Graphite and bright yellow.'},
  {id:'christmas', name:'Christmas', accent:'#ffdb77', dark:'#164736', detail:'Evergreen, red and a Santa hat on the logo.'},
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
