import {createServer} from 'node:http'
import {readFileSync,mkdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {createHash,randomInt} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {Server} from 'socket.io'

process.umask(0o077)
const dir=process.env.DATA_DIR||'./data'
mkdirSync(dir,{recursive:true})
const db=new DatabaseSync(dir+'/navidad.sqlite')
db.exec('PRAGMA journal_mode=WAL; PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY, data TEXT NOT NULL, expires INTEGER NOT NULL)')
const find=db.prepare('SELECT data,expires FROM rooms WHERE id=? AND expires>?')
const persist=db.prepare('INSERT INTO rooms(id,data,expires) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data')
const purge=db.prepare('DELETE FROM rooms WHERE expires<=?')
const rooms=new Map(),quotas=new Map()
const hash=k=>createHash('sha256').update(k).digest('hex')
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v)
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})}
const html=readFileSync('public/index.html'),packed=gzipSync(html)
const app=createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/health'){res.writeHead(200,{'content-type':'text/plain'});return res.end('ok')}
 if(!['/','/juego','/juego.html','/index.html'].includes(path)){res.writeHead(404);return res.end()}
 const compressed=/\bgzip\b/.test(req.headers['accept-encoding']||'')
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','Vary':'Accept-Encoding',
 'Content-Security-Policy':"default-src 'self'; connect-src 'self' wss: ws:; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src 'self' data: blob:; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
 'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()',
 ...(compressed?{'Content-Encoding':'gzip'}:{})})
 res.end(compressed?packed:html)
})
const io=new Server(app,{serveClient:false,maxHttpBufferSize:8192,pingInterval:12000,pingTimeout:16000,allowRequest:(req,next)=>{
 const origin=req.headers.origin
 try{next(null,!origin||new URL(origin).host===req.headers.host)}catch{next('Origen no válido',false)}
}})
function budget(ip){
 const slot=quotas.get(ip)||{until:Date.now()+3600000,n:0}
 if(slot.until<Date.now()){slot.n=0;slot.until=Date.now()+3600000}
 quotas.set(ip,slot)
 return ++slot.n<=50
}
function read(id){
 const current=rooms.get(id)
 if(current?.expires>Date.now())return current
 const row=find.get(id,Date.now())
 if(!row)return
 const room={id,expires:row.expires,...JSON.parse(row.data),clients:new Set(),poses:new Map(),dirty:new Set()}
 rooms.set(id,room)
 return room
}
function save(r){
 const {players,started,rev}=r
 persist.run(r.id,JSON.stringify({players,started,rev}),r.expires)
}
function snapshot(r,key){
 return {me:r.players.findIndex(p=>p.key===key),rev:r.rev,started:r.started,players:r.players.map(p=>({name:p.name,drawn:p.recipient!==undefined,pose:r.poses.get(p.key)||null}))}
}
function detach(s){
 const {r,key}=s.data
 if(!r)return
 r.clients.delete(s)
 if(![...r.clients].some(c=>c.data.key===key)){
  r.poses.delete(key);r.dirty.add(key)
 }
 if(r.clients.size===0)rooms.delete(r.id)
 s.data={}
}
function sendRoster(r){
 for(const s of r.clients){
  const msg=snapshot(r,s.data.key)
  if(msg.me<0){s.emit('gone');detach(s)}else s.emit('roster',msg)
 }
}
function choose(players,me,slot){
 const givers=players.map((_,i)=>i).filter(i=>i!==me&&players[i].recipient===undefined)
 givers.unshift(me)
 const cards=players.map((_,i)=>i).filter(i=>!players.some(p=>p.recipient===i))
 for(;;){
  for(let j=cards.length-1;j>0;j--){let k=randomInt(j+1);[cards[j],cards[k]]=[cards[k],cards[j]]}
  if(givers.every((g,j)=>g!==cards[(j+slot)%cards.length]))return cards[slot%cards.length]
 }
}
function command(s,body){
 if(!body||!uuid(body.id)||!uuid(body.key))fail('Enlace incompleto.')
 const {id,op,slot,remove}=body,key=hash(body.key)
 if(!['create','join','sync','start','remove','draw','open'].includes(op))fail('Acción desconocida.')
 const name=typeof body.name==='string'?body.name.trim().normalize('NFC').replace(/\s+/g,' '):''
 if(['join','create'].includes(op)&&(!name||name.length>24||/[\u0000-\u001f<>]/.test(name)))fail('Escribe un nombre de hasta 24 caracteres.')
 let r=read(id)
 if(!r&&op==='create'){
  if(!budget(s.handshake.headers['x-forwarded-for']?.split(',').at(-1).trim()||s.handshake.address))fail('Demasiadas salas nuevas. Inténtalo más tarde.',429)
  r={id,players:[{name,key}],started:false,rev:1,expires:Date.now()+14*86400000,clients:new Set(),poses:new Map(),dirty:new Set()}
  save(r);rooms.set(id,r)
 }
 if(!r)fail('Esta sala no existe o venció. Pide otro enlace.',404)
 let players=r.players.map(p=>({...p})),me=players.findIndex(p=>p.key===key),started=r.started,changed=false
 if(op==='join'&&me<0){
  if(started)fail('El sorteo ya empezó. Si ya entraste, usa el mismo navegador.')
  if(players.length>=40)fail('La sala está llena.')
  if(players.some(p=>p.name.toLowerCase()===name.toLowerCase()))fail('Ese nombre ya está en la sala. Usa un apodo distinto.')
  me=players.length;players.push({name,key});changed=true
 }
 if(me<0){if(!r.clients.size)rooms.delete(id);fail('Ingresa tu nombre para entrar a la sala.',403)}
 if(['start','remove'].includes(op)&&me!==0)fail('Solo quien creó la sala puede hacerlo.',403)
 if(op==='start'&&!started){
  if(players.length<2||slot!==players.length||(body.rev!=null&&body.rev!==r.rev))fail('Revisa la lista antes de iniciar el sorteo.')
  started=true;changed=true
 }
 if(op==='remove'){
  if(started||!Number.isInteger(remove)||remove<=0||players[remove]?.name!==name)fail('Ya no puedes quitar ese participante.')
  players.splice(remove,1);changed=true
 }
 if(op==='draw'&&players[me].recipient===undefined){
  if(!started||!Number.isInteger(slot)||slot<0||slot>=players.length)fail('Espera a que empiece el sorteo.')
  players[me].recipient=choose(players,me,slot);changed=true
 }
 if(changed){
  const next={...r,players,started,rev:r.rev+1}
  save(next);Object.assign(r,next)
 }
 if(s.data.r!==r||s.data.key!==key){detach(s);rooms.set(id,r);s.data={r,key};r.clients.add(s)}
 const own=players[me].recipient
 const result=snapshot(r,key)
 if(changed)sendRoster(r)
 if(op==='open'&&own!==undefined)result.secret=players[own].name
 return result
}
const bounds=[23,14,7,5,5,5,3,1.6,1,2,4,3,3,1000000,500,23,14]
function validPose(a){return Array.isArray(a)&&a.length===bounds.length&&a.every((v,i)=>Number.isFinite(v)&&Math.abs(v)<=bounds[i]&&(i<3||i>14||v>=0&&(i===7||Number.isInteger(v))))}
io.on('connection',s=>{
 let windowStart=Date.now(),actions=0,frames=0
 function limits(){if(Date.now()-windowStart>=1000){windowStart=Date.now();actions=frames=0}}
 s.on('room',(body,ack)=>{
  if(typeof ack!=='function')return
  limits()
  if(++actions>16)return ack({status:429,error:'Espera un momento.'})
  try{ack(command(s,body))}catch(e){if(!e.status)console.error('Error de sala',e.code||'interno');ack({status:e.status||500,error:e.status?e.message:'No se pudo actualizar la sala.'})}
 })
 s.on('move',a=>{
  limits()
  const {r,key}=s.data
  if(++frames>45||!r||r.expires<=Date.now()||!validPose(a))return
  r.poses.set(key,a);r.dirty.add(key)
 })
 s.on('disconnect',()=>detach(s))
})
// Batch only changed poses. No movement is written to SQLite.
setInterval(()=>{
 for(const r of rooms.values()){
  if(!r.dirty.size)continue
  const delta=[]
  r.players.forEach((p,i)=>{if(r.dirty.has(p.key))delta.push([i,r.poses.get(p.key)||null])})
  r.dirty.clear()
  if(delta.length)for(const c of r.clients)c.emit('motion',r.rev,delta)
 }
},40).unref()
function cleanup(){
 let now=Date.now()
 for(const [id,r] of rooms)if(r.expires<=now){for(const s of r.clients){s.emit('gone');detach(s)}rooms.delete(id)}
 for(const [ip,v] of quotas)if(v.until<=now)quotas.delete(ip)
 purge.run(now)
}
cleanup();setInterval(cleanup,60000).unref()
app.listen(Number(process.env.PORT||3000),process.env.HOST||'0.0.0.0',()=>console.log('Sala disponible en el puerto',app.address().port))
function stop(){io.close(()=>{db.close();process.exit(0)})}
process.once('SIGTERM',stop);process.once('SIGINT',stop)
