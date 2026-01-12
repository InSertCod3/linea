// ws-server.js
const WebSocket = require('ws');
const PORT = 8080;
const wss = new WebSocket.Server({ port: PORT });

const clients = {};

wss.on('connection', (ws) => {
  console.log('Client connected');

  ws.on('message', (msg) => {
    const data = JSON.parse(msg);
    if (data.type === 'register') clients[data.id] = ws;
    if (data.type === 'sensor') {
      Object.values(clients).forEach(c => {
        if (c.readyState === WebSocket.OPEN) c.send(JSON.stringify(data));
      });
    }
  });

  ws.on('close', () => console.log('Client disconnected'));
});

console.log(`WebSocket server running on ws://localhost:${PORT}`);
