
const fs=require('node:fs')
const http=require('node:http')
const dir=__dirname
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',webp:'image/webp',woff2:'font/woff2'}
http.createServer((req,res)=>{
  const raw=req.url.split('?')[0], file=raw==='/'?'/index.html':raw
  if(!/^\/(?:index\.html|app\.css|vendor\/number-flow\.js|(?:pricing|icons|app)\.js|assets\/[\w-]+\.(?:svg|webp|woff2))$/.test(file)){res.writeHead(404);res.end();return}
  fs.readFile(dir+file,(err,bytes)=>{
    if(err){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':types[file.split('.').pop()],'Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"})
    res.end(bytes)
  })
}).listen(4792,'127.0.0.1',()=>console.log('http://127.0.0.1:4792/'))

