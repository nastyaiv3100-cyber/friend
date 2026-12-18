// Правила комнаты. Эта же копия лежит внутри public/index.html (для демо) — меняйте в обоих местах.
export const venues=['Мясо и угли','Скоро буду','Мята и дым (или Синдикат)','Малевич','Устынь','Гербергъ','Деревенский расколбас','Лаунж-бар Ребро и Крыло','Барин и Бараш','Рюмочная на Патриарших','Арт-кафе Есенин','Табаго','Цзинь','Bits']
export function step(s,q,now,solo){
 const AWAY=3e4,GONE=9e4,STALE=6e5
 if(s.format!==4){s.format=4;s.phase='wait';s.p={};delete s.result;delete s.host;delete s.force}
 let {id,a,i,v}=q,err='',p=s.p
 const age=k=>solo?0:now-p[k].t,keys=()=>Object.keys(p),me=()=>keys().find(k=>p[k].id===id),
 live=()=>{let l=keys().filter(k=>age(k)<GONE);return l.length?l:keys()},
 host=()=>{if(!(s.host in p)||age(s.host)>=GONE)s.host=live().sort((x,y)=>p[x].t0-p[y].t0)[0];return s.host}
 if(!solo&&keys().length){
  if(s.phase==='wait'){for(let k in p)if(age(k)>STALE)delete p[k]}
  else if(keys().every(k=>age(k)>STALE)){s.phase='wait';s.p=p={};delete s.result;delete s.force}
 }
 if(a==='join'){
  if(!(Number.isInteger(i)&&i>=0&&i<=5))err='Нет такого места'
  else if(p[i]&&p[i].id===id){}
  else if(p[i]){
   if(age(i)>AWAY){let w=me();if(w!==undefined&&s.phase==='wait')delete p[w];p[i]={...p[i],id,t:now}}
   else err='Место уже занято'
  }
  else if(s.phase!=='wait')err='Игра уже началась'
  else{delete p[me()];p[i]={id,t0:now,t:now}}
 }
 let m=me()
 if(m!==undefined){
  if(age(m)>8000&&q.bg!==1)p[m].t=now
  if(a==='leave'&&s.phase==='wait')delete p[m]
  if(a==='typing')p[m].ty=now
  if(a==='say'&&typeof q.x==='string'&&typeof q.cid==='string'&&q.cid.length<=24&&q.cid!==p[m].lc){
   let x=q.x.replace(/\s+/g,' ').trim().slice(0,200)
   if(!x)err='Пустое сообщение'
   else if(!solo&&now-(p[m].ct||0)<700)err='Не так быстро'
   else{s.seq=(s.seq|0)+1;(s.chat??=[]).push({n:s.seq,i:m,t:now,x});if(s.chat.length>50)s.chat.splice(0,s.chat.length-50);p[m].ct=now;p[m].lc=q.cid;p[m].ty=0}
  }
  if(a==='places'&&m===host()&&s.phase==='wait'&&Array.isArray(q.list)&&q.list.length<=150&&q.list.every(x=>typeof x==='string'&&x.length<=160))
   s.places=[...new Set(q.list.map(x=>x.trim()).filter(Boolean))]
  if(a==='start'&&m===host()&&s.phase==='wait'){
   if(keys().length<4||keys().join()!==q.group)err='Состав изменился. Проверь, кто в сборе'
   else{s.phase='vote';s.round=now;delete s.force}
  }
  if(a==='vote'&&s.phase==='vote'&&q.round===s.round&&!p[m].v&&['out','home'].includes(v))p[m].v=v
  if(a==='skip'&&s.phase==='vote'&&q.round===s.round&&m===host()&&keys().filter(k=>p[k].v).length>=2)s.force=1
  if(a==='again'&&s.phase==='done'&&m===host()&&s.result.home===s.result.out){
   s.phase='vote';s.round=now;delete s.result;delete s.force;for(let k in p)delete p[k].v
  }
  if(a==='reset'&&m===host()){s.phase='wait';delete s.result;delete s.force;for(let k in p){delete p[k].v;p[k].t=now}}
 }
 if(s.phase==='vote'){
  let n=keys().filter(k=>p[k].v).length
  if(n&&(n===keys().length||s.force||n>=2&&!live().some(k=>!p[k].v))){
   let voted=keys().filter(k=>p[k].v),out=voted.filter(k=>p[k].v==='out').length,home=voted.length-out
   s.result={home,out}
   if(out>home){
    let list=s.places?.length?s.places:venues,n2=Math.floor(Math.random()*list.length),place=list[n2],route=venues.indexOf(place)
    Object.assign(s.result,{place,route:route<0?n2%venues.length:route,depart:now+3000})
   }
   s.phase='done';delete s.force
  }
 }
 if(!keys().length&&s.chat?.length)s.chat=[]
 let since=Number.isInteger(q.since)?q.since:0
 return {seq:s.seq|0,chat:m===undefined?[]:(s.chat||[]).filter(c=>c.n>since),typing:m===undefined?[]:keys().filter(k=>k!==m&&(p[k].ty||0)>now-3500),clock:now,round:s.round,places:m===undefined?[]:s.places?.length?s.places:venues,members:keys(),away:solo?[]:keys().filter(k=>age(k)>AWAY),me:me(),host:host(),phase:s.phase,result:s.result,voted:keys().filter(k=>p[k].v),err}
}
