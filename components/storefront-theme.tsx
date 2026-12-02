'use client';

import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import {findTheme} from '../lib/campaigns';

export default function StorefrontTheme() {
  const path=usePathname();
  const staff=path==='/admin'||path.startsWith('/admin/');
  useEffect(()=>{
    if(staff)return;
    const request=new AbortController();
    fetch('/api/theme',{signal:request.signal}).then(response=>response.json() as Promise<{theme:unknown}>).then(({theme})=>{
      if(!request.signal.aborted)document.documentElement.dataset.storeTheme=findTheme(theme)?.id||'classic';
    }).catch(()=>{});
    return ()=>{
      request.abort();
      delete document.documentElement.dataset.storeTheme;
    };
  },[staff]);
  return null;
}
