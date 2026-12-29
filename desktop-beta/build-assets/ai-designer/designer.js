'use strict';
const $ = id => document.getElementById(id);
const accents = {slate:'#bacbdc',purple:'#c5a8ff',blue:'#91caff',green:'#9ff280'};
const sections = ['about','music','video','links','broadcast'];
let heroData = '', coverRevision = 0;
const el = ids => Object.fromEntries(ids.map(id=>[id,$(id)]));
const f=el(['title','tagline','description','preset','layout','hero-image','preview','message','ai-prompt']);
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function safeText(s,cap){return String(s||'').trim().slice(0,cap);}
function value(){
  return {format:'SKYNZ-Creator-Page-1', title:safeText(f.title.value,90),tagline:safeText(f.tagline.value,140),
    description:safeText(f.description.value,1200),preset:Object.hasOwn(accents,f.preset.value)?f.preset.value:'slate',
    layout:['broadcast','editorial','stacked'].includes(f.layout.value)?f.layout.value:'broadcast',
    sections:sections.filter(s=>$('sec-'+s).checked),hero:heroData};
}
function setStatus(m){f.message.textContent=m;}
function setData(raw){
  if(!raw||raw.format!=='SKYNZ-Creator-Page-1')throw new Error('Not a compatible SKYNZ creator-page project.');
  f.title.value=safeText(raw.title,90);
  f.tagline.value=safeText(raw.tagline,140);
  f.description.value=safeText(raw.description,1200);
  f.preset.value=Object.hasOwn(accents,raw.preset)?raw.preset:'slate';
  f.layout.value=['broadcast','editorial','stacked'].includes(raw.layout)?raw.layout:'broadcast';
  const checked=Array.isArray(raw.sections)?raw.sections.filter(s=>sections.includes(s)):[];
  sections.forEach(s=>$('sec-'+s).checked=checked.includes(s));
  coverRevision++;
  heroData=typeof raw.hero==='string'&&raw.hero.startsWith('data:image/')&&raw.hero.length<6000000?raw.hero:'';
  refresh();
}
function renderDocument(d) {
  const accent=accents[d.preset]||accents.slate;
  const dark='#121826';
  const image=d.hero?'<img alt="Creator cover image" class="cover" src="'+escapeHTML(d.hero)+'">':'';
  const sectionTitles={about:'About',music:'Music',video:'Videos',links:'Find me online',broadcast:'Live broadcast'};
  const sectionBodies={
    about:escapeHTML(d.description)||'Your story starts here.',
    music:'Add your music player when your creator page connects to the SKYNZ platform.',
    video:'Your creator videos will appear here after publishing.',
    links:'Add verified social links when connected to your SKYNZ creator profile.',
    broadcast:'Connect your live video output once your creator page is active.'
  };
  const cards=d.sections.map(s=>'<section><h2>'+sectionTitles[s]+'</h2><p>'+sectionBodies[s]+'</p></section>').join('');
  const layout=d.layout==='stacked'?'max-width:850px;margin:auto;':'';
  const mode=d.layout==='editorial'?'grid-template-columns:2fr 1fr;':d.layout==='stacked'?'grid-template-columns:1fr;':'';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHTML(d.title||'Creator Page')+'</title><style>'+
  '*{box-sizing:border-box}body{margin:0;font:16px/1.6 system-ui,Arial,sans-serif;color:#edf1f9;background:'+dark+'}header{padding:64px clamp(24px,6vw,90px);background:linear-gradient(135deg,#1d2638,#111827);min-height:260px}header small{color:'+accent+';letter-spacing:.2em;font-size:12px;font-weight:800}h1{font-size:clamp(34px,5vw,64px);line-height:1.06;letter-spacing:-.04em;margin:16px 0;color:white}header p{font-size:21px;color:#c6d4e5}em{color:'+accent+';font-style:normal}.cover{width:100%;max-height:340px;object-fit:cover;border-radius:18px;margin-top:18px}main{padding:35px clamp(20px,5vw,78px) 60px;'+layout+'}main>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));'+mode+'gap:18px}section{border:1px solid #354256;background:#192338;border-radius:14px;padding:22px;min-height:145px}section h2{font-size:22px;margin:0 0 12px;color:'+accent+'}section p{color:#c9d4e0;margin:0}footer{text-align:center;color:#8796aa;font-size:11px;padding:20px;border-top:1px solid #2e3849}@media(max-width:700px){main>div{grid-template-columns:1fr}header{padding:30px}}'+
  '</style></head><body><header><small>SKYNZ • CREATOR PAGE</small><h1>'+escapeHTML(d.title||'Creator Page')+'</h1><p>'+escapeHTML(d.tagline)+'</p>'+image+'</header><main><div>'+cards+'</div></main><footer>Designed with SKYNZ · Your page. Your vibe. Your stage.</footer></body></html>';
}
function refresh(){const d=value();document.documentElement.style.setProperty('--accent',accents[d.preset]);f.preview.srcdoc=renderDocument(d);scheduleKeep();}
function save(name,content,type='text/plain'){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const KEEP='skynz-designer-autosave';
let keepTimer=null,coverWarned=false,pristine='',restoring=true;
function keepNow(){
  clearTimeout(keepTimer);keepTimer=null;
  if(restoring)return;
  const data=value();
  try{
    localStorage.setItem(KEEP,JSON.stringify(data));
    coverWarned=false;
    return;
  }catch{
    if(data.hero){
      try{
        localStorage.setItem(KEEP,JSON.stringify({...data,hero:'',coverOmitted:true}));
        if(!coverWarned)setStatus('This cover is too large to keep automatically. Export project JSON to keep it.');
        coverWarned=true;
        return;
      }catch{} // Even the text may not fit. Leave the previous record intact.
    }
    setStatus('Automatic save unavailable. Export project JSON before closing to keep your changes.');
  }
}
function scheduleKeep(){
  if(restoring)return;
  clearTimeout(keepTimer);keepTimer=setTimeout(keepNow,500);
}
function restoreKept(){
  pristine=JSON.stringify(value());
  try{
    const kept=localStorage.getItem(KEEP);
    if(kept&&kept!==pristine){
      const page=JSON.parse(kept);
      setData(page);
      setStatus(page.coverOmitted
        ? 'Restored your page without its cover. Choose the image again or import your project JSON.'
        : 'Restored your last page. Use Reset to start a new one.');
    }
  }catch{setStatus('Could not restore the last page. Load a saved draft or import a project JSON backup.');}
  restoring=false;
}
function slug(s){return (s||'creator-page').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'creator-page';}
$('save-draft').addEventListener('click',()=>{try{localStorage.setItem('skynz-designer-draft',JSON.stringify(value()));setStatus('Draft saved locally on this computer.');}catch{setStatus('Save unavailable. Export a project JSON backup instead.');}});
$('load-draft').addEventListener('click',()=>{try{const draft=localStorage.getItem('skynz-designer-draft');if(!draft){setStatus('No locally saved draft yet.');return;}const open=JSON.stringify(value());if(open!==pristine&&open!==draft&&!confirm('Replace the page you are editing with your saved draft?'))return;setData(JSON.parse(draft));setStatus('Draft loaded from this computer.');}catch{setStatus('Could not load draft. Import a JSON backup instead.');}});
$('export-html').addEventListener('click',()=>{save('SKYNZ-'+slug(f.title.value)+'.html',renderDocument(value()),'text/html');setStatus('Standalone HTML page exported.');});
$('export-json').addEventListener('click',()=>{save('SKYNZ-'+slug(f.title.value)+'.json',JSON.stringify(value(),null,2),'application/json');setStatus('Editable JSON project exported.');});
$('import-json').addEventListener('change',async e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(file.size>6500000){setStatus('Project JSON too large.');return;}
 try{
  const parsed=JSON.parse(await file.text());
  if(JSON.stringify(value())!==pristine&&!confirm('Replace current edits with this project?')){e.target.value='';return;}
  setData(parsed);setStatus('Project imported and preview updated.');}catch{setStatus('Could not import that SKYNZ project JSON.');}
 e.target.value='';
});
$('hero-image').addEventListener('change',e=>{const file=e.target.files?.[0];if(!file)return;
 if(file.size>4*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type)){setStatus('Select a PNG, JPG or WebP image under 4 MB.');return;}
 const change=++coverRevision;const reader=new FileReader();reader.onload=()=>{if(change!==coverRevision)return;heroData=String(reader.result||'');refresh();setStatus('Cover loaded locally.');};reader.onerror=()=>setStatus('Could not load cover.');reader.readAsDataURL(file);});
