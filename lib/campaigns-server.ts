import {catalog} from './catalog';
import {emptyPopupSettings,validatePopupSettings,type StorefrontCampaigns} from './popups';
import {campaignRoutes,findTheme,promotionStatus,validatePromotion} from './campaigns';
import {supabase} from './operations-server';

async function publishedCampaign(route:string) {
  const [row]=await supabase<{published:Record<string,unknown>}[]>(
    '/rest/v1/website_edits?select=published&route=eq.'+encodeURIComponent(route),
  );
  return row?.published;
}

export async function currentPromotion() {
  try {
    const record=await publishedCampaign(campaignRoutes.promotion);
    const sale=validatePromotion(record?.promotion,true);
    return promotionStatus(sale)==='Live'?sale:null;
  } catch {
    return null;
  }
}

export async function currentTheme() {
  try {
    const record=await publishedCampaign(campaignRoutes.theme);
    return findTheme(record?.theme)?.id||'classic';
  } catch {
    return 'classic';
  }
}

export async function currentStorefrontCampaigns():Promise<StorefrontCampaigns> {
  const [sale,settings]=await Promise.all([
    currentPromotion(),
    publishedCampaign(campaignRoutes.popups).then(record=>validatePopupSettings(record?.popups,true)).catch(()=>emptyPopupSettings),
  ]);
  const visibleSale=sale&&(await catalog()).some(product=>sale.productIds.includes(product.id));
  return {
    sale:visibleSale&&sale?{title:sale.name}:null,
    popups:{...settings,popups:settings.popups.filter(popup=>popup.enabled)},
  };
}
