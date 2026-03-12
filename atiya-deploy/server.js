const http = require('http');
const fs = require('fs');
const path = require('path');

const API_KEY = process.env.ANTHROPIC_KEY;
const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200); res.end(); return;
  }

  // Serve avatar
  if (req.url === '/avatar.jpeg') {
    const img = fs.readFileSync(path.join(__dirname, 'avatar.jpeg'));
    res.writeHead(200, {'Content-Type':'image/jpeg'});
    res.end(img); return;
  }

  // Serve main page
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    let html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    // Inject auto-init script
    html = html.replace('</body>', `
<script>
  // Fix image paths
  document.querySelectorAll('img').forEach(img => {
    img.src = img.src.includes('WhatsApp') ? '/avatar.jpeg' : img.src;
  });
  // Auto-start bot
  setTimeout(() => { if(window.initBot) window.initBot(''); }, 300);
</script>
</body>`);
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
    res.end(html); return;
  }

  // Proxy to Anthropic
  if (req.method === 'POST' && req.url === '/v1/messages') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { default: fetch } = await import('node-fetch');
        const apiRes = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': API_KEY,
            'anthropic-version': '2023-06-01'
          },
          body
        });
        const data = await apiRes.json();
        res.writeHead(200, {'Content-Type':'application/json'});
        res.end(JSON.stringify(data));
      } catch(e) {
        res.writeHead(500);
        res.end(JSON.stringify({error: e.message}));
      }
    });
    return;
  }

  res.writeHead(404); res.end('Not found');
});

server.listen(PORT, () => console.log(`عطية شغّال على البورت ${PORT} ✅`));
