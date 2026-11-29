// 스튜디오 서버: 폴더의 파일을 보여 주고, POST /save?name=… 로 받은 파일을 저장한다.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname, PORT = +process.env.PORT || 8776;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'POST' && u.pathname === '/save') {
    fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
    const name = path.basename(u.searchParams.get('name') || 'out.bin'); const out = fs.createWriteStream(path.join(ROOT, 'out', name));
    req.pipe(out); out.on('finish', () => res.end('saved out/' + name)); return;
  }
  const p = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/studio.html' : u.pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end('not found'); }
  res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(res);
}).listen(PORT, () => console.log('studio on http://localhost:' + PORT));
