import {jamaicaDay,validDate} from './campaigns';
import {managedMediaKind} from './media';

export const popupPlacements=['all','home','catalogue'] as const;
export const maxPopups=10;
export const maxSlides=6;
export type PopupSlide={id:string;kind:'image'|'video';src:string;caption:string;autoplay:boolean};
export type StorefrontPopup={
  id:string;title:string;message:string;enabled:boolean;starts:string;ends:string;
  delaySeconds:number;repeatHours:number;priority:number;placement:typeof popupPlacements[number];
  buttonText:string;buttonHref:string;slides:PopupSlide[];
};
export type PopupSettings={gapSeconds:number;maxPerVisit:number;popups:StorefrontPopup[]};
export type PopupVisit={seconds:number;count:number;seen:string[]};
export type PopupHistory={last:number;seen:Record<string,number>};
export const emptyPopupSettings:PopupSettings={gapSeconds:90,maxPerVisit:2,popups:[]};

export const newPopupSlide=(id:string):PopupSlide=>({id,kind:'image',src:'',caption:'',autoplay:true});
export const newPopup=(id:string):StorefrontPopup=>({
  id,title:'',message:'',enabled:false,starts:'',ends:'',delaySeconds:20,repeatHours:0,
  priority:5,placement:'all',buttonText:'',buttonHref:'',slides:[],
});
const idPattern=/^[a-z0-9-]{1,80}$/;
const record=(value:unknown)=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const string=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max;
const integer=(value:unknown,min:number,max:number)=>typeof value==='number'&&Number.isInteger(value)&&value>=min&&value<=max;

export function popupUrl(value:string,kind:'image'|'video'|'link') {
  if(!value||value.length>1000||/[\s\\]/.test(value))return false;
  if(value.startsWith('/')&&!value.startsWith('//'))return kind!=='video'||managedMediaKind(value)==='video';
  try {
    const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password)return false;
    return kind!=='video'||/\.(mp4|webm)$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export function validatePopupSettings(value:unknown,publish=false):PopupSettings {
  const settings=record(value);
  if(!integer(settings.gapSeconds,15,3600)||!integer(settings.maxPerVisit,1,10)||
     !Array.isArray(settings.popups)||settings.popups.length>maxPopups){
    throw Error('Set a gap of 15 to 3,600 seconds and a visit limit of 1 to 10 pop-ups.');
  }
  const ids=new Set<string>();
  const popups=settings.popups.map((entry:unknown)=>{
    const popup=record(entry) as unknown as StorefrontPopup;
    if(typeof popup.id!=='string'||!idPattern.test(popup.id)||ids.has(popup.id)||
       !string(popup.title,90)||!string(popup.message,500)||typeof popup.enabled!=='boolean'||
       !string(popup.starts,10)||!string(popup.ends,10)||(popup.starts&&!validDate(popup.starts))||
       (popup.ends&&!validDate(popup.ends))||(popup.starts&&popup.ends&&popup.starts>popup.ends)||
       !integer(popup.delaySeconds,0,600)||!integer(popup.repeatHours,0,720)||!integer(popup.priority,1,10)||
       !popupPlacements.includes(popup.placement)||!string(popup.buttonText,45)||!string(popup.buttonHref,1000)||
       (popup.buttonHref.trim()&&!popupUrl(popup.buttonHref.trim(),'link'))||
       !Array.isArray(popup.slides)||popup.slides.length>maxSlides){
      throw Error('Check the pop-up title, dates, delay, priority and button link.');
    }
    ids.add(popup.id);
    const slideIds=new Set<string>();
    const slides=popup.slides.map(entry=>{
      const slide=record(entry) as unknown as PopupSlide;
      if(typeof slide.id!=='string'||!idPattern.test(slide.id)||slideIds.has(slide.id)||
         !['image','video'].includes(slide.kind)||!string(slide.src,1000)||!string(slide.caption,160)||
         typeof slide.autoplay!=='boolean'||(slide.src.trim()&&!popupUrl(slide.src.trim(),slide.kind))){
        throw Error('Choose an image or an MP4 or WebM video from the media library, upload one, or enter a valid link.');
      }
      if(publish&&popup.enabled&&!slide.src.trim())throw Error('Fill in or remove empty slides before publishing an enabled pop-up.');
      slideIds.add(slide.id);
      return {id:slide.id,kind:slide.kind,src:slide.src.trim(),caption:slide.caption.trim(),autoplay:slide.autoplay};
    });
    if(publish&&popup.enabled&&(!popup.title.trim()||(!popup.message.trim()&&!slides.length)||
       Boolean(popup.buttonText.trim())!==Boolean(popup.buttonHref.trim()))){
      throw Error('Enabled pop-ups need a title and either a message or media. Enter both button fields or leave both blank.');
    }
    return {
      id:popup.id,title:popup.title.trim(),message:popup.message.trim(),enabled:popup.enabled,
      starts:popup.starts,ends:popup.ends,delaySeconds:popup.delaySeconds,repeatHours:popup.repeatHours,
      priority:popup.priority,placement:popup.placement,buttonText:popup.buttonText.trim(),buttonHref:popup.buttonHref.trim(),slides,
    };
  });
  return {gapSeconds:settings.gapSeconds as number,maxPerVisit:settings.maxPerVisit as number,popups};
}

export function popupStatus(popup:StorefrontPopup,day=jamaicaDay()) {
  if(!popup.enabled)return 'Off';
  if(popup.starts&&day<popup.starts)return 'Scheduled';
  if(popup.ends&&day>popup.ends)return 'Ended';
  return 'Live';
}

export function allowsPopup(placement:StorefrontPopup['placement'],path:string) {
  if(path==='/')return placement!=='catalogue';
  if(path==='/shop'||path.startsWith('/product/')||path.startsWith('/supplies/'))return placement!=='home';
  return placement==='all'&&path.startsWith('/info/');
}

export function nextPopup(settings:PopupSettings,path:string,visit:PopupVisit,history:PopupHistory,now=Date.now()) {
  if(visit.count>=settings.maxPerVisit||now-history.last<settings.gapSeconds*1000)return undefined;
  const day=jamaicaDay(new Date(now));
  return settings.popups.filter(popup=>{
    if(popupStatus(popup,day)!=='Live'||!allowsPopup(popup.placement,path)||visit.seconds<popup.delaySeconds)return false;
    if(popup.repeatHours===0)return !visit.seen.includes(popup.id);
    return now-(history.seen[popup.id]||0)>=popup.repeatHours*3600000;
  }).sort((first,second)=>second.priority-first.priority||(history.seen[first.id]||0)-(history.seen[second.id]||0))[0];
}

export type StorefrontCampaigns={sale:{title:string}|null;popups:PopupSettings};
