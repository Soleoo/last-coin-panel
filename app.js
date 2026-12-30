// Painel do Last Coin no celular. Conversa com o jogo por um canal; quem decide tudo e o jogo.
const D=await (await fetch('dados.json')).json()
const $=s=>document.querySelector(s), tela=$('#tela')
const VALE=/^#?([cv])([A-Za-z0-9]{22})$/
const guardado=()=>{try{const a=localStorage.lc;if(a)return a}catch{}return(document.cookie.match(/(?:^|; )lc=([^;]+)/)||[])[1]||''}
const guardar=c=>{try{c?localStorage.lc=c:localStorage.removeItem('lc')}catch{}document.cookie='lc='+c+';path='+location.pathname+';max-age='+(c?31536000:0)+';samesite=strict;secure'}
let codigo=VALE.test(location.hash)?location.hash.slice(1):VALE.test(guardado())?guardado():''
let vigia=codigo[0]==='v'
if(codigo&&!vigia)guardar(codigo)
// o endereco fica com o codigo: assim o icone da tela de inicio do iPhone abre ja ligado
if(codigo&&location.hash.slice(1)!==codigo)history.replaceState(null,'','#'+codigo)
addEventListener('hashchange',()=>{if(VALE.test(location.hash)&&location.hash.slice(1)!==codigo)location.reload()})

let L=(navigator.language||'').startsWith('pt')?0:1
const F={
 procura:['PROCURANDO O JOGO','LOOKING FOR THE GAME'],ligado:['LIGADO AO JOGO','CONNECTED'],semnet:['SEM INTERNET','NO INTERNET'],
 abra:['Abra o Last Coin no computador. Este painel acende sozinho.','Open Last Coin on your PC. This panel lights up by itself.'],
 sem:['FALTA O CÓDIGO','NO CODE YET'],comoSem:['No jogo, clique no desenho do celular, no alto da tela, e aponte a câmera para o código.','In the game, click the phone at the top of the screen and point your camera at the code.'],
 acabou:['ESTE CÓDIGO NÃO VALE MAIS','THIS CODE NO LONGER WORKS'],
 colecao:['COLEÇÃO','COLLECTION'],partidas:['PARTIDAS','MATCHES'],missoes:['MISSÕES','MISSIONS'],luta:['LUTA','MATCH'],
 skins:['SKINS','SKINS'],original:['ORIGINAL','ORIGINAL'],usando:['USANDO','ON'],usar:['USAR','USE'],loja:['NA LOJA','IN SHOP'],oficina:['NA OFICINA','WORKSHOP'],
 fichas:['fichas','coins'],tiq:['tíquetes','tickets'],nivel:['nível','level'],
 nao:['Agora não dá: saia da partida, da fila ou da sala para trocar.','Not now: leave the match, queue or room to change.'],mudou:['Trocado no jogo','Changed in the game'],
 vitorias:['VITÓRIAS','WINS'],venceu:['VITÓRIA','VICTORY'],perdeu:['DERROTA','DEFEAT'],nenhuma:['Suas partidas aparecem aqui depois da primeira.','Your matches show up here after the first one.'],
 feito:['PEGO','CLAIMED'],pegue:['PEGUE NO JOGO','CLAIM IN GAME'],
 fora:['Nenhuma partida agora. O mapa aparece quando a luta começar.','No match right now. The map shows up when the fight starts.'],
 carrega:['A luta está começando...','The match is starting...'],
 toque:['Toque no mapa para marcar o lugar para o time.','Tap the map to mark a spot for the team.'],
 atencao:['ATENÇÃO','LOOK HERE'],perigo:['PERIGO','DANGER'],sumiu:['SUMIU','MISSING'],marcado:['Marcado','Marked'],
 seguranca:['SALA DE SEGURANÇA','SECURITY ROOM'],explica:['Você vigia as câmeras do time e avisa do perigo.','You watch the team cameras and call out danger.'],
 ranque:['Em ranqueada a sala de segurança fica fechada.','The security room is closed in ranked matches.'],
 cam:['CÂMERA','CAMERA'],viu:['RIVAL AQUI','ENEMY HERE'],quieto:['TUDO QUIETO','ALL QUIET'],foraar:['FORA DO AR','OFFLINE']}
const t=k=>F[k][L], N=x=>x[L]

