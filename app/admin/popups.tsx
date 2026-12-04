'use client';

import {useState} from 'react';
import {PopupCard} from '../../components/popup-card';
import {campaignRoutes,type CampaignRecord} from '../../lib/campaigns';
import {
  emptyPopupSettings,maxPopups,maxSlides,newPopup,newPopupSlide,popupStatus,validatePopupSettings,
  type PopupSettings,type PopupSlide,type StorefrontPopup,
} from '../../lib/popups';
import {ImageField,useMediaPreviews} from './image-field';
import {useOps} from './portal-context';
import {Feedback,Field,Panel,useAction,useWorkspace} from './workspace';

function readSettings(value:unknown):PopupSettings {
  try {return validatePopupSettings(value);} catch {return emptyPopupSettings;}
}

export default function Popups() {
  const {data,error,reload}=useWorkspace<CampaignRecord>('website',{route:campaignRoutes.popups});
  return <>
    <Feedback message={error} failed/>
    {data?<PopupEditor record={data} reload={reload}/>:!error&&<p role="status">Loading pop-up settings…</p>}
  </>;
}

function PopupEditor({record,reload}:{record:CampaignRecord;reload:()=>Promise<CampaignRecord>}) {
  const {preview}=useOps();
  const action=useAction();
  const [settings,setSettings]=useState(()=>readSettings(record.draft.popups));
  const [selected,setSelected]=useState(()=>settings.popups[0]?.id||'');
  const [uploads,setUploads]=useState<string[]>([]);
  const [confirm,setConfirm]=useState(false);
  const [error,setError]=useState('');
  const [remove,setRemove]=useState(false);
  const active=settings.popups.find(popup=>popup.id===selected);
  const live=readSettings(record.published.popups);
  const enabledCount=settings.popups.filter(popup=>popup.enabled).length;
  const locked=preview||action.busy||uploads.length>0;
  const samples=useMediaPreviews(active?.slides.filter(slide=>slide.kind==='image').map(slide=>slide.src)||[],!preview);

  function change(fields:Partial<PopupSettings>) {
    setSettings(current=>({...current,...fields}));
    setConfirm(false);
  }
  function patchPopup(fields:Partial<StorefrontPopup>) {
    setSettings(current=>({...current,popups:current.popups.map(popup=>popup.id===selected?{...popup,...fields}:popup)}));
    setConfirm(false);
  }
  function patchSlides(changeSlides:(slides:PopupSlide[])=>PopupSlide[]) {
    setSettings(current=>({...current,popups:current.popups.map(popup=>popup.id===selected?{...popup,slides:changeSlides(popup.slides)}:popup)}));
    setConfirm(false);
  }
  function patchSlide(id:string,fields:Partial<PopupSlide>) {
    patchSlides(slides=>slides.map(slide=>slide.id===id?{...slide,...fields}:slide));
  }
  function moveSlide(index:number,step:number) {
    patchSlides(slides=>{
      const next=[...slides];
      [next[index],next[index+step]]=[next[index+step],next[index]];
      return next;
    });
  }
  async function save(publish:boolean) {
    if(locked)return;
    setError('');
    let value:PopupSettings;
    try {value=validatePopupSettings(settings,publish);} catch(reason){setError((reason as Error).message);return;}
    await action.run('campaign_save',{kind:'popups',revision:record.revision,publish,value},async()=>{
      const next=await reload();
      setSettings(readSettings(next.draft.popups));
      setConfirm(false);
    },publish?'Pop-up settings published.':'Pop-up draft saved.');
  }

  return <>
    <Panel title="Pop-up display rules" note="Visitors see one pop-up at a time. A page refresh restarts the delay and makes eligible pop-ups available again.">
      <div className="ops-fields">
        <Field title="Gap between pop-ups (seconds)" hint="90 means another pop-up can appear at least 1 minute and 30 seconds after the last one opened.">
          <input type="number" min={15} max={3600} value={settings.gapSeconds} onChange={e=>change({gapSeconds:Number(e.target.value)})}/>
        </Field>
        <Field title="Maximum pop-ups per visit" hint="2 means up to two pop-ups while browsing in the same tab. A page refresh starts a new count.">
          <input type="number" min={1} max={10} value={settings.maxPerVisit} onChange={e=>change({maxPerVisit:Number(e.target.value)})}/>
        </Field>
      </div>
      <p className="ops-muted">{settings.popups.length
        ?'Select a pop-up to edit its draft. The status beside each title shows its published state.'
        :'Select Add pop-up to create your first visitor message.'}</p>
      <div className="popup-campaign-list">
        {settings.popups.map(popup=>{
          const published=live.popups.find(item=>item.id===popup.id);
          return <button type="button" key={popup.id} aria-pressed={selected===popup.id} disabled={action.busy||uploads.length>0} onClick={()=>{setSelected(popup.id);setRemove(false);}}>
            <strong>{popup.title||'Untitled pop-up'}</strong><span>{published?popupStatus(published):'Unpublished'}</span>
          </button>;
        })}
      </div>
      <button type="button" disabled={settings.popups.length>=maxPopups||action.busy||uploads.length>0} onClick={()=>{
        const popup=newPopup(crypto.randomUUID());
        change({popups:[...settings.popups,popup]});
        setSelected(popup.id);setRemove(false);
      }}>Add pop-up</button>
    </Panel>
    {active&&<>
      <Panel title="Edit pop-up" note="Write the message customers will see, then choose when and where it should appear.">
        <fieldset className="popup-editor-fields" disabled={action.busy}>
          <Field title="Public title" hint="This is the main heading visitors see. For example, Christmas Lighting Offers.">
            <input maxLength={90} value={active.title} onChange={e=>patchPopup({title:e.target.value})}/>
          </Field>
          <Field title="Message" hint="Add a short message about the offer or what visitors should do next. If you add media, you can leave this blank.">
            <textarea maxLength={500} value={active.message} onChange={e=>patchPopup({message:e.target.value})}/>
          </Field>
          <h3>When and where it appears</h3>
          <div className="ops-fields">
            <Field title="Where it appears" hint="Choose Storefront pages to reach the homepage, catalogue, products and information pages. Pop-ups appear only on those public pages.">
              <select value={active.placement} onChange={e=>patchPopup({placement:e.target.value as StorefrontPopup['placement']})}>
                <option value="all">Storefront pages</option><option value="home">Homepage only</option><option value="catalogue">Catalogue, categories and products</option>
              </select>
            </Field>
            <Field title="Delay before showing (seconds)" hint="With 20, the pop-up can appear after at least 20 seconds of browsing in the same tab. The clock restarts on refresh and pauses while the tab is hidden. Use 0 to skip the wait.">
              <input type="number" min={0} max={600} value={active.delaySeconds} onChange={e=>patchPopup({delaySeconds:Number(e.target.value)})}/>
            </Field>
            <Field title="Show this pop-up again after (hours)" hint="24 means the same browser normally waits 24 hours. A refresh makes it eligible again. Use 0 for once per visit.">
              <input type="number" min={0} max={720} value={active.repeatHours} onChange={e=>patchPopup({repeatHours:Number(e.target.value)})}/>
            </Field>
            <Field title="Display priority (1–10)" hint="When several pop-ups are ready to appear, the highest number goes first. 10 is highest.">
              <input type="number" min={1} max={10} value={active.priority} onChange={e=>patchPopup({priority:Number(e.target.value)})}/>
            </Field>
            <Field title="Start date (optional)" hint="Starts at midnight in Jamaica. Leave blank to allow it to appear as soon as it’s enabled and published.">
              <input type="date" value={active.starts} onChange={e=>patchPopup({starts:e.target.value})}/>
            </Field>
            <Field title="Last day to show (optional)" hint="Runs through the end of that day in Jamaica. Leave blank to keep it available until you switch it off.">
              <input type="date" min={active.starts||undefined} value={active.ends} onChange={e=>patchPopup({ends:e.target.value})}/>
            </Field>
          </div>
          <label className="campaign-toggle"><input type="checkbox" aria-describedby="popup-enabled-hint" checked={active.enabled} onChange={e=>patchPopup({enabled:e.target.checked})}/> Enable when published</label>
          <p className="ops-muted" id="popup-enabled-hint">Leave this unticked to keep the pop-up saved and off the website.</p>
          <h3>Optional action button</h3>
          <p className="ops-muted">Fill in both fields to add a button, or leave both blank.</p>
          <div className="ops-fields">
            <Field title="Button text" hint="Tell visitors what happens when they click. For example, See sale products.">
              <input maxLength={45} value={active.buttonText} onChange={e=>patchPopup({buttonText:e.target.value})} placeholder="See sale products"/>
            </Field>
            <Field title="Button link" hint="Paste a full website link or a page path. Use /#current-sale to jump to an active sale on the homepage, or /shop to open the catalogue.">
              <input maxLength={1000} value={active.buttonHref} onChange={e=>patchPopup({buttonHref:e.target.value})} placeholder="/#current-sale"/>
            </Field>
          </div>
          <h3>Media slides</h3>
          <p className="ops-muted">Mix up to {maxSlides} images and videos. Visitors see the first slide when the pop-up opens. Use Move earlier or Move later to change the order.</p>
          {active.slides.map((slide,index)=><section key={slide.id} className="popup-slide-editor" aria-label={'Slide '+(index+1)}>
            <div className="ops-actions"><strong>Slide {index+1}</strong>
              <button type="button" disabled={index===0||uploads.length>0} onClick={()=>moveSlide(index,-1)}>Move earlier</button>
              <button type="button" disabled={index===active.slides.length-1||uploads.length>0} onClick={()=>moveSlide(index,1)}>Move later</button>
              <button type="button" disabled={uploads.length>0} onClick={()=>patchSlides(slides=>slides.filter(item=>item.id!==slide.id))}>Remove slide</button>
            </div>
            <div className="ops-fields">
              <Field title="Media type" hint="Upload or choose a photo for an image slide. For video, enter a link to a video file."><select value={slide.kind} disabled={uploads.length>0} onChange={e=>patchSlide(slide.id,{kind:e.target.value as PopupSlide['kind'],src:''})}><option value="image">Image</option><option value="video">Video</option></select></Field>
              <Field title="Caption (optional)" hint="Visitors see this with the slide. For an image, describe what it shows so a screen reader can read it aloud."><input maxLength={160} value={slide.caption} onChange={e=>patchSlide(slide.id,{caption:e.target.value})}/></Field>
            </div>
            {slide.kind==='image'
              ?<ImageField name={'popup-image-'+slide.id} initial={slide.src} onChange={src=>patchSlide(slide.id,{src})} onBusy={busy=>setUploads(current=>busy?[...current,slide.id]:current.filter(id=>id!==slide.id))}/>
              :<>
                <Field title="Direct video link" hint="Paste a public HTTPS link to the MP4 or WebM file itself."><input maxLength={1000} value={slide.src} onChange={e=>patchSlide(slide.id,{src:e.target.value})} placeholder="https://example.com/promo.mp4"/></Field>
                <label className="campaign-toggle"><input type="checkbox" aria-describedby={'autoplay-hint-'+slide.id} checked={slide.autoplay} onChange={e=>patchSlide(slide.id,{autoplay:e.target.checked})}/> Play automatically with sound off</label>
                <p className="ops-muted" id={'autoplay-hint-'+slide.id}>The video starts when a visitor opens this slide, if their browser allows autoplay.</p>
              </>}
          </section>)}
          <div className="ops-actions">
            <button type="button" disabled={active.slides.length>=maxSlides} onClick={()=>patchSlides(slides=>[...slides,newPopupSlide(crypto.randomUUID())])}>Add media slide</button>
            <button type="button" className="ops-danger" disabled={locked} onClick={()=>setRemove(true)}>Remove this pop-up</button>
          </div>
          {remove&&<div className="campaign-review">
            <p>Remove this pop-up from the draft? Publish your changes to remove it from the website.</p>
            <div className="ops-actions"><button type="button" className="ops-danger" disabled={locked} onClick={()=>{
              const popups=settings.popups.filter(item=>item.id!==active.id);
              change({popups});setSelected(popups[0]?.id||'');setRemove(false);
            }}>Confirm removal</button><button type="button" onClick={()=>setRemove(false)}>Cancel</button></div>
          </div>}
        </fieldset>
      </Panel>
      <Panel title="Visitor preview" note="Check how this pop-up will look to visitors, even while it’s off or scheduled. Use the arrows to review each slide.">
        <div className="popup-admin-preview">
          <PopupCard key={active.id+active.slides.map(slide=>slide.src+'|'+(samples[slide.src]||'')).join(';')} popup={active} titleId="popup-admin-preview-title" photos={samples} preview/>
        </div>
      </Panel>
    </>}
    <Panel title="Publish pop-ups" note="Save draft keeps your changes in the staff portal. Review and publish updates the entire pop-up list and display rules on the website.">
      {preview&&<p className="ops-muted">Exit role preview to save or publish.</p>}
      <Feedback message={error||action.message} failed={!!error||action.failed}/>
      <div className="ops-actions">
        <button type="button" disabled={locked} onClick={()=>void save(false)}>Save draft</button>
        <button type="button" className="ops-primary" disabled={locked} onClick={()=>{
          setError('');
          try {validatePopupSettings(settings,true);setConfirm(true);} catch(reason){setError((reason as Error).message);}
        }}>Review and publish</button>
      </div>
      {confirm&&<div className="campaign-review">
        <p>{enabledCount===0?'Publishing will turn off all website pop-ups.':`Publish ${enabledCount} enabled pop-up${enabledCount===1?'':'s'}? Each will follow its schedule and display rules.`}</p>
        <div className="ops-actions"><button type="button" className="ops-primary" disabled={locked} onClick={()=>void save(true)}>Confirm publish</button><button type="button" onClick={()=>setConfirm(false)}>Back to editing</button></div>
      </div>}
    </Panel>
  </>;
}
