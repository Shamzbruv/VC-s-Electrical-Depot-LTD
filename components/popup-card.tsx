'use client';

import {useEffect,useId,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,X} from 'lucide-react';
import {popupUrl,type StorefrontPopup} from '../lib/popups';

export function PopupCard({popup,titleId,preview=false,photos={}}:{
  popup:StorefrontPopup;titleId:string;preview?:boolean;photos?:Record<string,string>;
}) {
  const slides=popup.slides.filter(slide=>popupUrl(slide.src,slide.kind));
  const [index,setIndex]=useState(0);
  const [failedSlide,setFailedSlide]=useState('');
  const [reduceMotion,setReduceMotion]=useState(true);
  const touchX=useRef<number|null>(null);
  const video=useRef<HTMLVideoElement>(null);
  const at=Math.min(index,Math.max(0,slides.length-1));
  const slide=slides[at];

  useEffect(()=>{
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>setReduceMotion(preference.matches);
    sync();
    preference.addEventListener('change',sync);
    return ()=>preference.removeEventListener('change',sync);
  },[]);

  useEffect(()=>{
    const player=video.current;
    if(player&&slide?.autoplay&&!reduceMotion){
      player.muted=true;
      void player.play().catch(()=>{});
    }
  },[slide?.id,slide?.src,slide?.autoplay,reduceMotion]);

  function go(step:number) {
    setIndex((at+step+slides.length)%slides.length);
    setFailedSlide('');
  }
  return <div className="store-popup-card">
    <div className="store-popup-copy">
      <h2 id={titleId}>{popup.title||'Your pop-up title'}</h2>
      {popup.message&&<p>{popup.message}</p>}
    </div>
    {slide&&<div className="store-popup-gallery" aria-label="Pop-up media" onKeyDown={event=>{
      if(slides.length<2||event.target instanceof HTMLVideoElement)return;
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
        event.preventDefault();
        go(event.key==='ArrowLeft'?-1:1);
      }
    }}>
      <div className="store-popup-media" onTouchStart={event=>{
        touchX.current=slide.kind==='image'?event.touches[0]?.clientX??null:null;
      }} onTouchEnd={event=>{
        const from=touchX.current;
        touchX.current=null;
        const to=event.changedTouches[0]?.clientX;
        if(slides.length>1&&from!==null&&to!==undefined&&Math.abs(from-to)>45)go(from>to?1:-1);
      }}>
        {failedSlide===slide.id?<p role="status">This slide could not load.</p>:slide.kind==='image'
          ?<img key={slide.id} src={photos[slide.src]||slide.src} alt={slide.caption||popup.title} onError={()=>setFailedSlide(slide.id)}/>
          :<video ref={video} key={slide.id} src={slide.src} aria-label={slide.caption||popup.title} controls muted playsInline
              preload="metadata" onError={()=>setFailedSlide(slide.id)}/>}
      </div>
      {slide.caption&&<p className="store-popup-caption">{slide.caption}</p>}
      {slides.length>1&&<div className="store-popup-controls">
        <button type="button" onClick={()=>go(-1)} aria-label="Previous slide"><ChevronLeft size={18}/></button>
        <span aria-live="polite">{at+1} / {slides.length}</span>
        <button type="button" onClick={()=>go(1)} aria-label="Next slide"><ChevronRight size={18}/></button>
      </div>}
    </div>}
    {popup.buttonText&&popupUrl(popup.buttonHref,'link')&&<div className="store-popup-action">
      {preview?<span className="button amber">{popup.buttonText}</span>:<a className="button amber" href={popup.buttonHref}>{popup.buttonText}</a>}
    </div>}
  </div>;
}

export function PopupDialog({popup,onClose}:{popup:StorefrontPopup;onClose:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const titleId=useId();
  useEffect(()=>{
    const element=dialog.current;
    if(!element)return;
    element.showModal();
    return ()=>{if(element.open)element.close();};
  },[]);
  const dismiss=()=>{dialog.current?.close();onClose();};
  return <dialog ref={dialog} className="store-popup-dialog" aria-labelledby={titleId} onCancel={event=>{
    event.preventDefault();dismiss();
  }} onClick={event=>{if(event.target===event.currentTarget)dismiss();}}>
    <div className="store-popup-inner">
      <button type="button" className="store-popup-close" autoFocus aria-label="Close pop-up" onClick={dismiss}><X size={20}/></button>
      <PopupCard popup={popup} titleId={titleId}/>
    </div>
  </dialog>;
}