// ---------- a linha ----------
let ws,ref=0,vivo=0,eu=null,luta=null,mapa=null,aba='colecao',ver='',tipo=0,tentativa=0,morto=false,escondido=0
const canal=()=>'realtime:lc-'+codigo.slice(1)
const manda=d=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify({topic:canal(),event:'broadcast',payload:{type:'broadcast',event:'fone',payload:d},ref:String(++ref),join_ref:'1'}))}
function liga(){
 if(!codigo||morto||(ws&&ws.readyState<2))return
 ref=1
 const s=ws=new WebSocket(`wss://${D.servidor.casa}/realtime/v1/websocket?apikey=${D.servidor.chave}&vsn=1.0.0`)
 s.onopen=()=>{tentativa=0;s.send(JSON.stringify({topic:canal(),event:'phx_join',payload:{config:{broadcast:{self:false,ack:false},presence:{key:''},postgres_changes:[],private:false}},ref:'1',join_ref:'1'}))}
 s.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.event==='phx_reply'&&m.ref==='1')manda({o:'ola'})
  if(m.event==='broadcast'&&m.payload&&m.payload.event==='jogo'&&m.payload.payload)chegou(m.payload.payload)}
 s.onclose=()=>{if(ws===s){ws=null;sinal();setTimeout(liga,Math.min(15000,1000*2**tentativa++))}}
}
setInterval(()=>{
 if(ws&&ws.readyState===1&&!document.hidden){ws.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(++ref)}));manda({o:'aqui'});if(Date.now()-vivo>12000)manda({o:'ola'})}
 if(eu&&Date.now()-vivo>45000){eu=luta=null;desenha()}
},10000)
document.addEventListener('visibilitychange',()=>{if(document.hidden)escondido=Date.now();else{tentativa=0;if(ws&&Date.now()-escondido>20000)ws.close();liga();manda({o:'ola'});acorda()}})
addEventListener('online',liga)

function chegou(m){
 vivo=Date.now()
 if(m.o==='tchau'){morto=true;eu=luta=null;if(!vigia)guardar('');ws&&ws.close();desenha();return}
 if(m.o==='acordei'){manda({o:'ola'});return}
 if(m.o==='nao'){avisa(t('nao'));return}
 if(m.o==='mapa'){const i=new Image;i.onload=()=>{mapa=i;pinta()};if(/^[A-Za-z0-9+/=]+$/.test(m.png))i.src='data:image/png;base64,'+m.png;return}
 if(m.o==='eu'){
  const antes=eu;eu=m;L=m.lingua==='en'?1:0;document.documentElement.lang=L?'en':'pt-BR'
  if(!m.luta)luta=null
  if(!antes||antes.campeao!==m.campeao)ver=m.campeao||ver
  if(antes&&antes.luta!==m.luta||!antes&&m.luta){if(!vigia)aba=m.luta?'luta':aba==='luta'?'colecao':aba;acorda()}
  if(!m.luta)mapa=null
  desenha();return}
 if(m.o==='luta'){const nova=!luta||luta.modo!==m.modo||(luta.cam||[]).length!==(m.cam||[]).length||luta.al.length!==m.al.length;luta=m;if(!eu)return;if(vigia||aba==='luta'){nova||!$('#mapa')?desenha():atualiza()}}
}
// a tela do celular nao apaga no meio da luta
let vela;async function acorda(){try{if(eu&&eu.luta&&!document.hidden){if(!vela||vela.released)vela=await navigator.wakeLock.request('screen')}else if(vela){vela.release();vela=null}}catch{}}

