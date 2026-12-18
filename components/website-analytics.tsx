'use client';

import {useEffect,useState,useRef} from 'react';
import {usePathname} from 'next/navigation';

const ID='G-7SVHLBB783';
const KEY='vc-analytics-choice';
// Keep collection paused until property access is isolated to authorized recipients.
const COLLECTION_ENABLED=false;
type AnalyticsWindow=Window & {dataLayer?:unknown[];gtag?:(...args:unknown[])=>void};
const isPublic=(path:string)=>path==='/'||path==='/shop'||path==='/quotes'||/^\/(info|product|supplies)\/[a-zA-Z0-9%_-]+$/.test(path);
const production=()=>COLLECTION_ENABLED&&['vcselectricaldepot.com','www.vcselectricaldepot.com'].includes(location.hostname);
const permitted=()=>production()&&isPublic(location.pathname)&&!new URLSearchParams(location.search).has('websitePreview')&&localStorage.getItem(KEY)==='allow';
export function trackWebsiteEvent(name:string,params:Record<string,string>={}){
  try {if(permitted())(window as AnalyticsWindow).gtag?.('event',name,params);}catch{/* analytics must never interrupt the website */}
}
export default function WebsiteAnalytics(){
  const path=usePathname();
  const [choice,setChoice]=useState<string|null|undefined>(undefined);
  const lastPage=useRef('');
  const lastReferrer=useRef('');
  useEffect(()=>{try{if(production())setChoice(localStorage.getItem(KEY));}catch{/* no consent storage, no tracking */}},[]);
  useEffect(()=>{
    if(choice!=='allow'||!path||!isPublic(path))return;
    try{
      if(!permitted())return;
      const w=window as AnalyticsWindow;
      if(!w.gtag){
        w.dataLayer=w.dataLayer||[];
        w.gtag=function(){w.dataLayer!.push(arguments);};
        w.gtag('js',new Date());
        w.gtag('config',ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
        const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+ID;document.head.appendChild(script);
      }
      const page=location.origin+path;
      if(lastPage.current!==page){
        let referrer=lastReferrer.current;
        if(!referrer&&document.referrer){try{referrer=new URL(document.referrer).origin;}catch{/* omit invalid referrer */}}
        w.gtag('event','page_view',{page_location:page,page_referrer:referrer,page_title:document.title});
        lastPage.current=page;lastReferrer.current=page;
      }
    }catch{/* optional measurement */}
    const click=(event:MouseEvent)=>{
      const a=event.target instanceof Element?event.target.closest('a[href]'):null;
      if(!a)return;
      const href=a.getAttribute('href')||'';
      if(href.startsWith('tel:'))trackWebsiteEvent('click_phone');
      else if(href.startsWith('mailto:'))trackWebsiteEvent('click_email');
      else if(/(?:wa\.me|api\.whatsapp\.com|whatsapp:\/\/)/i.test(href))trackWebsiteEvent('click_whatsapp');
      else if(/(?:maps\.google|google\.[^/]+\/maps|maps\.app\.goo\.gl)/i.test(href))trackWebsiteEvent('click_directions');
      else if(href.startsWith('/quotes'))trackWebsiteEvent('quote_interest');
    };
    document.addEventListener('click',click);return()=>document.removeEventListener('click',click);
  },[choice,path]);
  const choose=(value:string)=>{
    try{localStorage.setItem(KEY,value);if(value==='deny'&&(window as AnalyticsWindow).gtag){(window as AnalyticsWindow).gtag?.('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});location.reload();return;}setChoice(value);}catch{/* leave analytics disabled */}
  };
  if(choice===undefined||!path||!isPublic(path))return null;
  if(choice!==null)return path==='/info/privacy'?<div style={{padding:'16px',textAlign:'center'}}><button type="button" onClick={()=>choose(choice==='allow'?'deny':'allow')}>{choice==='allow'?'Disable optional analytics':'Enable optional analytics'}</button></div>:null;
  return <aside aria-label="Website analytics preferences" style={{position:'fixed',bottom:12,left:12,right:12,maxWidth:510,zIndex:1000,background:'#fff',color:'#10243f',border:'1px solid #dbe4ed',borderRadius:10,padding:16,boxShadow:'0 4px 22px #0003',fontSize:14}}><p style={{margin:'0 0 10px'}}>Help us improve our website with optional usage analytics. Your enquiry details are not included. <a href="/info/privacy" style={{textDecoration:'underline'}}>Privacy notice</a></p><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" className="button blue" onClick={()=>choose('allow')}>Allow analytics</button><button type="button" className="button outline" onClick={()=>choose('deny')}>Decline</button></div></aside>;
}
