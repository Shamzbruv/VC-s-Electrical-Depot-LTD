'use client';

import {useEffect,useId,useRef,useState,type CSSProperties} from 'react';
import {ChevronLeft,ChevronRight,X} from 'lucide-react';
import {managedMediaKind} from '../lib/media';
import {popupUrl,type StorefrontPopup} from '../lib/popups';

export function PopupCard({popup,titleId,preview=false,mediaUrls={}}:{
  popup:StorefrontPopup;titleId:string;preview?:boolean;mediaUrls?:Record<string,string>;
}) {
  const slides=popup.slides.filter(slide=>popupUrl(slide.src,slide.kind));
  const [index,setIndex]=useState(0);
  const [failedSlide,setFailedSlide]=useState('');
  const [reduceMotion,setReduceMotion]=useState(true);
  const touchX=useRef<number|null>(null);
  const video=useRef<HTMLVideoElement>(null);
  const at=Math.min(index,Math.max(0,slides.length-1));
  const slide=slides[at];
  const source=slide&&(mediaUrls[slide.src]||slide.src);
  const image=slide?.kind==='image'?source:undefined;
  const loadingVideo=!!(preview&&slide&&managedMediaKind(slide.src)==='video'&&!mediaUrls[slide.src]);
  const unavailable=failedSlide===slide?.id;
  const hasAction=popup.buttonText&&popupUrl(popup.buttonHref,'link');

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
  },[slide?.id,source,slide?.autoplay,reduceMotion]);

  function go(step:number) {
    setIndex((at+step+slides.length)%slides.length);
    setFailedSlide('');
  }
  return <div className="store-popup-card" data-has-media={!!slide} onKeyDown={event=>{
    if(slides.length<2||event.target instanceof HTMLVideoElement)return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();
      go(event.key==='ArrowLeft'?-1:1);
    }
  }}>
    {slide&&<div className="store-popup-media" aria-label="Pop-up media" data-media-kind={slide.kind}
      style={image&&!unavailable?{'--popup-art':`url(${JSON.stringify(image)})`} as CSSProperties:undefined}
      onTouchStart={event=>{
        touchX.current=slide.kind==='image'?event.touches[0]?.clientX??null:null;
      }} onTouchEnd={event=>{
        const from=touchX.current;
        touchX.current=null;
        const to=event.changedTouches[0]?.clientX;
        if(slides.length>1&&from!==null&&to!==undefined&&Math.abs(from-to)>45)go(from>to?1:-1);
      }} onTouchCancel={()=>{touchX.current=null;}}>
      {loadingVideo?<p role="status">Preparing video preview…</p>:unavailable?<p role="status">This slide could not load.</p>:image
        ?<img key={slide.id} src={image} alt={slide.caption||popup.title} onError={()=>setFailedSlide(slide.id)}/>
        :<video ref={video} key={slide.id} src={source} aria-label={slide.caption||popup.title} controls muted playsInline
            preload="metadata" onError={()=>setFailedSlide(slide.id)}/>}
    </div>}
    <div className="store-popup-panel">
      <div className="store-popup-copy">
        <div className="store-popup-brand">
          <img src="/brand/logo-mark.webp" width="36" height="36" alt=""/>
          <span>VC’s Electrical Depot</span>
        </div>
        <h2 id={titleId}>{popup.title||'Your pop-up title'}</h2>
        {popup.message&&<p>{popup.message}</p>}
        {hasAction&&(preview
          ?<span className="store-popup-action">{popup.buttonText}</span>
          :<a className="store-popup-action" href={popup.buttonHref}>{popup.buttonText}</a>)}
      </div>
      {(slide?.caption||slides.length>1)&&<div className="store-popup-footer">
        {slide?.caption&&<p className="store-popup-caption">{slide.caption}</p>}
        {slides.length>1&&<>
          <div className="store-popup-progress" aria-hidden="true">
            {slides.map((item,position)=><span key={item.id} data-current={position===at}/>)}
          </div>
          <div className="store-popup-controls">
            <span aria-live="polite" aria-atomic="true">{at+1} of {slides.length}</span>
            <div>
              <button type="button" onClick={()=>go(-1)} aria-label="Previous slide"><ChevronLeft size={19}/></button>
              <button type="button" onClick={()=>go(1)} aria-label="Next slide"><ChevronRight size={19}/></button>
            </div>
          </div>
        </>}
      </div>}
    </div>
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
  return <dialog ref={dialog} className="store-popup-dialog" data-website-ignore aria-labelledby={titleId} onCancel={event=>{
    event.preventDefault();dismiss();
  }} onClick={event=>{if(event.target===event.currentTarget)dismiss();}}>
    <div className="store-popup-inner">
      <button type="button" className="store-popup-close" autoFocus aria-label="Close pop-up" onClick={dismiss}><X size={20}/></button>
      <PopupCard popup={popup} titleId={titleId}/>
    </div>
  </dialog>;
}
