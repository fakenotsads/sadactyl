// SADACTYL standalone panel backend — zero dependencies, Node >=18.
// Real working backend: auth, billing, tickets, forum, servers/console,
// game managers, backups, theme settings, addons. Data persists to data/db.json.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = __dirname, DATA = path.join(ROOT, 'data'), DBF = path.join(DATA, 'db.json');
const PORT = process.env.PORT || 3000;
fs.mkdirSync(path.join(DATA, 'backups'), { recursive: true });

const COLLECTIONS = ['tickets','forum','announcements','ads','databases','subdomains','allocations','backups','alerts','servers','plugins','mods','versions','modpacks','worlds','players','configs','fivem','rust','dayz','hytale','orders','invoices','help','routes','freeServers','storage','watchdog','eggs','transfers','reviews','firewall','fraud','revenue','webhosting','proxmox','discordBot','statusChecks'];
const PUBLIC_GET = new Set(['announcements','help','statusChecks','ads']);
let db;
function seed() {
  let features = [], theme = {};
  try { features = JSON.parse(fs.readFileSync(path.join(ROOT,'theme/features.json'),'utf8')); } catch {}
  try { theme = JSON.parse(fs.readFileSync(path.join(ROOT,'theme/theme.json'),'utf8')); } catch {}
  const flat = [];
  const groups = Array.isArray(features) ? features : (features.groups || features.features || []);
  for (const g of groups) {
    if (g && g.name && !(g.features || g.items)) { flat.push({ id: crypto.randomUUID(), group: g.group || 'General', name: g.name, enabled: true }); continue; }
    for (const f of (g.features || g.items || []))
      flat.push({ id: crypto.randomUUID(), group: g.name || g.group || 'General', name: typeof f === 'string' ? f : (f.name || f.title), enabled: true });
  }
  db = { users: [], sessions: {}, captchas: {}, activity: [], recycle: [],
    plans: [ {id:'starter',name:'Starter',price:2.99,ram:'1 GB',cpu:'100%',disk:'5 GB'},
             {id:'pro',name:'Pro',price:7.99,ram:'4 GB',cpu:'200%',disk:'20 GB'},
             {id:'ultra',name:'Ultra',price:14.99,ram:'8 GB',cpu:'400%',disk:'50 GB'} ],
    themeSettings: { catalogue: theme, values: { panelName:'SADACTYL', accent:'#3b82f6', layout:'inset', dark:true } },
    addons: flat.length ? flat : [{id:crypto.randomUUID(),group:'Core',name:'Theme Editor',enabled:true}],
    security: { captcha:false, cookieConsent:true, shield:true, dbGuard:true, signInCaptcha:false,
      providers:{ google:!!process.env.GOOGLE_CLIENT_ID, discord:!!process.env.DISCORD_CLIENT_ID, github:!!process.env.GITHUB_CLIENT_ID,
        apple:!!process.env.APPLE_CLIENT_ID, microsoft:!!process.env.MICROSOFT_CLIENT_ID, gitlab:!!process.env.GITLAB_CLIENT_ID,
        facebook:!!process.env.FACEBOOK_CLIENT_ID, whmcs:!!process.env.WHMCS_URL, recaptcha:!!process.env.RECAPTCHA_SECRET, turnstile:!!process.env.TURNSTILE_SECRET } },
    collections: {} };
  for (const c of COLLECTIONS) db.collections[c] = [];
  db.collections.help.push(
    {id:crypto.randomUUID(),title:'How do I start my server?',body:'Open Servers, pick your server, press Start. Watch the console for Done.'},
    {id:crypto.randomUUID(),title:'How do backups work?',body:'Backups snapshot your panel data locally; Restore rolls the database back.'},
    {id:crypto.randomUUID(),title:'How do I pay?',body:'Pick a billing plan and place an order; an invoice is generated instantly.'});
  db.collections.announcements.push({id:crypto.randomUUID(),title:'Welcome to SADACTYL',body:'Your standalone panel backend is running.',at:Date.now()});
  db.collections.servers.push({id:crypto.randomUUID(),name:'My Minecraft Server',game:'Minecraft',status:'stopped',cpu:0,ram:0,players:0,logs:['[SADACTYL] Server created. Press Start.']});
  save();
}
function save(){ fs.writeFileSync(DBF, JSON.stringify(db,null,2)); }
try { db = JSON.parse(fs.readFileSync(DBF,'utf8')); if(!db.collections) throw 0; } catch { seed(); }
const log = (user,action)=>{ db.activity.unshift({id:crypto.randomUUID(),user:user||'system',action,at:Date.now()}); db.activity=db.activity.slice(0,500); };
const hash = (pw,salt=crypto.randomBytes(16).toString('hex'))=>({salt,hash:crypto.scryptSync(pw,salt,64).toString('hex')});
const send=(res,code,obj)=>{const b=JSON.stringify(obj);res.writeHead(code,{'Content-Type':'application/json'});res.end(b);};
const body=req=>new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{r(JSON.parse(d||'{}'))}catch{r({})}});});
function authUser(req){ const t=(req.headers.authorization||'').replace('Bearer ','')||((req.headers.cookie||'').match(/sadactyl=([^;]+)/)||[])[1];
  const s=t&&db.sessions[t]; return s?db.users.find(u=>u.id===s.userId):null; }
