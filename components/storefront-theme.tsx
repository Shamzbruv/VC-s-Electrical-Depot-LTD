'use client';

import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {findTheme,type ThemeId} from '../lib/campaigns';
import SeasonalScene from './seasonal-scene';

const ThemeContext=createContext<ThemeId>('classic');

export function StorefrontSeasonGreeting() {
  const theme=findTheme(useContext(ThemeContext));
  return theme?.greeting?<span className="storefront-season-greeting" data-website-ignore>{theme.greeting}</span>:null;
}

export function StorefrontSeasonArtwork() {
  const theme=useContext(ThemeContext);
  return theme==='classic'?null:<SeasonalScene key={theme} theme={theme} loop/>;
}

export default function StorefrontTheme({children}:{children:ReactNode}) {
  const path=usePathname();
  const staff=path==='/admin'||path.startsWith('/admin/');
  const [theme,setTheme]=useState<ThemeId>('classic');
  useEffect(()=>{
    if(staff)return;
    const request=new AbortController();
    fetch('/api/theme',{signal:request.signal}).then(response=>{
      if(!response.ok)throw Error('Unable to load theme.');
      return response.json() as Promise<{theme:unknown}>;
    }).then(({theme:active})=>{
      if(request.signal.aborted)return;
      const chosen=findTheme(active)?.id||'classic';
      setTheme(chosen);
      if(chosen!=='classic')document.documentElement.dataset.storeTheme=chosen;
    }).catch(()=>{});
    return ()=>{
      request.abort();
      setTheme('classic');
      delete document.documentElement.dataset.storeTheme;
    };
  },[staff]);
  return <ThemeContext.Provider value={staff?'classic':theme}>{children}</ThemeContext.Provider>;
}
