const { createServer } = require('http');
const next = require('next');
const WebSocket = require('ws');

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer((req, res) => {
    handle(req, res);
  });

  // WebSocket server on the same HTTP server, under /ws
  const wss = new WebSocket.Server({ server, path: '/ws' });
  const clients = {};

  wss.on('connection', (ws) => {
    console.log('Client connected');

    ws.on('message', (msg) => {
        let data;
        try { data = JSON.parse(msg); }
        catch (e) { return console.error('Invalid JSON', e); }

        // register phones (optional)
        if(data.type === 'register') {
        ws.wheelId = data.id;
        console.log(`Registered wheel: ${data.id}`);
        }

        // broadcast sensor data to **all connected clients**
        if(data.type === 'sensor') {
        wss.clients.forEach(c => {
            if(c.readyState === WebSocket.OPEN) c.send(JSON.stringify(data));
        });
        }
    });

    ws.on('close', () => console.log('Client disconnected'));
    });

  const port = process.env.PORT || 3000;
  server.listen(port, () => {
    console.log(`Next.js + WS server running on http://localhost:${port}`);
  });
});
