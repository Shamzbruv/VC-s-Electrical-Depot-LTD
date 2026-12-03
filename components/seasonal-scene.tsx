'use client';

import {useEffect,useRef,useState,type CSSProperties} from 'react';
import type {ThemeId} from '../lib/campaigns';

const snow=[
  [4,39,4],[9,72,9],[15,25,5],[19,52,13],[24,82,6],[28,28,4],[33,64,7],[39,46,4],
  [45,76,13],[50,31,5],[55,92,5],[61,49,8],[66,18,13],[72,69,6],[76,37,5],[82,84,14],
  [88,49,9],[93,23,4],[96,74,7],[99,42,5],
];
const hearts=[[6,55,14],[17,29,21],[32,78,17],[48,38,12],[58,84,21],[66,42,30],[74,21,15],[84,59,48],[92,32,22],[96,86,16]];
const eggs=[[7,80,19],[22,59,24],[38,92,28],[55,66,23],[70,83,43],[81,58,22],[93,72,35]];
const fireworks=[[13,33,87],[68,28,96],[86,55,136],[97,19,59]];
const bolts=[[13,42,34],[67,33,44],[81,45,92],[95,70,55]];
const ribbons=[[12,25,15],[21,72,13],[51,18,16],[62,61,12],[77,28,17],[86,72,20],[95,36,14]];
const scenes={christmas:snow,'new-year':fireworks,valentine:hearts,easter:eggs,independence:ribbons,'black-friday':bolts};
const lights=['#ff4659','#ffd968','#70dfac','#ffd968','#ff6d78'];

export default function SeasonalScene({theme,loop=false}:{theme:ThemeId;loop?:boolean}) {
  const looping=loop&&theme==='christmas';
  const scene=useRef<HTMLDivElement>(null);
  const [paused,setPaused]=useState(false);
  const [visible,setVisible]=useState(true);
  useEffect(()=>{
    const node=scene.current;
    if(!looping||!node||typeof IntersectionObserver==='undefined')return;
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
    observer.observe(node);
    return ()=>observer.disconnect();
  },[looping]);
  const pieces=theme in scenes?scenes[theme as keyof typeof scenes]:[];
  return <><div className="season-scene" ref={scene} data-scene={theme} data-loop={looping||undefined}
    data-paused={(paused||!visible)||undefined} aria-hidden="true" data-website-ignore>
    <span className="season-atmosphere"/>
    {theme==='christmas'&&<span className="season-garland">
      {Array.from({length:21},(_,index)=><i key={index} style={{
        '--light-x':index*5+'%','--light-y':Math.round(13*Math.sin(Math.PI*index/20))+'px',
        '--light-color':lights[index%lights.length],'--light-delay':(index%5)*100+'ms',
      } as CSSProperties}/>)}
    </span>}
    {theme==='summer'&&<><span className="season-sun"/><span className="season-wave"/><span className="season-wave season-wave-front"/></>}
    {theme==='heroes'&&<span className="season-medallion"/>}
    {pieces.map(([x,y,size],index)=><i key={index} className="season-particle" style={{
      '--particle-x':x+'%','--particle-y':y+'%','--particle-size':size+'px',
      '--snow-delay':-(index*.71)+'s','--snow-duration':(9+index%7*1.3)+'s',
      '--particle-delay':(index%6)*100+'ms','--particle-tilt':(index%2?1:-1)*(12+index%4*6)+'deg',
    } as CSSProperties}>{theme==='christmas'&&size>=9?'❄':null}</i>)}
  </div>
  {looping&&<button type="button" className="season-motion-toggle" data-website-ignore
    onClick={()=>setPaused(current=>!current)}>{paused?'Resume effects':'Pause effects'}</button>}
  </>;
}
