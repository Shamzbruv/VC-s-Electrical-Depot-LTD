import {currentStorefrontCampaigns} from '../../../lib/campaigns-server';
import {response} from '../../../lib/operations-server';

export const dynamic='force-dynamic';
export async function GET() {
  return response(await currentStorefrontCampaigns());
}
