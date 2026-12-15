'use strict';
// A minimal Phoenix v1 WebSocket subscriber. No message bodies or credentials in the channel.
window.createChatSignal=({authorize,onWake,onState,active})=>{
 let socket=null,generation=0,attempt=0,retry=null,beat=null,joinTimeout=null,heartbeatRef='',ref=0,joined=false,credential='',opening=false;
 const delays=[1000,2000,5000,10000,30000];
 const state=v=>{joined=v;onState(v)};
 function clearTimers(){clearTimeout(retry);clearTimeout(joinTimeout);clearInterval(beat);retry=beat=joinTimeout=null;heartbeatRef=''}
 function shutdown(){generation++;opening=false;clearTimers();const old=socket;socket=null;if(old){old.onopen=old.onmessage=old.onerror=old.onclose=null;try{old.close()}catch{}}state(false)}
 function reconnect(){shutdown();if(!active())return;const delay=delays[Math.min(attempt++,delays.length-1)];retry=setTimeout(()=>{retry=null;void connect()},delay)}
 async function connect(){
  if(!active()||opening||socket)return;
  opening=true;const g=++generation;
  try{
   const grant=await authorize();
   if(g!==generation||!active())return;
   if(!grant.available||!/^sitelab-chat:[a-f0-9]{64}$/.test(grant.topic)||typeof grant.publicKey!=='string')throw Error('unavailable');
   const url='wss://ufppcglkodrrgsiwcekh.supabase.co/realtime/v1/websocket?apikey='+encodeURIComponent(grant.publicKey)+'&vsn=1.0.0';
   const ws=new WebSocket(url);socket=ws;const topic='realtime:'+grant.topic;
   const send=(event,payload,channel=topic,id=String(++ref),joinRef='1')=>{if(ws.readyState===1)ws.send(JSON.stringify({topic:channel,event,payload,ref:id,join_ref:joinRef}));return id};
   joinTimeout=setTimeout(()=>{if(g===generation)reconnect()},12000);
   ws.onopen=()=>{
    if(g!==generation)return;
    const payload={config:{broadcast:{ack:false,self:false},presence:{enabled:false,key:''},postgres_changes:[],private:true}};
    if(!grant.publicKey.startsWith('sb_publishable_'))payload.access_token=grant.publicKey;
    send('phx_join',payload,topic,'1','1');
    ref=1;
    beat=setInterval(()=>{if(g!==generation)return;if(heartbeatRef){reconnect();return}heartbeatRef=send('heartbeat',{},'phoenix',String(++ref),null)},25000)
   };
   ws.onmessage=e=>{
    if(g!==generation)return;
    let m;try{m=JSON.parse(e.data)}catch{return}
    if(m.topic==='phoenix'&&m.event==='phx_reply'&&m.ref===heartbeatRef){heartbeatRef='';return}
    if(m.topic!==topic)return;
    if(m.event==='phx_reply'&&m.ref==='1'){
     if(m.payload?.status!=='ok'){reconnect();return}
     clearTimeout(joinTimeout);joinTimeout=null;attempt=0;state(true);onWake();return
    }
    if(m.event==='phx_error'||m.event==='phx_close'||(m.event==='system'&&m.payload?.status==='error')){reconnect();return}
    if(joined&&m.event==='broadcast'&&m.payload?.event==='changed')onWake()
   };
   ws.onerror=()=>{if(g===generation)reconnect()};
   ws.onclose=()=>{if(g===generation)reconnect()};
  }catch{if(g===generation)reconnect()}
  finally{if(g===generation)opening=false}
 }
 function start(token){if(credential===token&&(socket||opening||retry))return;shutdown();credential=token;attempt=0;if(token&&active())void connect()}
 function stop(){credential='';attempt=0;shutdown()}
 return{start,stop,connected:()=>joined}
};