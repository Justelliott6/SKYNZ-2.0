"""Apply only the owner-requested intro timing and photo-mouth corrections.
Requires exact original community-edition HTML. No network or build dependencies."""
import hashlib
import re
import sys
from pathlib import Path

EXPECTED = "ebc7d3fd941a203550207af620c3e8476397f094226aa7823517b553eaa23248"
source = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(source).hexdigest() != EXPECTED:
    raise SystemExit("Original HTML does not match the recovered reference; refusing to patch.")
html = source.decode("utf-8")
scripts = list(re.finditer(r'<script[^>]*>(.*?)</script>', html, re.S))
script = scripts[-1]
js = script[1]
def replace(old, new):
    global js
    if js.count(old) != 1:
        raise ValueError(f"Expected exactly one anchor: {old[:110]!r}; got {js.count(old)}")
    js = js.replace(old, new, 1)

helpers = r'''
/* SKYNZ photo lip-sync refinement: local audio features, explicit timebase, photo texture warp. */
function skynzTimeSeconds(value) {
  const t=String(value??"").trim();
  if(/^\d+(?:\.\d{1,3})?$/.test(t)) return Number.isFinite(Number(t))?Number(t):null;
  const m=/^(\d+):([0-5]\d)(?:\.(\d{1,3}))?$/.exec(t);
  if(!m)return null;
  const time=Number(m[1])*60+Number(m[2])+Number((m[3]||"").padEnd(3,"0"))/1000;
  return Number.isFinite(time)?time:null;
}
function skynzStamp(seconds) {
  const ms=Math.max(0,Math.round((Number(seconds)||0)*1000));
  return Math.floor(ms/60000)+":"+String(Math.floor(ms/1000)%60).padStart(2,"0")+"."+String(ms%1000).padStart(3,"0");
}
function skynzClamp01(n){return Math.max(0,Math.min(1,n))}
function skynzBuildMouthTrack(buffer){
  const left=buffer.getChannelData(0),right=buffer.numberOfChannels>1?buffer.getChannelData(1):left;
  const step=Math.max(1,Math.round(buffer.sampleRate/16000)),rate=buffer.sampleRate/step,hz=50,frameSize=Math.max(1,Math.round(rate/hz));
  const lowCoeff=1-Math.exp(-2*Math.PI*220/rate),midCoeff=1-Math.exp(-2*Math.PI*900/rate),wideCoeff=1-Math.exp(-2*Math.PI*3200/rate);
  let low=0,mid=0,wide=0,count=0,s0=0,s1=0,s2=0,full=0;
  const raw=[],open=[],spread=[],total=[];
  const save=()=>{if(!count)return;raw.push(Math.sqrt(s0/count));open.push(Math.sqrt(s1/count));spread.push(Math.sqrt(s2/count));total.push(Math.sqrt(full/count));count=s0=s1=s2=full=0};
  for(let i=0;i<left.length;i+=step){
    const x=(left[i]+right[i])*.5;
    low+=lowCoeff*(x-low);mid+=midCoeff*(x-mid);wide+=wideCoeff*(x-wide);
    const voice=wide-low,lower=mid-low,upper=wide-mid;
    s0+=voice*voice;s1+=lower*lower;s2+=upper*upper;full+=x*x;
    if(++count>=frameSize)save();
  }save();
  const sorted=raw.slice().sort((a,b)=>a-b),peak=Math.max(.004,sorted[Math.floor(Math.max(0,sorted.length-1)*.95)]||0);
  let env=0,o=0,w=0;
  const data=raw.map((v,i)=>{
    const ratio=v/Math.max(.001,total[i]),relative=v/peak;
    const present=skynzClamp01((relative-.045)/.62)*skynzClamp01((ratio-.22)/.27);
    env+=(present-env)*(present>env?.82:.55);
    const op=skynzClamp01(open[i]/Math.max(.001,v)),sp=skynzClamp01(spread[i]/Math.max(.001,v));
    o+=(op-o)*.65;w+=(sp-w)*.65;
    return [env,env*o,env*w];
  });
  return {data,frameSeconds:frameSize/rate,duration:buffer.duration};
}
function skynzMouthAt(track,time,start,offset,sensitivity){
  const closed={mouthVocalEnergy:0,mouthFormantOpen:0,mouthFormantWide:0};
  if(start===null||time<start||!track?.data?.length) return closed;
  const source=time-(Number(offset)||0)/1000;
  if(source<start||source>=track.duration)return closed;
  const pos=source/track.frameSeconds,i=Math.min(track.data.length-1,Math.floor(pos)),j=Math.min(track.data.length-1,i+1),f=pos-Math.floor(pos);
  const sample=k=>skynzClamp01((track.data[i][k]*(1-f)+track.data[j][k]*f)*(Number(sensitivity)||1));
  return {mouthVocalEnergy:sample(0),mouthFormantOpen:sample(1),mouthFormantWide:sample(2)};
}
/* Keep the source lip texture. Separate source upper/lower lip patches, taper deformation
   to zero at mouth corners and blend the opening within the same original mouth region. */
function skynzWarpMouth(ctx,img,cx,cy,width,aperture,sourceWidth,sourceHeight,scale,landmarks,color){
  if(aperture<1.15||width<4||scale<=0)return;
  const half=width*.56,depth=Math.min(width*.52,Math.max(width*.22,aperture*1.65)),gap=Math.min(aperture,width*.54);
  const sx=landmarks.mouthCenter.x*sourceWidth,sy=landmarks.mouthCenter.y*sourceHeight;
  if(sx-half/scale<0||sx+half/scale>sourceWidth||sy-depth/scale<0||sy+depth/scale>sourceHeight)return;
  ctx.save();ctx.beginPath();ctx.ellipse(cx,cy,half+1,depth+1,0,0,Math.PI*2);ctx.clip();
  // Dark interior is confined to the opening beneath the original lip textures.
  ctx.beginPath();ctx.moveTo(cx-half,cy);ctx.bezierCurveTo(cx-half*.52,cy-gap*.27,cx+half*.52,cy-gap*.27,cx+half,cy);
  ctx.bezierCurveTo(cx+half*.48,cy+gap*.9,cx-half*.48,cy+gap*.9,cx-half,cy);ctx.closePath();
  ctx.fillStyle=color||"#230d12";ctx.fill();
  const columns=20,rows=6,colW=2*half/columns;
  for(let i=0;i<columns;i++){
    const x=-half+i*colW,xmid=x+colW*.5,weight=Math.max(0,1-(xmid/half)**2),upper=-gap*.21*weight,lower=gap*.69*weight;
    for(let side of [-1,1]){
      const shift=side<0?upper:lower;
      for(let j=0;j<rows;j++){
        const t0=j/rows,t1=(j+1)/rows,y0=side*depth*t0,y1=side*depth*t1;
        const q0=y0+shift*(1-t0),q1=y1+shift*(1-t1);
        const fromY=sy+Math.min(y0,y1)/scale,fromH=Math.abs(y1-y0)/scale;
        const toY=cy+Math.min(q0,q1),toH=Math.max(.1,Math.abs(q1-q0));
        ctx.drawImage(img,sx+x/scale,fromY,colW/scale,fromH,cx+x,toY,colW+.25,toH+.25);
      }
    }
  }
  ctx.restore();
}
function skynzRigCoords(point,character){
  const w=Number(character.naturalWidth)||1,h=Number(character.naturalHeight)||1,k=Math.min(1/w,1/h),fw=w*k,fh=h*k;
  return {x:(1-fw)/2+point.x*fw,y:(1-fh)/2+point.y*fh,fw,fh};
}
'''
replace("async function P9(a){",helpers+"\nasync function P9(a){")
replace("duration:y,sampleRate:c.sampleRate,waveformPeaks:x,estimatedBpm:pe,energyCurve:Z,vocalCurve:F","duration:y,sampleRate:c.sampleRate,waveformPeaks:x,estimatedBpm:pe,energyCurve:Z,vocalCurve:F,mouthTrack:skynzBuildMouthTrack(c)")
replace('autoSyncVocals:!0,stagePreset:"rock-concert"', 'autoSyncVocals:!0,vocalStart:"0:00.000",lipOffsetMs:0,stagePreset:"rock-concert"')
replace('ci=le.useRef("");le.useEffect', 'ci=le.useRef(""),skynzLipTrack=le.useRef(null);le.useEffect')
replace('const Ke=await P9(N);q(Ke.duration)', 'skynzLipTrack.current=null,l(B=>({...B,vocalStart:G?"0:02.000":"0:00.000",lipOffsetMs:0}));const Ke=await P9(N);skynzLipTrack.current=Ke.mouthTrack,q(Ke.duration)')
replace('da=Ka.current.sample(et,Kt,a.lipsyncSensitivity,a.vocalIsolationBoost);Je&&!Je.paused?', 'da=Ka.current.sample(et,Kt,a.lipsyncSensitivity,a.vocalIsolationBoost);Object.assign(da,skynzMouthAt(skynzLipTrack.current,et,skynzTimeSeconds(a.vocalStart),a.lipOffsetMs,a.lipsyncSensitivity));if(!Je||Je.paused)Object.assign(da,{mouthVocalEnergy:0,mouthFormantOpen:0,mouthFormantWide:0});Je&&!Je.paused?')
replace('we(da.vocalEnergy)', 'we(da.mouthVocalEnergy)')
start=js.index('const ee=F+Z.mouthCenter.x*V,Se=Y+Z.mouthCenter.y*q,je=w||d,')
end=js.index('const E=f.currentTime%3.8', start)
old=js[start:end]
new='''const ee=F+Z.mouthCenter.x*V,Se=Y+Z.mouthCenter.y*q,je=w||d,k=je?(f.mouthVocalEnergy??f.vocalEnergy):0,op=je?(f.mouthFormantOpen??f.formantOpen):0,fw=je?(f.mouthFormantWide??f.formantWide):0,J=Math.min(1,Math.max(0,k*.79+op*.21)),Ae=Z.mouthWidth*V,mt=Ae*(1+Math.max(-.15,Math.min(.18,(fw-op*.48)*.35))),Ie=J*Ae*.38*Z.jawDropScale;skynzWarpMouth(a,R,ee,Se,mt,Ie,z,L,te,Z,u.mouthInteriorColor);'''
replace(old,new)
# Best-effort manual rig correction for portrait/landscape image letterboxing.
replace('const Z=L.current.getBoundingClientRect(),F=Math.max(.05,Math.min(.95,(q.clientX-Z.left)/Z.width)),Y=Math.max(.05,Math.min(.95,(q.clientY-Z.top)/Z.height));', 'const Z=L.current.getBoundingClientRect(),fit=skynzRigCoords({x:0,y:0},a),F=Math.max(.05,Math.min(.95,((q.clientX-Z.left)/Z.width-fit.x)/fit.fw)),Y=Math.max(.05,Math.min(.95,((q.clientY-Z.top)/Z.height-fit.y)/fit.fh));')
for pin in ['leftEye','rightEye','mouthCenter','headPivot']:
    replace('left:`${s.'+pin+'.x*100}%`,top:`${s.'+pin+'.y*100}%`', 'left:`${skynzRigCoords(s.'+pin+',a).x*100}%`,top:`${skynzRigCoords(s.'+pin+',a).y*100}%`')
