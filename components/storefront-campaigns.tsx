'use client';

import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {Tag} from 'lucide-react';
import {allowsPopup,nextPopup,type PopupHistory,type PopupVisit,type StorefrontCampaigns,type StorefrontPopup} from '../lib/popups';
import {PopupDialog} from './popup-card';

const CampaignContext=createContext<StorefrontCampaigns|null>(null);
const visitKey='vcs-popup-visit-v1';
const historyKey='vcs-popup-history-v1';
type PopupSession={visit:PopupVisit;history:PopupHistory;reloaded:boolean};

function load<T>(storage:'sessionStorage'|'localStorage',key:string,fallback:T):T {
  try {return JSON.parse(window[storage].getItem(key)||'null') as T||fallback;} catch {return fallback;}
}

function save(storage:'sessionStorage'|'localStorage',key:string,value:unknown) {
  try {window[storage].setItem(key,JSON.stringify(value));} catch {}
}

function startPopupSession():PopupSession {
  const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
  const original=navigation?.type==='reload'?new URL(navigation.name):null;
  const reloaded=Boolean(original&&allowsPopup('all',original.pathname)&&!original.searchParams.has('websitePreview'));
  const visit={seconds:0,count:0,seen:[]};
  const history={last:0,seen:{}};
  return {
    visit:reloaded?visit:load('sessionStorage',visitKey,visit),
    history:reloaded?history:load('localStorage',historyKey,history),
    reloaded,
  };
}

function rememberPopup(history:PopupHistory,id:string,shownAt:number):PopupHistory {
  const recent=Object.entries({...history.seen,[id]:shownAt})
    .filter(([,time])=>shownAt-time<31*86400000).sort(([,a],[,b])=>b-a).slice(0,100);
  return {last:shownAt,seen:Object.fromEntries(recent)};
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
  const session=useRef<PopupSession|null>(null);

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
    const currentSession=session.current??=startPopupSession();
    let previous=performance.now();
    let wasHidden=document.hidden;
    const tick=()=>{
      const now=performance.now();
      const countTime=!wasHidden&&!document.hidden;
      const elapsed=Math.min((now-previous)/1000,2);
      previous=now;wasHidden=document.hidden;
      if(!countTime)return;
      const current=currentSession.visit;
      current.seconds+=elapsed;
      if(current.seconds%5<elapsed)save('sessionStorage',visitKey,current);
      if(!campaigns||visible||document.querySelector('dialog[open]')||
         document.activeElement?.matches('input,textarea,select,[contenteditable="true"]'))return;
      const shared=load('localStorage',historyKey,currentSession.history);
      const popup=nextPopup(campaigns.popups,path,current,currentSession.reloaded?currentSession.history:shared);
      if(!popup)return;
      const shownAt=Date.now();
      current.count+=1;
      if(!current.seen.includes(popup.id))current.seen.push(popup.id);
      const nextShared=rememberPopup(shared,popup.id,shownAt);
      currentSession.history=currentSession.reloaded?rememberPopup(currentSession.history,popup.id,shownAt):nextShared;
      save('sessionStorage',visitKey,current);
      save('localStorage',historyKey,nextShared);
      setVisible(popup);
    };
    const interval=setInterval(tick,750);
    const pause=()=>{previous=performance.now();wasHidden=document.hidden;};
    document.addEventListener('visibilitychange',pause);
    return ()=>{
      clearInterval(interval);
      document.removeEventListener('visibilitychange',pause);
      save('sessionStorage',visitKey,currentSession.visit);
    };
  },[campaigns,path,visible]);

  return <CampaignContext.Provider value={publicSite?campaigns:null}>
    {children}
    {active&&<PopupDialog key={active.id} popup={active} onClose={()=>setVisible(null)}/>}
  </CampaignContext.Provider>;
}
