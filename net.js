"use strict";
/* ============ STYLE TIME: friend-to-friend rooms ============
   Rooms ride on public MQTT relays over websockets, so the game
   works from a static site with no server of our own. A room is
   a random 5-letter code; only people with the code (or the
   share link) land in the same room. No chat anywhere. */

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];
const TOPIC_ROOT = 'takashi-arcade/style-time/v1/';

const NET = {
  client: null, room: null, onMsg: null, connected: false,

  code(){
    const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // no I/L/O ambiguity
    let s = '';
    for(let i=0;i<5;i++) s += abc[Math.floor(Math.random()*abc.length)];
    return s;
  },

  connect(){
    if(this.connected) return Promise.resolve();
    return new Promise((resolve, reject) => {
      let idx = 0;
      const tryNext = () => {
        if(idx >= BROKERS.length){ reject(new Error('no-broker')); return; }
        const url = BROKERS[idx++];
        const c = mqtt.connect(url, {
          clientId: 'st_' + Math.random().toString(16).slice(2, 12),
          clean: true, connectTimeout: 6000, keepalive: 60, reconnectPeriod: 2500,
        });
        let settled = false;
        const giveUp = setTimeout(() => {
          if(settled) return;
          settled = true;
          try{ c.end(true); }catch(e){}
          tryNext();
        }, 7000);
        c.on('connect', () => {
          if(settled){ try{ c.end(true); }catch(e){} return; }
          settled = true; clearTimeout(giveUp);
          this.client = c; this.connected = true;
          c.on('message', (topic, payload) => {
            if(!this.room || topic !== TOPIC_ROOT + this.room) return;
            let msg = null;
            try{ msg = JSON.parse(payload.toString()); }catch(e){ return; }
            if(msg && this.onMsg) this.onMsg(msg);
          });
          c.on('close', () => { this.connected = false; });
          c.on('connect', () => {          // auto-reconnect resubscribes
            const wasDown = !this.connected;
            this.connected = true;
            if(this.room) c.subscribe(TOPIC_ROOT + this.room);
            if(wasDown && this.onReconnect) this.onReconnect();
          });
          resolve();
        });
        c.on('error', () => { /* handled by timeout */ });
      };
      tryNext();
    });
  },

  join(room, onMsg){
    this.room = room; this.onMsg = onMsg;
    return new Promise((resolve, reject) => {
      this.client.subscribe(TOPIC_ROOT + room, { qos: 0 }, err => err ? reject(err) : resolve());
    });
  },

  leave(){
    if(this.client && this.room) this.client.unsubscribe(TOPIC_ROOT + this.room);
    this.room = null; this.onMsg = null;
  },

  send(obj){
    if(!this.client || !this.room) return;
    try{
      const s = JSON.stringify(obj);
      if(s.length > 24000) return; // sanity cap
      this.client.publish(TOPIC_ROOT + this.room, s, { qos: 0 });
    }catch(e){}
  },
};