// ---------- desenho ----------
function el(tag,at={},...f){const e=document.createElement(tag);for(const k in at){const v=at[k];if(v==null||v===false)continue;if(k==='on')e.addEventListener('click',v);else if(k==='css')for(const c in v)e.style.setProperty(c,v[c]);else e.setAttribute(k,v===true?'':v)}for(const x of f.flat())if(x!=null&&x!==false)e.append(x);return e}
const img=(p,alt='',px=true)=>el('img',{src:'img/'+p+'.webp',alt,class:px?'px':null,loading:'lazy'})
const nome=id=>D.skins[id]?N(D.skins[id].n):D.campeoes[id]?N(D.campeoes[id].n):''
const base=id=>D.skins[id]?D.skins[id].de:D.campeoes[id]?id:'zero'
const cara=(pasta,id)=>img(pasta+'/'+(D.skins[id]||D.campeoes[id]?id:'zero'),nome(id))
const mil=n=>Number(n||0).toLocaleString(L?'en-US':'pt-BR')
let calar;function avisa(s){const a=$('#aviso');a.textContent=s;a.hidden=false;clearTimeout(calar);calar=setTimeout(()=>a.hidden=true,2600)}
function sinal(){const s=$('#sinal');s.className=eu?'on':'';s.textContent=!codigo||morto?'':!navigator.onLine?t('semnet'):eu?t('ligado'):t('procura')}
const espera=(a,b)=>el('section',{class:'espera'},el('div',{class:'ficha'}),el('h1',{},a),el('p',{},b))

function desenha(){
 sinal()
 const nav=$('#painel');nav.hidden=!eu||vigia
 const rola=$('.fila')?.scrollLeft
 tela.replaceChildren()
 if(morto)return tela.append(espera(t('acabou'),t('comoSem')))
 if(!codigo)return tela.append(espera(t('sem'),t('comoSem')))
 if(!eu)return tela.append(espera(t('procura'),t('abra')))
 if(vigia)return tela.append(...sala())
 nav.replaceChildren(...[['colecao','ambar'],['partidas','rosa'],['missoes','roxo'],['luta','verde']].map(([k,c])=>el('button',{class:c,'aria-current':aba===k?'page':null,on:()=>{aba=k;desenha();scrollTo(0,0)}},el('i'),el('span',{},t(k)))))
 tela.append(...{colecao,partidas,missoes,luta:segunda}[aba]())
 if(rola&&$('.fila'))$('.fila').scrollLeft=rola
}

