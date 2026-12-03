import {
  managedMediaKind,mediaLabel,mediaLimit,mediaPath,videoLimit,videoLimitMB,videoMimeTypes,
} from '../../../lib/media';
import {objectPath,staffBearer,storageRequest} from '../../../lib/media-server';
import {missingRpc,response,sameOrigin,supabase} from '../../../lib/operations-server';

export const dynamic='force-dynamic';

export async function GET(req:Request) {
  const token=staffBearer(req);
  if(!token)return response({error:'Sign in to open the media library.'},401);
  try{
    const params=new URL(req.url).searchParams;
    const kind=params.get('kind')==='video'?'video':'image';
    const query=(params.get('q')||'').toLowerCase().replace(/[^a-z0-9 -]/g,'').trim().replace(/ +/g,'-').slice(0,70);
    const offset=Math.max(0,Math.min(10000,Math.trunc(Number(params.get('offset'))||0)));
    const limit=8;
    const rpc=kind==='video'?'vcs_popup_video_library':'vcs_media_library';
    const rows=await supabase<{name:string;created_at?:string}[]>('/rest/v1/rpc/'+rpc,{
      token,body:{p_query:query,p_offset:offset},
    });
    return response({items:rows.slice(0,limit).filter(row=>managedMediaKind(mediaPath+row.name)===kind).map(row=>({
      src:mediaPath+row.name,label:mediaLabel(row.name),createdAt:row.created_at,
    })),more:rows.length>limit,limit});
  }catch(error){
    const message=error instanceof Error?error.message:'';
    if(missingRpc(error))return response({error:'The video library is unavailable. Try the direct video link field.'},503);
    if(message.includes('permission required'))return response({error:message},403);
    return response({error:'Could not open the media library.'},message.includes('session expired')?401:502);
  }
}

function validFile(bytes:Uint8Array,extension:string) {
  const header=new TextDecoder().decode(bytes.subarray(0,128));
  if(extension==='mp4')return bytes.length>=16&&header.slice(4,8)==='ftyp';
  if(extension==='webm')return bytes.length>=16&&bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3&&header.includes('webm');
  return bytes.length>=20&&header.slice(0,4)==='RIFF'&&header.slice(8,12)==='WEBP'
    &&new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(4,true)===bytes.length-8;
}

export async function POST(req:Request) {
  if(!sameOrigin(req))return response({error:'Invalid origin.'},403);
  const token=staffBearer(req);
  if(!token)return response({error:'Sign in to upload media.'},401);
  const type=req.headers.get('content-type');
  const extension=type===videoMimeTypes.mp4?'mp4':type===videoMimeTypes.webm?'webm':type==='image/webp'?'webp':null;
  if(!extension||!type)return response({error:'Choose a JPEG, PNG, WebP, MP4 or WebM file.'},415);
  const video=extension!=='webp';
  const limit=video?videoLimit:mediaLimit;
  const tooLarge=video?'Choose a video up to '+videoLimitMB+' MB.':'The prepared image must be under 2 MB.';
  if(Number(req.headers.get('content-length'))>limit)return response({error:tooLarge},413);
  try{
    const permission=video?'vcs_can_manage_popup_video':'vcs_can_manage_media';
    if(!await supabase<boolean>('/rest/v1/rpc/'+permission,{token,body:{}})){
      return response({error:video?'Website access is required.':'Website or product access is required.'},403);
    }
    if(!req.body)return response({error:'Choose a file to upload.'},400);
    const reader=req.body.getReader();
    const bytes=new Uint8Array(limit);
    let length=0;
    for(;;){
      const part=await reader.read();
      if(part.done)break;
      if(length+part.value.byteLength>limit){
        await reader.cancel();
        return response({error:tooLarge},413);
      }
      bytes.set(part.value,length);
      length+=part.value.byteLength;
    }
    const file=bytes.subarray(0,length);
    if(!validFile(file,extension))return response({error:video?'Choose a valid MP4 or WebM video.':'The prepared image is not a valid WebP file.'},415);
    const fallback=video?'video':'photo';
    const label=(new URL(req.url).searchParams.get('name')||fallback).toLowerCase().replace(/\.[a-z0-9]+$/,'')
      .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70)||fallback;
    const name=crypto.randomUUID()+'-'+label+'.'+extension;
    const saved=await storageRequest(objectPath(name),{token,method:'POST',body:file,type});
    if(!saved.ok)return response({error:'The file could not be uploaded. Try again.'},saved.status===401?401:502);
    return response({src:mediaPath+name,label:mediaLabel(name)},201);
  }catch(error){
    if(missingRpc(error))return response({error:'Video uploads are unavailable. Try the direct video link field.'},503);
    return response({error:'The file could not be uploaded. Try again.'},error instanceof Error&&error.message.includes('session expired')?401:502);
  }
}