replace('width:`${Math.max(10,s.mouthWidth*100)}%`','width:`${Math.max(10,s.mouthWidth*100*skynzRigCoords(s.mouthCenter,a).fw)}%`')
# Preserve original layout. Add timing controls directly below the waveform.
anchor='g.jsx("div",{className:"flex gap-2 overflow-x-auto pb-1",children:J.map(N=>'
control=r'''g.jsxs("div",{className:"mb-3 flex flex-wrap items-end gap-2 rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-200",children:[g.jsxs("label",{className:"flex flex-col gap-1",children:[g.jsx("span",{className:"font-medium text-zinc-300",children:"Vocals begin (mm:ss.mmm)"}),g.jsx("input",{type:"text","aria-label":"Vocals begin",value:a.vocalStart,onChange:N=>l(G=>({...G,vocalStart:N.target.value})),placeholder:"0:12.500",className:"w-40 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"})]}),g.jsx("button",{type:"button",disabled:!V||he,onClick:()=>l(N=>({...N,vocalStart:skynzStamp(ra.current?.currentTime??ae)})),className:"rounded-lg border border-emerald-500/40 px-3 py-2 font-semibold text-emerald-200 disabled:opacity-50",children:"Mark vocals at playhead"}),g.jsxs("label",{className:"flex flex-col gap-1",children:[g.jsx("span",{className:"font-medium text-zinc-300",children:"Lip timing (ms)"}),g.jsx("input",{type:"number","aria-label":"Lip timing offset milliseconds",min:-1000,max:1000,step:10,value:a.lipOffsetMs,onChange:N=>l(G=>({...G,lipOffsetMs:Math.max(-1000,Math.min(1000,Number(N.target.value)||0))})),className:"w-28 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"})]}),g.jsx("p",{className:"w-full text-xs text-zinc-400",children:skynzTimeSeconds(a.vocalStart)===null?"Enter seconds or a timestamp such as 0:12.500. Lip movement is paused while invalid.":"Mouth stays neutral during the intro. Positive timing delays the lips; negative advances them."})]}),'''
replace(anchor, control+anchor)
# Visible marker on original waveform after playhead.
old='V>0&&g.jsx("div",{className:"pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_#fff]",style:{left:`${Math.min(100,ae/V*100)}%`}})'
new=old+',V>0&&skynzTimeSeconds(a.vocalStart)!==null&&skynzTimeSeconds(a.vocalStart)<=V&&g.jsx("div",{className:"pointer-events-none absolute top-0 bottom-0 w-0.5 bg-emerald-300",title:"Vocal start",style:{left:`${skynzTimeSeconds(a.vocalStart)/V*100}%`}})'
replace(old,new)
# Do not modify the original app's actual appearance, embedded demo, model artifacts or CSS.
out=html[:script.start(1)]+js+html[script.end(1):]
Path(sys.argv[2]).write_bytes(out.encode("utf-8"))
print("Patched HTML SHA-256:",hashlib.sha256(out.encode("utf-8")).hexdigest())
