export const mediaLimit=2*1024*1024;
export const videoLimitMB=20;
export const videoLimit=videoLimitMB*1024*1024;
export const mediaBucket='staff-media';
export const videoBucket='staff-popup-videos';
export const mediaPath='/api/media/';
export const mediaNamePattern=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}-[a-z0-9-]{1,70}\.(webp|mp4|webm)$/;
export const videoMimeTypes={mp4:'video/mp4',webm:'video/webm'} as const;

export type MediaKind='image'|'video';

export function managedMediaKind(url:string):MediaKind|undefined {
  if(!url.startsWith(mediaPath)||!mediaNamePattern.test(url.slice(mediaPath.length)))return undefined;
  return url.endsWith('.webp')?'image':'video';
}

export type MediaItem={src:string;label:string;createdAt?:string};
export function mediaLabel(name:string) {
  return name.slice(37,name.lastIndexOf('.')).replaceAll('-',' ');
}