function colecao(){
 const id=D.campeoes[ver]?ver:'zero',veste=eu.usando[id]&&eu.skins.includes(eu.usando[id])?eu.usando[id]:id,arma=eu.empunha[id]||''
 const pede=(o,s)=>{if(!eu.troca)return avisa(t('nao'));manda({o,id,s});avisa(t('mudou'))}
 const peca=(im,n,tem,on,preco,acao)=>el('button',{class:'peca'+(on?' on':''),disabled:!tem,on:acao},im,el('div',{class:'d'},el('b',{},n),el('span',{class:'m e'},on?t('usando'):tem?t('usar'):preco)))
 return [el('section',{class:'caixa eu'},cara('retrato',D.skins[veste]?veste:id),el('div',{},el('h1',{},nome(id)),el('p',{class:'m fraco'},N(D.campeoes[id].p)),
   el('div',{class:'m bolso'},el('span',{},el('b',{},mil(eu.fichas)),' '+t('fichas')),el('span',{},el('b',{},mil(eu.tiquetes)),' '+t('tiq')),el('span',{},t('nivel')+' ',el('b',{},String(eu.nivel)))))),
  el('section',{class:'gente'},D.ordem.map(k=>el('button',{'aria-pressed':String(k===id),'aria-label':nome(k),on:()=>{ver=k;if(eu.troca)manda({o:'campeao',id:k});desenha()}},cara('retrato',k)))),
  el('section',{},el('h2',{},t('skins')),el('div',{class:'fila'},peca(img('retrato/'+id),t('original'),true,veste===id,'',()=>pede('veste',id)),
   Object.keys(D.skins).filter(k=>D.skins[k].de===id).map(k=>peca(img('capa/'+k,'',false),nome(k),eu.skins.includes(k),veste===k,t('loja'),()=>pede('veste',k))))),
  el('section',{},el('h2',{},N(D.campeoes[id].a)),el('div',{class:'fila armas'},peca(img('retrato/'+id),t('original'),true,!arma,'',()=>pede('arma','')),
   D.acab.map(a=>peca(img('capa/acab_'+a.id),N(a.n),eu.armas.includes(id+':'+a.id),arma===a.id,t('oficina'),()=>pede('arma',a.id)))))]
}
const relogio=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
function partidas(){
 if(!eu.partidas.length)return [el('section',{class:'caixa'},el('p',{},t('nenhuma')))]
 return [el('section',{class:'caixa eu'},el('div',{class:'placar',css:{'grid-template-columns':'1fr',color:'var(--ouro)'}},String(eu.vitorias)),el('div',{},el('h2',{},t(eu.vitorias===1?'venceu':'vitorias')),el('p',{class:'m',css:{color:/^#[0-9A-Fa-f]{6}$/.test(eu.ranque.cor)?eu.ranque.cor:'#fff'}},eu.ranque.nome+'  '+eu.ranque.pontos))),
  el('section',{},eu.partidas.map(x=>el('div',{class:'nota'+(x.venceu?' v':'')},cara('retrato',base(x.id)),el('div',{},el('h3',{},x.venceu?t('venceu'):t('perdeu')),el('small',{},x.modo+(x.s?'  '+relogio(x.s):'')),el('small',{},x.q?new Date(x.q*1000).toLocaleDateString(L?'en-US':'pt-BR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'')),el('div',{class:'n'},x.k.join('/'),x.r?el('small',{},(x.r>0?'+':'')+x.r):null))))]
}
function missoes(){
 return [el('section',{class:'caixa'},eu.missoes.map(([n,a,b,pego])=>el('div',{class:'missao'},el('div',{},el('b',{},n),el('span',{class:'m fraco'},pego?t('feito'):a>=b?t('pegue'):a+'/'+b)),el('div',{class:'barra'+(a>=b?' ok':'')},el('i',{css:{width:Math.min(100,100*a/b)+'%'}})))))]
}

// ---------- segunda tela e sala de seguranca ----------
const TIPOS=[[0,'atencao','#ffc93c'],[1,'perigo','#ff5a4a'],[4,'sumiu','#c98bff']]
const pode=()=>eu.pode&&luta&&luta.cam
function mapaCaixa(){
 return el('div',{id:'mapa',on:e=>{if(!pode())return;const r=e.currentTarget.getBoundingClientRect();manda({o:'marca',x:(e.clientX-r.left)/r.width,z:(e.clientY-r.top)/r.height,t:tipo});avisa(t('marcado'));navigator.vibrate&&navigator.vibrate(15)}},el('canvas'),el('canvas'))
}
const tipos=()=>pode()?[el('div',{class:'tipos'},TIPOS.map(([n,k,c])=>el('button',{'aria-pressed':String(tipo===n),css:{'--c':c},on:()=>{tipo=n;desenha()}},t(k)))),el('p',{class:'fraco'},t('toque'))]:[]
const placar=()=>el('div',{class:'caixa placar'},el('b',{class:'a'}),el('span'),el('b',{class:'b'}))
function segunda(){
 if(!luta||!luta.eu)return [el('section',{class:'caixa'},el('p',{},t(eu.luta?'carrega':'fora')))]
 setTimeout(atualiza)
 return [el('div',{class:'luta'},el('div',{},placar(),mapaCaixa(),...tipos()),el('div',{},
  el('section',{class:'caixa'},el('div',{class:'habs'},['Q','E','F','R'].map((k,i)=>el('div',{class:'hab'},el('i',{css:{'background-image':`url(img/hab/${base(luta.eu.id)}.webp)`,'background-position':i*33.333+'% 0'}}),el('u',{},k),el('b',{hidden:true})))),el('div',{class:'itens'})),
  el('section',{class:'caixa time'})))]
}
function sala(){
 if(!luta)return [el('section',{class:'caixa'},el('h1',{},t('seguranca')),el('p',{},t('explica'))),el('section',{class:'caixa'},el('p',{},t(!eu.luta?'fora':eu.pode?'carrega':'ranque')))]
 setTimeout(atualiza)
 return [el('div',{class:'luta'},el('div',{},el('h1',{},t('seguranca')),placar(),mapaCaixa(),...tipos()),el('div',{},el('section',{class:'cams'}),el('section',{class:'caixa time'})))]
}
function atualiza(){
 const p=$('.placar');if(!p||!luta)return
 p.children[0].textContent=luta.p[0];p.children[1].textContent=relogio(luta.t);p.children[2].textContent=luta.p[1]
 document.querySelectorAll('.hab').forEach((h,i)=>{const [f,,x]=luta.eu.hab[i],b=h.querySelector('b');h.classList.toggle('x',f>0||!!x);b.hidden=!(f>0);b.textContent=Math.ceil(f)})
 const it=$('.itens');if(it&&it.dataset.v!==String(luta.eu.itens)){it.dataset.v=String(luta.eu.itens);it.replaceChildren(...luta.eu.itens.map(k=>el('i',{class:'px',css:{'background-image':'url(img/itens.webp)','background-position':D.itens.indexOf(k)/(D.itens.length-1)*100+'% 0'}})))}
 const q=$('.time');if(q)q.replaceChildren(...luta.al.map(a=>el('div',{class:'amigo'+(a.vivo?'':' f')},cara('rosto',a.id),el('div',{},el('span',{class:'m'},nome(base(a.id))),el('div',{class:'barra'},el('i',{css:{width:a.vida*100+'%'}}))),el('span',{class:'v'},a.vivo?String(a.nv):a.volta+'s'))))
 const c=$('.cams');if(c)c.replaceChildren(...luta.cam.filter(x=>x[1]===luta.time).map(x=>el('div',{class:'cam m'+(x[3]?' viu':x[2]?'':' fora')},el('div',{},x[4]),el('div',{},x[3]?t('viu'):x[2]?t('quieto'):t('foraar')))))
 pinta()
}
const rostos={}
function rosto(id){id=D.skins[id]||D.campeoes[id]?id:'zero';if(!rostos[id]){const i=rostos[id]=new Image;i.onload=pinta;i.src=`img/rosto/${id}.webp`}return rostos[id]}
const COR=['#35e0d4','#ff8a3c','#a79fc6']
function pinta(){
 const m=$('#mapa');if(!m||!luta||!mapa)return
 const [f,g]=m.children,w=mapa.width,h=mapa.height
 if(f.width!==w||f.dataset.s!==mapa.src.length+''){f.width=w;f.height=h;f.dataset.s=mapa.src.length;f.getContext('2d').drawImage(mapa,0,0)}
 const k=Math.min(3,devicePixelRatio||1),W=Math.round(m.clientWidth*k),H=Math.round(W*h/w);g.width=W;g.height=H
 const c=g.getContext('2d'),u=W/100,P=e=>[e[0]*W,e[1]*H],q=(e,l,cor)=>{const[x,y]=P(e);c.fillStyle='#120d1a';c.fillRect(x-l-u*.5,y-l-u*.5,l*2+u,l*2+u);c.fillStyle=cor;c.fillRect(x-l,y-l,l*2,l*2)}
 for(const [e,ti,v] of luta.tor||[])q(e,u*1.4,v?COR[ti]:'#5b5478')
 for(const [e,ti] of luta.nex||[]){const[x,y]=P(e);c.fillStyle=COR[ti];c.beginPath();c.moveTo(x,y-u*4);c.lineTo(x+u*4,y);c.lineTo(x,y+u*4);c.lineTo(x-u*4,y);c.fill()}
 for(const [e,ti,on,viu] of luta.cam||[]){q(e,u*.9,on?COR[ti]:'#4a4266');if(viu){const[x,y]=P(e);c.strokeStyle='#ff3a2e';c.lineWidth=u*.8;c.strokeRect(x-u*3,y-u*3,u*6,u*6)}}
 const gente=(a,cor,l)=>{const[x,y]=P(a.em),r=rosto(a.id);c.fillStyle='#120d1a';c.fillRect(x-l-u*1.1,y-l-u*1.1,l*2+u*2.2,l*2+u*2.2);c.fillStyle=cor;c.fillRect(x-l-u*.6,y-l-u*.6,l*2+u*1.2,l*2+u*1.2);c.imageSmoothingEnabled=false;if(r.complete&&r.naturalWidth)c.drawImage(r,x-l,y-l,l*2,l*2)}
 for(const a of luta.al)if(a.vivo&&!a.eu)gente(a,COR[luta.time],u*3)
 for(const a of luta.ri)gente(a,'#ff4a3a',u*3)
 for(const a of luta.al)if(a.vivo&&a.eu)gente(a,'#ffffff',u*3.6)
 for(const [e,ti] of luta.sin||[]){const[x,y]=P(e),cor=(TIPOS.find(z=>z[0]===ti)||[0,0,'#4fa8ff'])[2];c.strokeStyle=cor;c.lineWidth=u;c.strokeRect(x-u*3.5,y-u*3.5,u*7,u*7);c.fillStyle=cor;c.fillRect(x-u,y-u,u*2,u*2)}
}
addEventListener('resize',pinta)
desenha();liga()
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js')
