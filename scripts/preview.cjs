const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav','.webmanifest':'application/manifest+json'};
function createServer() {
  return http.createServer((req,res)=>{
    let pathname;
    try { pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname); } catch {res.writeHead(400).end();return;}
    let file=path.resolve(root,'.'+pathname);
    if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return;}
    if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    if(!fs.existsSync(file)){
      // The three new public routes are generated from the app on the first build.
      if(/^\/(es\/)?(mastery|raids|player-portal|combat-guide|badges)\/$/.test(pathname))file=path.join(root,pathname.startsWith('/es/')?'es/index.html':'index.html');
      else {res.writeHead(404).end('Not found');return;}
    }
    const ext=path.extname(file);
    const headers={'Content-Type':mime[ext]||'application/octet-stream','Cache-Control':'no-store'};
    if(ext==='.vtt') headers['Content-Type']='text/vtt; charset=utf-8';
    if(ext==='.mp4'){
      const size=fs.statSync(file).size;
      headers['Content-Type']='video/mp4';
      headers['Accept-Ranges']='bytes';
      headers['Content-Length']=size;
      const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
      if(range){
        const start=Number(range[1]), end=Math.min(Number(range[2]||size-1),size-1);
        if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;}
        headers['Content-Length']=end-start+1;
        headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
        res.writeHead(206,headers);
        const stream=fs.createReadStream(file,{start,end});
        res.on('close',()=>stream.destroy());
        stream.pipe(res);
        return;
      }
    }
    res.writeHead(200,headers);
    fs.createReadStream(file).pipe(res);
  });
}
if(require.main===module)createServer().listen(4183,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4183'));
module.exports={createServer,root};
