/* ChatGPT-hosted HTTPS room relay; no WebRTC or Wi-Fi dependency. */
(function(){
const base='https://grandhall-bingo-relay.metrichyssop65.chatgpt.site';
const uuid=()=>crypto.randomUUID();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
class Events{
 constructor(){this.handlers=new Map()}
 on(event,fn){if(!this.handlers.has(event))this.handlers.set(event,[]);this.handlers.get(event).push(fn);return this}
 emit(event,...args){for(const fn of [...(this.handlers.get(event)||[])]){try{fn(...args)}catch(e){console.error('Room error',e)}}}
}
async function request(path,body){const c=new AbortController(),timer=setTimeout(()=>c.abort(),11000);try{
 const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),mode:'cors',credentials:'omit',signal:c.signal});const d=await r.json();if(!r.ok)throw Object.assign(new Error(d.error||'Could not connect'),{status:r.status});return d;
 }finally{clearTimeout(timer)}}
function hostKey(code){let k;try{k=localStorage.getItem('bingo-relay-host-'+code);if(!k){k=uuid();localStorage.setItem('bingo-relay-host-'+code,k)}}catch{k=uuid()}return k}
class RelayConnection extends Events{
 constructor(parent,room,cid,key,host=false){super();this.parent=parent;this.room=room;this.cid=cid;this.key=key;this.host=host;this.open=host;this.closed=false;this.after=0;this.pending=Promise.resolve();this.peer=cid}
 body(extra={}){return {room:this.room,cid:this.cid,key:this.key,...extra}}
 send(payload){if(!this.open||this.closed)return;const path=this.host?'/host/send':'/guest/send';this.pending=this.pending.catch(()=>{}).then(()=>request(path,this.body({payload}))).catch(e=>{if(!this.closed&&e.status===410)this.close(false);else console.warn('Room message delayed')})}
 close(notify=true){if(this.closed)return;this.closed=true;this.open=false;this.emit('close');if(notify){const path=this.host?'/host/close':'/guest/close';this.pending=this.pending.catch(()=>{}).then(()=>request(path,this.body())).catch(()=>{})}}
 async start(){try{await request('/guest/open',this.body());if(this.closed)return;this.open=true;this.emit('open');let failures=0;while(!this.closed&&!this.parent.destroyed){try{const p=await request('/guest/poll',this.body({after:this.after}));failures=0;for(const m of p.messages||[]){this.after=Math.max(this.after,m.id);try{this.emit('data',JSON.parse(m.payload))}catch{}}}catch(e){if([403,404,410].includes(e.status)||++failures>=3){this.close(false);return}}await wait(1300)}}catch(e){if(!this.closed){this.emit('error',e);this.close(false)}}}
}
class RelayPeer extends Events{
 constructor(id){super();this.host=typeof id==='string';this.id=this.host?id:uuid();this.open=false;this.destroyed=false;this.disconnected=false;this.connections=new Map();this.after=0;this.activeLoop=false;
  if(this.host){this.room=id.replace(/^grandhall-75-/,'');this.key=hostKey(this.room);setTimeout(()=>this.bootHost(),0)}
  else setTimeout(()=>{if(!this.destroyed){this.open=true;this.emit('open',this.id)}},0)
 }
 async bootHost(){if(this.activeLoop||this.destroyed)return;this.activeLoop=true;try{
  await request('/host/open',{room:this.room,key:this.key});if(this.destroyed)return;this.open=true;this.disconnected=false;this.emit('open',this.id);let failures=0;
  // A fresh host restores active guests and existing hello messages.
  while(!this.destroyed){try{
   const data=await request('/host/poll',{room:this.room,key:this.key,after:this.after});failures=0;
   if(this.disconnected){this.disconnected=false;this.open=true;this.emit('open',this.id)}
   const live=new Set(data.connections||[]);
   for(const [id,c] of this.connections){if(!live.has(id)){c.close(false);this.connections.delete(id)}}
   for(const id of live)if(!this.connections.has(id)){const c=new RelayConnection(this,this.room,id,this.key,true);this.connections.set(id,c);this.emit('connection',c)}
   for(const m of data.messages||[]){this.after=Math.max(this.after,m.id);const c=this.connections.get(m.cid);if(c&&!c.closed){try{c.emit('data',JSON.parse(m.payload))}catch{}}}
  }catch(e){if(++failures>=3&&!this.disconnected){this.disconnected=true;this.open=false;this.emit('disconnected')}if(e.status===403){this.emit('error',{type:'unavailable-id'});break}}await wait(1300)}
 }catch(e){this.open=false;this.emit('error',{type:e.status===409?'unavailable-id':'network',message:e.message})}finally{this.activeLoop=false}}
 connect(remote){const room=remote.replace(/^grandhall-75-/,'');const cid=uuid(),key=uuid();const c=new RelayConnection(this,room,cid,key);this.connections.set(cid,c);setTimeout(()=>c.start(),0);return c}
 reconnect(){if(this.destroyed)return;if(this.host&&!this.activeLoop)this.bootHost();else if(!this.host){this.open=true;this.disconnected=false;this.emit('open',this.id)}}
 destroy(){this.destroyed=true;this.open=false;for(const c of this.connections.values())c.close(!this.host);this.connections.clear()}
}
window.Peer=RelayPeer;
})();
