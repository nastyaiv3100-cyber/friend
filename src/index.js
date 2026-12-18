import {DurableObject} from 'cloudflare:workers'
import {step} from './step.js'

// Одна комната = один Durable Object (его имя — код из ссылки). Запросы к комнате идут по очереди.
export class Room extends DurableObject{
  async play(q){
    this.s??=(await this.ctx.storage.get('s'))||{phase:'wait',p:{}}
    const before=JSON.stringify(this.s),out=step(this.s,q,Date.now())
    if(JSON.stringify(this.s)!==before){
      await this.ctx.storage.put('s',this.s)
      await this.ctx.storage.setAlarm(Date.now()+864e5) // комната без движения сутки — удаляется
    }
    return out
  }
  async alarm(){this.s=undefined;await this.ctx.storage.deleteAll()}
}

const ACTIONS=['poll','join','leave','places','start','vote','skip','again','reset','say','typing']
export default{
  async fetch(req,env){
    if(new URL(req.url).pathname!=='/api'||req.method!=='POST')return new Response('Not found',{status:404})
    const text=await req.text()
    if(text.length>40000)return new Response('Too large',{status:413})
    let q;try{q=JSON.parse(text)}catch{return new Response('Bad request',{status:400})}
    if(!q||typeof q.room!=='string'||!/^[a-f0-9]{32}$/.test(q.room)||typeof q.id!=='string'||!/^[\w-]{1,64}$/.test(q.id)||!ACTIONS.includes(q.a))
      return new Response('Bad request',{status:400})
    const out=await env.ROOM.get(env.ROOM.idFromName(q.room)).play(q)
    return Response.json(out,{headers:{'cache-control':'no-store'}})
  }
}
