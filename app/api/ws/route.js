import { WebSocketServer } from 'ws';
let wss;
export async function GET(){
  if(!wss){
    wss=new WebSocketServer({noServer:true});
    global.wss=wss;
    const phones={};
    let dashboard=null;
    wss.on('connection',ws=>{
      ws.on('message',msg=>{
        const d=JSON.parse(msg);
        if(d.type==='register'){ws.id=d.id;phones[ws.id]=ws;}
        if(d.type==='sensor'&&phones[ws.id]){phones[ws.id].data=d;}
        if(d.type==='dashboard'){dashboard=ws;}
        if(dashboard){
          const payload={};
          Object.values(phones).forEach(p=>p.data&&(payload[p.id]=p.data));
          dashboard.send(JSON.stringify(payload));
        }
      });
      ws.on('close',()=>delete phones[ws.id]);
    });
  }
  return new Response('ok');
}
