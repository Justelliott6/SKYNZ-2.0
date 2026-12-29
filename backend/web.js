import express from 'express';
import {readFileSync} from 'node:fs';
import path from 'node:path';

function escape(text) {
  const chars={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
  return String(text).replace(/[&<>"']/g,c=>chars[c]);
}

// Opt-in same-origin serving. Never infer the canonical host from request headers.
export function serveWeb(app,pool,root,origin) {
  const index=readFileSync(path.join(root,'index.html'),'utf8');
  const base=new URL(origin);
  app.get('/creator/:handle',async(req,res,next)=>{
    try {
      const {rows:[page]}=await pool.query(
        'SELECT title,description,handle FROM pages WHERE handle=$1',[req.params.handle]);
      if(!page) return res.status(404).set('X-Robots-Tag','noindex').type('html').send(index);
      const url=new URL('/creator/'+encodeURIComponent(page.handle),base).href;
      const title=escape(page.title+' | SKYNZ');
      const description=escape((page.description||page.title).replace(/\s+/g,' ').slice(0,170));
      const metadata=[
        '<title>'+title+'</title>',
        '<meta name="description" content="'+description+'">',
        '<link rel="canonical" href="'+escape(url)+'">',
        '<meta property="og:url" content="'+escape(url)+'">',
        '<meta property="og:title" content="'+title+'">',
        '<meta property="og:description" content="'+description+'">',
        '<meta property="og:type" content="website">',
        '<meta property="og:image" content="'+escape(new URL(url+'/cover.svg').href)+'">'
      ].join('');
      const html=index.replace(/<title>.*?<\/title>/i,'')
        .replace(/<meta\s+name=["']?description["']?[^>]*>/i,'')
        .replace('</head>',()=>metadata+'</head>');
      res.type('html').send(html);
    } catch(e) { next(e); }
  });
  app.get('/creator/:handle/cover.svg',async(req,res,next)=>{
    try {
      const {rows:[page]}=await pool.query('SELECT title,handle FROM pages WHERE handle=$1',[req.params.handle]);
      if(!page) return res.sendStatus(404);
      const title=escape(Array.from(page.title).slice(0,30).join(''));
      const tag=escape('@'+page.handle);
      res.type('image/svg+xml').send(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#080e14"/><g fill="#39d99a" font-family="sans-serif" font-size="36"><text x="70" y="110">SKYNZ</text><text x="70" y="325" fill="white" font-size="54" font-weight="bold">${title}</text><text x="70" y="435">${tag}</text></g></svg>`);
    } catch(e) { next(e); }
  });
  app.use(express.static(root));
  app.get(['/login','/register','/dashboard','/profile','/analytics/:id','/page-builder/:id?'],(_req,res)=>{
    res.set('X-Robots-Tag','noindex').type('html').send(index);
  });
}