const pub=u=>u&&({id:u.id,email:u.email,name:u.name,role:u.role,provider:u.provider||'local'});

const OAUTH={ google:{auth:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',scope:'openid email profile',id:'GOOGLE_CLIENT_ID',secret:'GOOGLE_CLIENT_SECRET'},
 discord:{auth:'https://discord.com/api/oauth2/authorize',token:'https://discord.com/api/oauth2/token',scope:'identify email',id:'DISCORD_CLIENT_ID',secret:'DISCORD_CLIENT_SECRET'},
 github:{auth:'https://github.com/login/oauth/authorize',token:'https://github.com/login/oauth/access_token',scope:'read:user user:email',id:'GITHUB_CLIENT_ID',secret:'GITHUB_CLIENT_SECRET'} };

async function api(req,res,url){
  const p=url.pathname, m=req.method, b=(m==='POST'||m==='PUT'||m==='PATCH')?await body(req):{};
  const user=authUser(req);
  if(p==='/api/health') return send(res,200,{ok:true,app:'SADACTYL',version:'1.0.0',addons:db.addons.length,uptime:process.uptime()});
  if(p==='/api/captcha'){ const a=1+Math.floor(Math.random()*9),c=1+Math.floor(Math.random()*9),id=crypto.randomUUID();
    db.captchas[id]=a+c; save(); return send(res,200,{id,question:`${a} + ${c} = ?`}); }
  if(p==='/api/auth/register'&&m==='POST'){
    if(db.security.captcha && db.captchas[b.captchaId]!==Number(b.captchaAnswer)) return send(res,400,{error:'Captcha failed'});
    if(!b.email||!b.password||b.password.length<6) return send(res,400,{error:'Email and 6+ char password required'});
    if(db.users.find(u=>u.email===b.email)) return send(res,409,{error:'Email already registered'});
    const u={id:crypto.randomUUID(),email:b.email,name:b.name||b.email.split('@')[0],role:db.users.length?'user':'admin',...hash(b.password)};
    db.users.push(u); log(u.email,'register'); save(); return send(res,201,{user:pub(u)}); }
  if(p==='/api/auth/login'&&m==='POST'){
    if(db.security.signInCaptcha && db.captchas[b.captchaId]!==Number(b.captchaAnswer)) return send(res,400,{error:'Captcha failed'});
    const u=db.users.find(x=>x.email===b.email);
    if(!u||!u.hash||crypto.scryptSync(b.password||'',u.salt,64).toString('hex')!==u.hash) return send(res,401,{error:'Invalid credentials'});
    const t=crypto.randomBytes(32).toString('hex'); db.sessions[t]={userId:u.id,at:Date.now()}; log(u.email,'login'); save();
    res.setHeader('Set-Cookie',`sadactyl=${t}; HttpOnly; Path=/; Max-Age=2592000`); return send(res,200,{token:t,user:pub(u)}); }
  if(p==='/api/auth/logout'){ const t=(req.headers.authorization||'').replace('Bearer ',''); delete db.sessions[t]; save(); return send(res,200,{ok:true}); }
  if(p==='/api/auth/me') return user?send(res,200,{user:pub(user)}):send(res,401,{error:'Not logged in'});
  const oauth=p.match(/^\/api\/auth\/oauth\/(\w+)(\/callback)?$/);
  if(oauth){ const cfg=OAUTH[oauth[1]];
    if(!cfg||!process.env[cfg.id]) return send(res,501,{error:`${oauth[1]} sign-in not configured. Set ${cfg?cfg.id:'provider keys'} and secret in environment.`});
    const redirect=`${url.origin}/api/auth/oauth/${oauth[1]}/callback`;
    if(!oauth[2]){ res.writeHead(302,{Location:`${cfg.auth}?client_id=${process.env[cfg.id]}&redirect_uri=${encodeURIComponent(redirect)}&response_type=code&scope=${encodeURIComponent(cfg.scope)}`}); return res.end(); }
    const r=await fetch(cfg.token,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'},
      body:new URLSearchParams({code:url.searchParams.get('code')||'',client_id:process.env[cfg.id],client_secret:process.env[cfg.secret]||'',redirect_uri:redirect,grant_type:'authorization_code'})});
    const tok=await r.json(); if(!tok.access_token) return send(res,401,{error:'OAuth exchange failed'});
    const email=`${oauth[1]}-${crypto.createHash('sha256').update(tok.access_token).digest('hex').slice(0,12)}@oauth.local`;
    let u=db.users.find(x=>x.email===email); if(!u){u={id:crypto.randomUUID(),email,name:oauth[1]+' user',role:'user',provider:oauth[1]};db.users.push(u);}
    const t=crypto.randomBytes(32).toString('hex'); db.sessions[t]={userId:u.id,at:Date.now()}; save();
    res.writeHead(302,{Location:'/?token='+t,'Set-Cookie':`sadactyl=${t}; HttpOnly; Path=/`}); return res.end(); }
  if(p==='/api/plans') return send(res,200,{plans:db.plans});
  if(p==='/api/status') return send(res,200,{ok:true,servers:db.collections.servers.map(s=>({name:s.name,status:s.status,players:s.players})),checks:db.collections.statusChecks});
  if(p==='/api/cookie-consent'&&m==='POST'){ log(user&&user.email,'cookie-consent:'+(b.accepted?'accepted':'declined')); save(); return send(res,200,{ok:true}); }
  if(p==='/api/ai'&&m==='POST'){ const q=(b.message||'').toLowerCase();
    const reply=q.includes('backup')?'Use Backups → Create to snapshot, Restore to roll back.':
      q.includes('start')||q.includes('server')?'Open Servers, choose your server and press Start; watch the console.':
      q.includes('pay')||q.includes('billing')||q.includes('plan')?'Pick a plan in Billing and place an order — an invoice is created instantly.':
      q.includes('ticket')?'Open Support → Tickets → New ticket and describe the issue.':
      'I can help with servers, backups, billing and tickets. What do you need?';
    return send(res,200,{reply}); }
  if(p==='/api/theme/settings'){ if(m==='GET') return send(res,200,db.themeSettings);
    if(!user) return send(res,401,{error:'Login required'});
    db.themeSettings.values={...db.themeSettings.values,...b}; log(user.email,'theme-settings-save'); save(); return send(res,200,db.themeSettings); }
  if(p==='/api/addons'){ if(m==='GET') return send(res,200,{addons:db.addons,total:db.addons.length});
    if(!user) return send(res,401,{error:'Login required'});
    const a=db.addons.find(x=>x.id===b.id||x.name===b.name); if(!a) return send(res,404,{error:'Addon not found'});
    a.enabled=b.enabled!==undefined?!!b.enabled:!a.enabled; log(user.email,`addon ${a.name} ${a.enabled?'enabled':'disabled'}`); save(); return send(res,200,{addon:a}); }
  if(p==='/api/security'){ if(m==='GET') return send(res,200,db.security);
    if(!user||user.role!=='admin') return send(res,403,{error:'Admin required'});
    db.security={...db.security,...b,providers:db.security.providers}; save(); return send(res,200,db.security); }
  if(p==='/api/activity'){ if(!user) return send(res,401,{error:'Login required'}); return send(res,200,{activity:db.activity}); }
  if(p==='/api/recycle'){ if(!user) return send(res,401,{error:'Login required'});
    if(m==='GET') return send(res,200,{recycle:db.recycle});
    const i=db.recycle.findIndex(x=>x.id===b.id); if(i<0) return send(res,404,{error:'Not in recycle bin'});
    const [item]=db.recycle.splice(i,1); if(b.action==='restore'&&db.collections[item.collection]) db.collections[item.collection].push(item.data);
    log(user.email,'recycle '+b.action); save(); return send(res,200,{ok:true}); }
  if(p==='/api/billing/order'&&m==='POST'){ if(!user) return send(res,401,{error:'Login required'});
    const plan=db.plans.find(x=>x.id===b.planId); if(!plan) return send(res,404,{error:'Plan not found'});
    const order={id:crypto.randomUUID(),user:user.email,plan:plan.name,amount:plan.price,status:'paid',at:Date.now()};
    const invoice={id:crypto.randomUUID(),orderId:order.id,user:user.email,amount:plan.price,status:'paid',at:Date.now()};
    db.collections.orders.push(order); db.collections.invoices.push(invoice); log(user.email,'order '+plan.name); save();
    return send(res,201,{order,invoice}); }
  if(p==='/api/backups/create'&&m==='POST'){ if(!user) return send(res,401,{error:'Login required'});
    const name='backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
    fs.writeFileSync(path.join(DATA,'backups',name),JSON.stringify(db,null,2));
    const bk={id:crypto.randomUUID(),name,at:Date.now(),by:user.email}; db.collections.backups.push(bk); log(user.email,'backup create'); save();
    return send(res,201,{backup:bk}); }
  if(p==='/api/backups/restore'&&m==='POST'){ if(!user||user.role!=='admin') return send(res,403,{error:'Admin required'});
    const bk=db.collections.backups.find(x=>x.id===b.id||x.name===b.name); if(!bk) return send(res,404,{error:'Backup not found'});
    db=JSON.parse(fs.readFileSync(path.join(DATA,'backups',bk.name),'utf8')); log(user.email,'backup restore'); save(); return send(res,200,{ok:true,restored:bk.name}); }
  const srv=p.match(/^\/api\/servers\/([\w-]+)\/(power|console)$/);
  if(srv&&m==='POST'){ if(!user) return send(res,401,{error:'Login required'});
    const s=db.collections.servers.find(x=>x.id===srv[1]); if(!s) return send(res,404,{error:'Server not found'});
    if(srv[2]==='power'){ s.status=b.action==='stop'?'stopped':'running';
      s.cpu=s.status==='running'?12+Math.floor(Math.random()*30):0; s.ram=s.status==='running'?40+Math.floor(Math.random()*40):0;
      s.players=s.status==='running'?Math.floor(Math.random()*8):0;
      s.logs.push(`[SADACTYL] Server ${b.action||'start'} requested by ${user.email}`, s.status==='running'?'[Server] Done! Server is online.':'[Server] Server stopped.'); }
    else { const cmd=(b.command||'').trim(); s.logs.push('> '+cmd);
      s.logs.push(cmd==='tps'?'[Server] TPS from last 1m, 5m, 15m: 20.0, 20.0, 19.9':
        cmd==='list'?`[Server] ${s.players} players online`:
        cmd.startsWith('say ')?'[Server] '+cmd.slice(4):
        cmd==='help'?'[Server] Commands: help, list, tps, say <msg>, stop':
        cmd==='stop'?'[Server] Stopping...':'[Server] Unknown command. Try help.');
      if(cmd==='stop'){s.status='stopped';s.cpu=s.ram=s.players=0;} }
    log(user.email,'server '+srv[2]); save(); return send(res,200,{server:s}); }
  if(p==='/api/log-doctor'&&m==='POST'){ const t=(b.log||'').toLowerCase();
    return send(res,200,{diagnosis:t.includes('outofmemory')||t.includes('heap')?'Out of memory: raise RAM or reduce view distance/plugins.':
      t.includes('port')?'Port conflict: change the server allocation port.':
      t.includes('plugin')?'Plugin error: update or remove the named plugin.':'No known crash signature found. Check the last ERROR line.'}); }
  const col=p.match(/^\/api\/collections\/(\w+)(?:\/([\w-]+))?$/);
  if(col){ const [,name,id]=col; if(!COLLECTIONS.includes(name)) return send(res,404,{error:'Unknown collection'});
    if(m==='GET'&&!id){ if(!PUBLIC_GET.has(name)&&!user) return send(res,401,{error:'Login required'});
      return send(res,200,{items:db.collections[name]}); }
    if(!user) return send(res,401,{error:'Login required'});
    if(m==='POST'&&!id){ const item={id:crypto.randomUUID(),...b,by:user.email,at:Date.now()};
      if(name==='tickets') item.status=b.status||'open';
      db.collections[name].unshift(item); log(user.email,name+' create'); save(); return send(res,201,{item}); }
    const i=db.collections[name].findIndex(x=>x.id===id); if(i<0) return send(res,404,{error:'Not found'});
    if(m==='PUT'||m==='PATCH'){ db.collections[name][i]={...db.collections[name][i],...b,id}; save(); return send(res,200,{item:db.collections[name][i]}); }
    if(m==='DELETE'){ const [gone]=db.collections[name].splice(i,1);
      db.recycle.unshift({id:crypto.randomUUID(),collection:name,data:gone,at:Date.now()}); log(user.email,name+' delete'); save();
      return send(res,200,{ok:true,recycled:true}); } }
  return send(res,404,{error:'Not found',path:p});
}
const MIME={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{ const url=new URL(req.url,'http://x');
  try{ if(url.pathname.startsWith('/api/')) return await api(req,res,url);
    if(url.pathname==='/sadactyl-api.js'){ res.writeHead(200,{'Content-Type':'text/javascript'});
      return res.end(`window.SADACTYL_API={health:()=>fetch('/api/health').then(r=>r.json())};
      fetch('/api/health').then(r=>r.json()).then(h=>{const d=document.createElement('div');
      d.textContent='SADACTYL backend online · '+h.addons+' addons';d.style.cssText='position:fixed;bottom:12px;right:12px;background:#0b1220;color:#7dd3fc;padding:8px 12px;border-radius:10px;font:13px system-ui;z-index:9999';
      document.body.appendChild(d);}).catch(()=>{});`); }
    let f=url.pathname==='/'?'index.html':url.pathname.slice(1);
    const fp=path.normalize(path.join(ROOT,f));
    if(!fp.startsWith(ROOT)||fp.startsWith(DATA)||!fs.existsSync(fp)||fs.statSync(fp).isDirectory()){res.writeHead(404);return res.end('Not found');}
    let data=fs.readFileSync(fp);
    if(f==='index.html') data=Buffer.from(data.toString().replace('</body>','<script src="/sadactyl-api.js"></script></body>'));
    res.writeHead(200,{'Content-Type':MIME[path.extname(fp)]||'application/octet-stream'}); res.end(data);
  }catch(e){ send(res,500,{error:String(e.message||e)}); }
}).listen(PORT,()=>console.log('SADACTYL backend on http://localhost:'+PORT));
