import type {NextConfig} from 'next';
import {PUBLIC_SITE_ORIGIN} from './lib/config';

const nextConfig:NextConfig={
  output:'standalone',
  poweredByHeader:false,
  // Place preview metadata in the head for link services that do not run JavaScript.
  htmlLimitedBots:/.*/,
  async redirects() {
    const aliases=['vcselectricaldepot.com','vc-s-electrical-depot-ltd-production.up.railway.app'];
    const publicRoutes=['/','/shop','/quotes','/info/:slug','/supplies/:slug','/product/:slug'];
    return aliases.flatMap(host=>publicRoutes.map(source=>({
      source,
      destination:PUBLIC_SITE_ORIGIN+source,
      has:[{type:'host' as const,value:host.replaceAll('.','\\.')}],
      missing:[{type:'query' as const,key:'websitePreview'}],
      permanent:true,
    })));
  },
  async headers() {
    return [{
      source:'/share/v2/:image',
      headers:[{key:'Cache-Control',value:'public, max-age=31536000, immutable'}],
    },{
      source:'/:path*',
      has:[{type:'query',key:'websitePreview'}],
      headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}],
    }];
  },
};
export default nextConfig;
