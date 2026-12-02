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
