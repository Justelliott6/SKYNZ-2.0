const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../build-assets/ai-designer/designer.js'),'utf8');
function open(store,limit=Infinity){
 const fields=new Map(),events={},prompts=[];
 const node=id=>{
   if (!fields.has(id)) fields.set(id,{id,value:id==='title'?'Your Creator Page':'',checked:true,
     addEventListener(type,fn){events[id+':'+type]=fn;}});
   return fields.get(id);
 };
 node('layout').value='broadcast';node('preset').value='purple';
 const ctx=vm.createContext({
   document:{getElementById:node,documentElement:{style:{setProperty(){}}}},
   localStorage:{getItem:k=>store.get(k),setItem(k,v){if(v.length>limit)throw Error('quota');store.set(k,v);}},
   window:{addEventListener:(name,fn)=>{events[name]=fn;}},
   clearTimeout(){},setTimeout(){return 1;},confirm:text=>{prompts.push(text);return false;}
 });
 vm.runInContext(source,ctx);
 function change(id,value){node(id).value=value;events[id+':input']();}
 return {node,events,prompts,change,run:code=>vm.runInContext(code,ctx)};
}
test('close restores current edits separately from the manual draft',()=>{
 const store=new Map(),a=open(store);
 a.change('title','Manual');a.events['save-draft:click']();
 a.change('title','Unsaved');a.events.pagehide();
 const b=open(store);
 assert.equal(b.node('title').value,'Unsaved');
 b.events['load-draft:click']();
 assert.equal(b.prompts.length,1);assert.equal(b.node('title').value,'Unsaved');
 assert.equal(JSON.parse(store.get('skynz-designer-draft')).title,'Manual');
});
test('keep text and warn if a large cover does not fit',()=>{
 const store=new Map(),a=open(store,500);
 a.change('title','Keep my text');
 a.run("heroData='data:image/png;base64,'+'A'.repeat(4000);refresh()");
 a.events.pagehide();
 const b=open(store,500);
 assert.equal(b.node('title').value,'Keep my text');
 assert.match(b.node('message').textContent,/without its cover/);
 assert.equal(b.run('value().hero'),'');
});
test('Clean stacked exports one column and Latin accents survive in filenames',()=>{
 const a=open(new Map());
 a.change('layout','stacked');
 assert.match(a.node('preview').srcdoc,/grid-template-columns:1fr;gap:18px/);
 assert.equal(a.run("slug('Ștefan Álvarez')"),'stefan-alvarez');
});
