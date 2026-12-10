const CACHE='matchzone-v14';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./maskable-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  // Page: network first, fall back to cached copy when offline
  if(req.mode==='navigate'){
    e.respondWith(fetch(req,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put('./index.html',cp));return r}).catch(()=>caches.match('./index.html')));
    return;
  }
  // Same-origin static files and team crests: cache, refresh in background
  if(url.origin===location.origin||req.destination==='image'){
    e.respondWith(caches.match(req).then(hit=>{
      const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))caches.open(CACHE).then(c=>c.put(req,r.clone()));return r}).catch(()=>hit);
      return hit||net;
    }));
  }
  // Live data (APIs) always goes to the network, never cached
});

// ---- favorite-team alerts (periodic background sync, where the browser allows it)
const FAVC='mz-fav';
self.addEventListener('message',e=>{const d=e.data;if(d&&d.type==='fav-sync')e.waitUntil(caches.open(FAVC).then(c=>c.put('/__fav.json',new Response(JSON.stringify({teams:d.teams||[],on:!!d.on}),{headers:{'Content-Type':'application/json'}}))))});
self.addEventListener('periodicsync',e=>{if(e.tag==='mz-fav-check')e.waitUntil(favCheck())});
async function favCheck(){
  const c=await caches.open(FAVC),r=await c.match('/__fav.json');if(!r)return;
  const {teams,on}=await r.json();if(!on||!teams.length)return;
  const sr=await c.match('/__seen.json'),seen=sr?await sr.json():[],now=Date.now(),jobs=[];
  for(const t of teams){
    try{
      const d=await (await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${t.leagueId}/teams/${t.id}/schedule`)).json();
      for(const ev of (d.events||[])){
        const ts=new Date(ev.date).getTime(),dt=ts-now,key=t.id+':'+ev.id;
        if(dt>0&&dt<8*3600e3&&!seen.includes(key)){
          seen.push(key);
          jobs.push(self.registration.showNotification('⚽ '+t.name,{body:(ev.name||'').replace(' at ',' vs ')+' — '+new Date(ts).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),icon:'icon-192.png',badge:'icon-192.png',tag:'mz-day-'+key}));
        }
      }
    }catch(e){}
  }
  await Promise.all(jobs);
  await c.put('/__seen.json',new Response(JSON.stringify(seen.slice(-200)),{headers:{'Content-Type':'application/json'}}));
}
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():clients.openWindow('./')))});
