'use client';

import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {Tag} from 'lucide-react';
import {allowsPopup,nextPopup,type PopupHistory,type PopupVisit,type StorefrontCampaigns,type StorefrontPopup} from '../lib/popups';
import {PopupDialog} from './popup-card';

const CampaignContext=createContext<StorefrontCampaigns|null>(null);
const visitKey='vcs-popup-visit-v1';
const historyKey='vcs-popup-history-v1';

function load<T>(storage:'sessionStorage'|'localStorage',key:string,fallback:T):T {
  try {return JSON.parse(window[storage].getItem(key)||'null') as T||fallback;} catch {return fallback;}
}

function save(storage:'sessionStorage'|'localStorage',key:string,value:unknown) {
  try {window[storage].setItem(key,JSON.stringify(value));} catch {}
}

export function SaleNotice() {
  const campaigns=useContext(CampaignContext);
  const path=usePathname();
  if(path==='/'||path==='/shop'||!campaigns?.sale)return null;
  return <a className="header-sale-note" href="/#current-sale" data-website-ignore>
    <Tag size={13} aria-hidden="true"/><span>{campaigns.sale.title}</span><span aria-hidden="true">·</span> See offers
  </a>;
}

export default function StorefrontCampaignsLayer({children}:{children:ReactNode}) {
  const path=usePathname();
  const publicSite=allowsPopup('all',path)||path==='/quotes';
  const [campaigns,setCampaigns]=useState<StorefrontCampaigns|null>(null);
  const [visible,setVisible]=useState<StorefrontPopup|null>(null);
  const visit=useRef<PopupVisit|null>(null);
  const history=useRef<PopupHistory|null>(null);

  useEffect(()=>{
    if(!publicSite||new URLSearchParams(location.search).has('websitePreview'))return;
    const controller=new AbortController();
    const refresh=()=>{
      if(document.hidden)return;
      fetch('/api/storefront-campaigns',{signal:controller.signal})
        .then(response=>response.ok?response.json() as Promise<StorefrontCampaigns>:null)
        .then(data=>{if(data&&!controller.signal.aborted)setCampaigns(data);})
        .catch(()=>{});
    };
    refresh();
    const interval=setInterval(refresh,120000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{
      clearInterval(interval);controller.abort();
      document.removeEventListener('visibilitychange',refresh);
    };
  },[publicSite]);

  const active=visible&&allowsPopup(visible.placement,path)?visible:null;
  useEffect(()=>{
    if(visible&&!allowsPopup(visible.placement,path))setVisible(null);
  },[visible,path]);
  useEffect(()=>{
    if(!allowsPopup('all',path)||new URLSearchParams(location.search).has('websitePreview'))return;
    visit.current??=load('sessionStorage',visitKey,{seconds:0,count:0,seen:[]});
    history.current??=load('localStorage',historyKey,{last:0,seen:{}});
    let previous=performance.now();
    let wasHidden=document.hidden;
    const tick=()=>{
      const now=performance.now();
      const countTime=!wasHidden&&!document.hidden;
      const elapsed=Math.min((now-previous)/1000,2);
      previous=now;wasHidden=document.hidden;
      if(!countTime)return;
      const current=visit.current!;
      current.seconds+=elapsed;
      if(current.seconds%5<elapsed)save('sessionStorage',visitKey,current);
      if(!campaigns||visible||document.querySelector('dialog[open]')||
         document.activeElement?.matches('input,textarea,select,[contenteditable="true"]'))return;
      const shared=load('localStorage',historyKey,history.current!);
      const popup=nextPopup(campaigns.popups,path,current,shared);
      if(!popup)return;
      const shownAt=Date.now();
      current.count+=1;
      if(!current.seen.includes(popup.id))current.seen.push(popup.id);
      const recent=Object.entries({...shared.seen,[popup.id]:shownAt})
        .filter(([,time])=>shownAt-time<31*86400000).sort(([,a],[,b])=>b-a).slice(0,100);
      history.current={last:shownAt,seen:Object.fromEntries(recent)};
      save('sessionStorage',visitKey,current);
      save('localStorage',historyKey,history.current);
      setVisible(popup);
    };
    const interval=setInterval(tick,750);
    const pause=()=>{previous=performance.now();wasHidden=document.hidden;};
    document.addEventListener('visibilitychange',pause);
    return ()=>{
      clearInterval(interval);
      document.removeEventListener('visibilitychange',pause);
      if(visit.current)save('sessionStorage',visitKey,visit.current);
    };
  },[campaigns,path,visible]);

  return <CampaignContext.Provider value={publicSite?campaigns:null}>
    {children}
    {active&&<PopupDialog key={active.id} popup={active} onClose={()=>setVisible(null)}/>}
  </CampaignContext.Provider>;
}