$('reset').addEventListener('click',()=>{if(confirm('Reset the unsaved page editor? Your saved draft is preserved.')){coverRevision++;heroData='';f.title.value='Your Creator Page';f.tagline.value='Your page. Your vibe. Your stage.';f.description.value='A space for your music, videos and community.';f.preset.value='purple';f.layout.value='broadcast';sections.forEach(s=>$('sec-'+s).checked=true);refresh();}});
$('ai-draft').addEventListener('click',async()=>{
 const prompt=safeText(f['ai-prompt'].value,500);
 if(!prompt){setStatus('Describe the page you want Lippy to design.');return;}
 if(!window.skynz?.chat){setStatus('Lippy is not connected to this desktop page. You can still design manually.');return;}
 const original=JSON.stringify(value());
 $('ai-draft').disabled=true;setStatus('Lippy is drafting locally…');
 try{
  const result=await window.skynz.chat('Create a short creative page identity for this creator request. Return only a JSON object with keys title, tagline, description and preset. The preset must be exactly one of: slate, purple, blue, green. No code or markdown. User request: '+prompt);
  if(!result.ok){setStatus(result.message||'Local model unavailable.');return;}
  const response=String(result.answer||'');const from=response.indexOf('{'),to=response.lastIndexOf('}');
  if(from<0||to<from){setStatus('Lippy replied but did not produce structured page information. Edit manually or try again.');return;}
  const data=JSON.parse(response.slice(from,to+1));
  if(JSON.stringify(value())!==original&&!confirm('Apply the suggested text over your recent edits?'))return;
  if(typeof data.title==='string')f.title.value=safeText(data.title,90);
  if(typeof data.tagline==='string')f.tagline.value=safeText(data.tagline,140);
  if(typeof data.description==='string')f.description.value=safeText(data.description,1200);
  if(typeof data.preset==='string'&&Object.hasOwn(accents,data.preset))f.preset.value=data.preset;
  refresh();setStatus('Lippy prepared a draft. Review and export when ready.');
 }catch{setStatus('Lippy did not return usable page information. Try again or edit manually.');}
 finally{$('ai-draft').disabled=false;}
});
['title','tagline','description','preset','layout',...sections.map(s=>'sec-'+s)].forEach(id=>$(id).addEventListener('input',refresh));
refresh();
restoreKept();
window.addEventListener('pagehide',()=>{if(keepTimer)keepNow();});
