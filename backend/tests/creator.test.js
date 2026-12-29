import {test} from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {randomUUID,randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {execFileSync,spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const url=process.env.SKYNZ_TEST_DATABASE_URL;
test('fresh install, upgrade, beta signups, creator pages and view counts', {timeout:45000}, async t=>{
  assert(url && /_test$/.test(new URL(url).pathname),'Use a dedicated SKYNZ_TEST_DATABASE_URL ending in _test');
  const cwd=fileURLToPath(new URL('../',import.meta.url));
  const schema='test_'+randomBytes(8).toString('hex');
  const db=new pg.Client({connectionString:url});
  await db.connect();
  t.after(async()=>{
    try { await db.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE'); }
    finally { await db.end(); }
  });
  await db.query('CREATE SCHEMA '+schema+'; SET search_path TO '+schema);
  const portPicker=createServer().listen(0,'127.0.0.1');
  await once(portPicker,'listening');
  const port=portPicker.address().port;
  portPicker.close();
  const base='http://127.0.0.1:'+port;
  const isolated=new URL(url);
  isolated.searchParams.set('options','-c search_path='+schema);
  const env={...process.env,PORT:String(port),DATABASE_URL:isolated.href,
    JWT_SECRET:randomBytes(32).toString('hex'),SKYNZ_HOST:'127.0.0.1',SKYNZ_ORIGIN:base};
  const migrate=()=>execFileSync(process.execPath,['migrations/run.js'],{cwd,env});
  migrate();
  const before=await db.query("select count(*) from information_schema.columns where table_schema=$1 and table_name='pages' and column_name in ('theme','social_links','second_embed_url')",[schema]);
  assert.equal(+before.rows[0].count,3);
  await db.query('ALTER TABLE pages DROP COLUMN theme, DROP COLUMN social_links, DROP COLUMN second_embed_url');
  const owner=randomUUID();
  await db.query("INSERT INTO creators(id,name,email,handle,password) VALUES ($1,'Legacy','legacy@example.invalid','old','unused')",[owner]);
  await db.query("INSERT INTO pages(id,creator_id,title,handle) VALUES ($1,$2,'Keep me','older')",[randomUUID(),owner]);
  migrate(); migrate();
  assert.deepEqual((await db.query("SELECT title,theme FROM pages WHERE handle='older'")).rows,[{title:'Keep me',theme:'emerald'}]);
  const server=spawn(process.execPath,['server.js'],{cwd,env,stdio:['ignore','inherit','inherit']});
  t.after(()=>{server.kill();});
  for(let i=0;i<100;i++){
    if(await fetch(base+'/api/health').then(r=>r.ok).catch(()=>false))break;
    await new Promise(r=>setTimeout(r,50));
  }
  const call=async(route,body,token,status=200,method=body?'POST':'GET')=>{
    const r=await fetch(base+'/api/'+route,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
    assert.equal(r.status,status,route);
    return r.json();
  };
  await call('beta/waitlist',{email:'wrong'},null,400);
  await Promise.all(['Test@example.invalid',' test@EXAMPLE.invalid '].map(async email=>{
    assert.equal((await call('beta/waitlist',{email})).saved,true);
  }));
  assert.equal((await db.query('SELECT email FROM beta_waitlist')).rowCount,1);
  const info={name:'Tester',handle:'sample',email:'sample@example.invalid',password:randomUUID()};
  await call('auth/register',info);
  const {token}=await call('auth/login',info);
  assert.equal((await call('creator/profile',null,token)).name,info.name);
  await call('creator/profile',null,'expired',401);
  const page={title:'New page',handle:'new-page',theme:'rose',social_links:{website:'https://example.invalid'},second_embed_url:'https://open.spotify.com/artist/abc'};
  const {page:{id}}=await call('pages',page,token,201);
  await call('pages',page,token,409);
  await call('pages/'+id,{...page,title:'Music & <Art>'},token,200,'PUT');
  const pub=await call('pages/new-page');
  assert.equal(pub.title,'Music & <Art>');
  assert.equal(pub.second_embed_url,page.second_embed_url);
  assert.deepEqual(pub.social_links,page.social_links);
  if(env.SKYNZ_WEB_ROOT){
    const html=await (await fetch(base+'/creator/new-page')).text();
    assert(html.includes('<title>Music &amp; &lt;Art&gt; | SKYNZ</title>'));
    assert(html.includes(base+'/creator/new-page/cover.svg'));
    assert((await (await fetch(base+'/creator/new-page/cover.svg')).text()).includes('Music &amp; &lt;Art&gt;'));
    assert.equal((await fetch(base+'/creator/nonexistent')).status,404);
    assert((await (await fetch(base+'/creator/older')).text()).includes('Keep me | SKYNZ'));
  }
  const summary='analytics/'+id+'/summary';
  const other=await call('auth/register',{...info,email:'other@example.invalid',handle:'other'});
  await call(summary,null,other.token,404);
  assert.equal((await call(summary,null,token)).total,0);
  for(let n=0;n<35;n++) await call('analytics/view',{pageId:id});
  const stats=await call(summary,null,token);
  assert.equal(stats.total,35);
  assert.deepEqual(stats.days.map(d=>d.views),[0,0,0,0,0,0,35]);
  for (const daysAgo of [1,6,7]) {
    await db.query(`INSERT INTO analytics(id,creator_id,page_id,event_type,created_at)
      SELECT $1,creator_id,id,'page_view',CURRENT_DATE - $2::int FROM pages WHERE id=$3`,[randomUUID(),daysAgo,id]);
  }
  const more=await call(summary,null,token);
  assert.equal(more.total,38);
  assert.equal(more.week,37);
  assert.deepEqual(more.days.map(d=>d.views),[1,0,0,0,0,1,35]);
  const [dashboard]=await call('pages',null,token);
  assert.equal(+dashboard.total_views,38);
  assert.equal(+dashboard.week_views,37);
  assert.deepEqual(await call('pages',null,other.token),[]);
  await call('pages/'+id,null,token,200,'DELETE');
  assert.deepEqual(await call('pages',null,token),[]);
});
