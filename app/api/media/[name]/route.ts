import {SB_URL} from '../../../../lib/config';
import {managedMediaKind,mediaPath,videoMimeTypes} from '../../../../lib/media';
import {objectPath,staffBearer,storageRequest} from '../../../../lib/media-server';
import {response,sameOrigin,supabase} from '../../../../lib/operations-server';

export const dynamic='force-dynamic';
type Context={params:Promise<{name:string}>};

export async function GET(req:Request,{params}:Context) {
  const {name}=await params;
  const kind=managedMediaKind(mediaPath+name);
  if(!kind)return new Response(null,{status:404});
  const token=staffBearer(req);
  const requestedRange=req.headers.get('range');
  const range=kind==='video'&&requestedRange&&/^bytes=(?:\d+-\d*|-\d+)$/.test(requestedRange)?requestedRange:undefined;
  try{
    const stored=await storageRequest('authenticated/'+objectPath(name),{token,range});
    if(!stored.ok||!stored.body){
      const contentRange=stored.headers.get('content-range');
      if(stored.status===416&&contentRange)return new Response(null,{status:416,headers:{'Content-Range':contentRange,'Cache-Control':'no-store'}});
      return new Response(null,{
        status:stored.status>=500?502:token&&stored.status===401?401:404,headers:{'Cache-Control':'no-store'},
      });
    }
    const headers=new Headers({
      'Content-Type':kind==='image'?'image/webp':name.endsWith('.mp4')?videoMimeTypes.mp4:videoMimeTypes.webm,
      'X-Content-Type-Options':'nosniff',
      'Cache-Control':token||kind==='video'?'private, no-store':'public, max-age=60',
      'Vary':'Authorization',
    });
    for(const name of ['Accept-Ranges','Content-Range','Content-Length']){
      const value=stored.headers.get(name);
      if(value&&(name!=='Content-Length'||!stored.headers.has('content-encoding')))headers.set(name,value);
    }
    return new Response(stored.body,{status:stored.status,headers});
  }catch{return new Response(null,{status:502,headers:{'Cache-Control':'no-store'}});}
}

export async function POST(req:Request,{params}:Context) {
  if(!sameOrigin(req))return response({error:'Invalid origin.'},403);
  const {name}=await params;
  if(managedMediaKind(mediaPath+name)!=='video')return response({error:'Video not found.'},404);
  const token=staffBearer(req);
  if(!token)return response({error:'Sign in to preview this video.'},401);
  try{
    if(!await supabase<boolean>('/rest/v1/rpc/vcs_can_manage_popup_video',{token,body:{}})){
      return response({error:'Website access is required.'},403);
    }
    const path=objectPath(name);
    const signed=await storageRequest('sign/'+path,{token,method:'POST',type:'application/json',body:JSON.stringify({expiresIn:3600})});
    if(!signed.ok)return response({error:'The video preview is unavailable.'},signed.status===401?401:404);
    const {signedURL}=await signed.json() as {signedURL?:string};
    if(!signedURL?.startsWith('/object/sign/'+path+'?'))return response({error:'The video preview is unavailable.'},502);
    return response({src:SB_URL+'/storage/v1'+signedURL});
  }catch(error){
    return response({error:'The video preview is unavailable.'},error instanceof Error&&error.message.includes('session expired')?401:502);
  }
}
