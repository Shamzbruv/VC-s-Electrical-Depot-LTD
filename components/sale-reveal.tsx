'use client';

import {useEffect,useRef,type ReactNode} from 'react';

export default function SaleReveal({children}:{children:ReactNode}) {
  const stage=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const element=stage.current;
    if(!element||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const reveal=()=>element.setAttribute('data-sale-revealed','');
    if(typeof IntersectionObserver==='undefined'){reveal();return;}
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return;
      reveal();
      observer.disconnect();
    },{threshold:.22});
    observer.observe(element);
    return ()=>observer.disconnect();
  },[]);
  return <div ref={stage} className="sale-stage">{children}</div>;
}
