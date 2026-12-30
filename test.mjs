import {io} from 'socket.io-client'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const root=process.argv[2]||'http://127.0.0.1:18741',id=randomUUID(),N=Number(process.argv[3]||8)
const people=Array.from({length:N},(_,i)=>({name:'Prueba '+(i+1),id,key:randomUUID()}))
let clients=[],leaked=false
async function connect(i){
 const s=io(root,{transports:['websocket'],forceNew:true,reconnection:false,timeout:7000})
 clients[i]=s
 s.onAny((event,...data)=>{
 const raw=JSON.stringify(data)
 if(raw.includes('secret')||raw.includes('recipient')||people.some(x=>raw.includes(x.key)))leaked=true
 })
 await Promise.race([once(s,'connect'),once(s,'connect_error').then(([e])=>{throw e})])
 return s
}
const req=(i,op,extras={})=>clients[i].timeout(7000).emitWithAck('room',{op,...people[i],...extras})
const all=fn=>Promise.all(people.map((_,i)=>fn(i)))
const timeout=(ms)=>new Promise((_,reject)=>setTimeout(()=>reject(Error('time out')),ms).unref())
try{
 await all(connect)
 assert.equal((await req(0,'create')).me,0)
 const joined=await all(i=>i?req(i,'join'):null)
 assert.equal(joined.filter(x=>x&&x.me>0).length,N-1)
 assert.equal((await req(1,'start',{slot:N})).status,403)
 const latest=await req(0,'sync')
 assert.equal(latest.players.length,N)
 assert.equal((await req(0,'start',{slot:N,rev:latest.rev})).started,true)
 assert.ok((await req(0,'join',{key:randomUUID(),name:'Tarde'})).error)
 let times=[]
 for(let i=0;i<10;i++){
 const pose=[i%7,1,.22,0,0,0,0,.125,0,1,0,0,2,0,0,0,0]
 const listener=once(clients[1],'motion')
 const start=performance.now()
 clients[0].emit('move',pose)
 const [,delta]=await Promise.race([listener,timeout(3000)])
 assert.deepEqual(delta[0][1],pose)
 times.push(Math.round(performance.now()-start))
 }
 console.log('Transporte',clients[0].io.engine.transport.name,'ms',times.sort((a,b)=>a-b).join(' '))
 const draws=await all(i=>req(i,'draw',{slot:i}))
 assert.ok(draws.every(d=>!d.error&&!d.secret))
 const names=await all(async i=>(await req(i,'open')).secret)
 assert.equal(new Set(names).size,N)
 assert.ok(names.every((s,i)=>s&&s!==people[i].name))
 await req(0,'draw',{slot:1})
 assert.equal((await req(0,'open')).secret,names[0])
 assert.equal(leaked,false)
 console.log('OK',N,'participantes, control del anfitrión y reparto privado único')
 clients.forEach(c=>c.close())
 if(process.argv.includes('--pause')){
  console.log('Esperando reinicio')
  await new Promise(resolve=>setTimeout(resolve,24000))
 }
 await connect(0)
 assert.equal((await req(0,'open')).secret,names[0])
 console.log('OK recuperación')
}finally{clients.forEach(c=>c.close())}
