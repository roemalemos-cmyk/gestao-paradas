// ============================================================
// GESTÃO DE PARADAS - APP PRINCIPAL (V7)
// ============================================================

const SUPABASE_URL='https://jjdnxtodpdmvhgeoyehd.supabase.co';
const SUPABASE_KEY='sb_publishable_iCS50O5-5Vf91qoG4NkYfw_3u7roJSN';
const sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);

const CAT={op:{n:'Operacional',c:'var(--op)'},ma:{n:'Manutenção',c:'var(--ma)'},pr:{n:'Processo',c:'var(--pr)'}};
let S={setores:[],cells:[],maquinas:[],paradas:[],lancamentos:[],prod_mensal:[],limites:[],obs_mensal:[],cfg_calendario:[],profiles:[],cell_members:[],setor_members:[]};
let U={id:null,nome:'',email:'',role:'celula'};
let tab='capa',RM=new Date().toISOString().slice(0,7),modal=true,LM='',BUSCA_OP='';
let F={from:new Date(new Date().setMonth(new Date().getMonth()-1)).toISOString().slice(0,10),to:new Date(new Date().getFullYear(),new Date().getMonth()+1,0).toISOString().slice(0,10),setor:'',cell:'',maq:'',turno:''};

const $=i=>document.getElementById(i),uid=()=>crypto.randomUUID();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const td=new Date(),today=iso(td),curYM=today.slice(0,7),prevYM=iso(new Date(td.getFullYear(),td.getMonth()-1,1)).slice(0,7);
const fmt=m=>m>=60?Math.floor(m/60)+'h'+pad(Math.round(m%60)):(Math.round(m*10)/10)+' min';
const wd=(ym,upto)=>{const [y,m]=ym.split('-').map(Number),n=new Date(y,m,0).getDate();let c=0;for(let d=1;d<=Math.min(n,upto||n);d++){const w=new Date(y,m-1,d).getDay();if(w&&w<6)c++}return c};
const dias=ym=>{const c=S.cfg_calendario.find(x=>x.ym===ym&&x.dias);return c?c.dias:wd(ym)};
const decor=ym=>{const c=S.cfg_calendario.find(x=>x.ym===ym&&x.dias_decorridos);return c?c.dias_decorridos:(ym===curYM?Math.max(1,wd(ym,td.getDate())):dias(ym))};
const gp=id=>S.paradas.find(x=>x.id===id),gm=id=>S.maquinas.find(x=>x.id===id),gc=id=>S.cells.find(x=>x.id===id);
const mset=f=>new Set(S.maquinas.filter(m=>{const c=gc(m.cell_id);return(!f.maq||m.id===f.maq)&&(!f.cell||m.cell_id===f.cell)&&(!f.setor||(c&&c.setor_id===f.setor))}).map(m=>m.id));
const tOpt=(v,ph)=>(ph!==undefined?`<option value="">${ph}</option>`:'')+['1','2','3'].map(x=>`<option value="${x}"${x===v?' selected':''}>${x}º turno</option>`).join('');
const lan=(f,a,b)=>{const ms=mset(f);return S.lancamentos.filter(l=>l.data>=a&&l.data<=b&&ms.has(l.maquina_id)&&(!f.turno||l.turno===f.turno)&&(!l.tipo||l.tipo==='parada'))};
const agg=ls=>{const m={};ls.forEach(l=>{const p=gp(l.parada_id);if(!p)return;m[l.parada_id]=(m[l.parada_id]||0)+(+l.min||0)});return Object.entries(m).map(([k,v])=>{const p=gp(k);return{m:p.nome,cat:p.cat||'pr',min:v}}).sort((a,b)=>b.min-a.min)};
const mr=ym=>{const [y,m]=ym.split('-').map(Number),last=new Date(y,m,0).getDate();return[ym+'-01',ym+'-'+pad(last)]};
const getLim=(p,mid)=>{const x=S.limites.find(l=>l.parada_id===p.id&&l.maquina_id===mid);return x?+x.valor:(+p.lim||0)};
function lim(ym,f){const ms=mset(f),m={};S.lancamentos.filter(l=>l.data.slice(0,7)===ym&&ms.has(l.maquina_id)&&(!f.turno||l.turno===f.turno)&&(!l.tipo||l.tipo==='parada')).forEach(l=>{const k=l.parada_id+'|'+l.maquina_id;m[k]=(m[k]||0)+(+l.min||0)});
 return Object.entries(m).map(([k,real])=>{const [a,b]=k.split('|'),p=gp(a),mq=gm(b);if(!p||!mq)return null;const L=getLim(p,b);if(!(L>0))return null;const orc=L*dias(ym),pct=real/orc,lv=pct>1?'r':pct>=.8?'o':pct>.7?'y':null;
 return lv&&{p,mq,real,orc,pct,lv,med:real/decor(ym),proj:real/decor(ym)*dias(ym)}}).filter(Boolean).sort((a,b)=>b.pct-a.pct)}
const LV={r:'ESTOUROU o limite',o:'Próximo de estourar (≥80%)',y:'Acima de 70% do programado'};
const alCard=a=>`<div class="al ${a.lv}"><b>${esc(a.p.nome)} · ${esc(a.mq.nome)}</b>${LV[a.lv]} — ${Math.round(a.pct*100)}%<br><span class="mut">Realizado ${fmt(a.real)} de ${fmt(a.orc)} · saldo ${fmt(a.orc-a.real)} · média ${fmt(a.med)}/dia · projeção ${fmt(a.proj)}</span></div>`;
const bars=(l,max,col)=>l.map(o=>`<div class="row"><div class="l" title="${esc(o.m)}">${esc(o.m)}</div><div class="t"><i style="width:${max?o.min/max*100:0}%;background:${col||(CAT[o.cat]||CAT.pr).c};color:${col||(CAT[o.cat]||CAT.pr).c}"></i></div><div class="v" style="color:${col||(CAT[o.cat]||CAT.pr).c}">${fmt(o.min)}</div></div>`).join('')||'<span class="mut">Sem dados.</span>';
const opt=(arr,v,ph)=>(ph!==undefined?`<option value="">${ph}</option>`:'')+arr.map(x=>`<option value="${x.id}"${x.id===v?' selected':''}>${esc(x.nome)}</option>`).join('');
const catOpt=v=>Object.entries(CAT).map(([k,c])=>`<option value="${k}"${k===(v||'pr')?' selected':''}>${c.n}</option>`).join('');
function getCellPadrao(){return F.cell||(S.cells[0]&&S.cells[0].id)||''}

async function fetchAll(table){
 let all=[],from=0,size=1000;
 while(true){
  const {data,error}=await sb.from(table).select('*').range(from,from+size-1);
  if(error){console.error('Erro fetchAll',table,error);break}
  if(!data||!data.length)break;
  all=all.concat(data);
  if(data.length<size)break;
  from+=size;
 }
 return all;
}

function filtros(){const cs=S.cells.filter(c=>!F.setor||c.setor_id===F.setor),ms=S.maquinas.filter(m=>(!F.cell||m.cell_id===F.cell)&&(!F.setor||(gc(m.cell_id)||{}).setor_id===F.setor));
 return `<div class="card fl noprint"><label>De<input type="date" data-f="from" value="${F.from}"></label><label>Até<input type="date" data-f="to" value="${F.to}"></label>
 <label>Setor<select data-f="setor">${opt(S.setores,F.setor,'Todos')}</select></label><label>Célula<select data-f="cell">${opt(cs,F.cell,'Todas')}</select></label><label>Máquina<select data-f="maq">${opt(ms,F.maq,'Todas')}</select></label><label>Turno<select data-f="turno">${tOpt(F.turno,'Todos')}</select></label></div>`}

function capa(){
 const ms=mset(F);
 const lsProd=S.lancamentos.filter(l=>ms.has(l.maquina_id)&&l.data>=F.from&&l.data<=F.to&&(!F.turno||l.turno===F.turno));
 const totBoas=lsProd.reduce((a,l)=>a+(+l.boas||0),0);
 const totRej =lsProd.reduce((a,l)=>a+(+l.rejeitado||0),0);
 const totProg=lsProd.reduce((a,l)=>a+(+l.producao_prevista||0),0);
 const base=totProg>0?totProg:(totBoas+totRej);
 const pctQual=base>0?totBoas/base:0;
 const pctNQ = base>0?totRej/base:0;

 const ls=lan(F,F.from,F.to),tot=ls.reduce((s,l)=>s+(+l.min||0),0),by={op:0,ma:0,pr:0};ls.forEach(l=>{const p=gp(l.parada_id);if(p)by[p.cat||'pr']=(by[p.cat||'pr']||0)+(+l.min||0)});
 const top=agg(ls).slice(0,10),cm=agg(lan(F,...mr(curYM))),pm=agg(lan(F,...mr(prevYM)));
 const pmap=Object.fromEntries(pm.map(x=>[x.m,x.min])),cmap=Object.fromEntries(cm.map(x=>[x.m,x.min])),c10=[...new Set([...cm,...pm].map(x=>x.m))].map(m=>({m,cur:cmap[m]||0,prv:pmap[m]||0})).sort((a,b)=>Math.max(b.cur,b.prv)-Math.max(a.cur,a.prv)).slice(0,10),mx=Math.max(1,...c10.map(x=>Math.max(x.cur,x.prv)));
 const al=lim(curYM,F);

 return filtros()
 +(al.length?`<div class="card"><h2>⚠ Atenção — limites de tempo (mês atual)</h2>${al.map(alCard).join('')}</div>`:'')
 +`<div class="card"><h2>🔥 3 paradas mais críticas do mês atual</h2>${cm.slice(0,3).map((x,i)=>`<div class="al c"><b>${i+1}. ${esc(x.m)} <span class="mut">(${(CAT[x.cat]||CAT.pr).n})</span></b>${fmt(x.min)} no mês</div>`).join('')||'<span class="mut">Sem lançamentos no mês atual.</span>'}</div>`
 +`<div class="kp">
   <div class="kpi" style="color:var(--ac);border-top-color:var(--ac)"><b>${fmt(tot)}</b><span>Total parado no período</span></div>
   ${Object.keys(CAT).map(k=>`<div class="kpi" style="border-top-color:${CAT[k].c};color:${CAT[k].c}"><b>${fmt(by[k]||0)}</b><span>${CAT[k].n} · ${tot?((by[k]||0)/tot*100).toFixed(1):0}%</span></div>`).join('')}
   <div class="kpi" style="border-top-color:#39ff88;color:#39ff88"><b>${pctQual<0.001?pctQual.toFixed(4).replace('.',',')+'%':pc(pctQual)}</b><span>Qualidade<br>${n0(totBoas)} boas de ${n0(base)}</span></div>
   <div class="kpi" style="border-top-color:#ff4d6d;color:#ff4d6d"><b>${pctNQ<0.001?pctNQ.toFixed(4).replace('.',',')+'%':pc(pctNQ)}</b><span>Não qualidade (sucata)<br>${n0(totRej)} sucata de ${n0(base)}</span></div>
   ${dispPerf()}
 </div>`+resChart()
 +`<div class="cols"><div class="card"><h2>Principais ofensores (período)</h2>${bars(top,top[0]&&top[0].min)}</div>
 <div class="card"><h2>Top 10 do mês atual vs mês anterior</h2><div class="mut" style="margin-bottom:6px"><span style="color:var(--cur)">■ Mês atual (${curYM})</span> · <span style="color:var(--prv)">■ Mês anterior (${prevYM})</span></div>${c10.map(x=>`<div class="row"><div class="l" title="${esc(x.m)}">${esc(x.m)}</div><div><div class="t s"><i style="width:${x.cur/mx*100}%;background:var(--cur);color:var(--cur)"></i></div><div class="t s"><i style="width:${x.prv/mx*100}%;background:var(--prv);color:var(--prv)"></i></div></div><div class="v"><span style="color:var(--cur)">${fmt(x.cur)}</span><br><span style="color:var(--prv)">${fmt(x.prv)}</span></div></div>`).join('')||'<span class="mut">Sem dados.</span>'}</div></div>`+prodHTML()}

const ENT={setores:{t:'Setores',f:[['nome','Nome','t']]},cells:{t:'Células',f:[['nome','Nome','t'],['setor_id','Setor','s:setores']]},maquinas:{t:'Máquinas',f:[['nome','Nome','t'],['cell_id','Célula','s:cells'],['operacao','Operação','n'],['cap_h','Capacidade por hora (peças/h)','n'],['prod_mes','Produzido no mês (peças)','n'],['hdia','Horas/dia (vazio = 8)','n']]},paradas:{t:'Paradas',f:[['cod','Código','t'],['nome','Parada','t'],['cat','Categoria','c'],['lim','Limite padrão (min/dia)','n']]}};

function cad(){const ym=curYM;
 return `<div class="card"><h2>Calendário de ${ym}</h2><div class="fl"><label>Dias trabalhados no mês<input type="number" min="1" data-cfg="dias" value="${dias(ym)}"></label><label>Dias trabalhados até agora<input type="number" min="1" data-cfg="dias_decorridos" value="${decor(ym)}"></label></div></div>`
 +Object.entries(ENT).map(([e,d])=>`<div class="card"><h2>${d.t}</h2><div class="tw"><table><tr>${d.f.map(f=>`<th>${f[1]}</th>`).join('')}<th></th></tr>${S[e].map(it=>`<tr>${d.f.map(([k,,ty])=>`<td>${ty==='t'?`<input data-e="${e}" data-id="${it.id}" data-k="${k}" value="${esc(it[k]||'')}">`:ty==='n'?`<input type="number" min="0" step="any" data-e="${e}" data-id="${it.id}" data-k="${k}" value="${it[k]||0}">`:ty==='c'?`<select data-e="${e}" data-id="${it.id}" data-k="${k}">${catOpt(it[k])}</select>`:`<select data-e="${e}" data-id="${it.id}" data-k="${k}">${opt(S[ty.slice(2)],it[k],'—')}</select>`}</td>`).join('')}<td><button data-del="${e}:${it.id}">✕</button></td></tr>`).join('')}</table></div><button data-add="${e}">+ Novo</button></div>`).join('')+limM()+prodCad()}

const TURN=['1','2','3'],n0=v=>Math.round(v).toLocaleString('pt-BR'),LVC={g:'#39ff88',o:'#ff9f2e',r:'#ff4d6d'};
const n1=v=>(Math.round(v*10)/10).toLocaleString('pt-BR'),pc=v=>(v*100).toFixed(1).replace('.',',')+'%',lvl=p=>p>=.85?'g':p>=.7?'o':'r';
const kpiC=(c,v,l,sub)=>`<div class="kpi" style="border-top-color:${c};color:${c}"><b>${v}</b><span>${l}<br>${sub}</span></div>`;
function wdR(a,b){let c=0;for(let d=new Date(a+'T12:00:00');;d.setDate(d.getDate()+1)){if(iso(d)>b)break;const w=d.getDay();if(w&&w<6)c++}return c}
function diasPer(a,b){if(!a||!b)return 0;if(b>today)b=today;if(a>b)return 0;let y=+a.slice(0,4),m=+a.slice(5,7),tot=0;
 while(true){const ym=y+'-'+pad(m);if(ym>b.slice(0,7))break;const f=ym+'-01',last=iso(new Date(y,m,0)),ini=f>a?f:a,fim=last<b?last:b,whole=ini===f&&(fim===last||(ym===curYM&&fim===today));
  tot+=whole?(ym===curYM?decor(ym):dias(ym)):wdR(ini,fim);m++;if(m>12){m=1;y++}}return tot}

function dispPerf(){
 const ms=mset(F),tu=F.turno?[F.turno]:TURN;
 const ls=S.lancamentos.filter(l=>ms.has(l.maquina_id)&&l.data>=F.from&&l.data<=F.to&&(!F.turno||l.turno===F.turno));
 const dp=diasPer(F.from,F.to);
 const disp=S.maquinas.filter(m=>ms.has(m.id)).reduce((a,m)=>a+(+m.hdia||8)*dp,0);
 const ph=ls.filter(l=>l.tipo==='parada').reduce((a,l)=>a+(+l.min||0),0)/60;
 const c1=disp>0?(()=>{const d=Math.max(0,(disp-ph)/disp);return kpiC(LVC[lvl(d)],pc(d),'Disponibilidade',`Disp. ${n1(disp)} h · paradas ${n1(ph)} h`)})():kpiC('var(--mut)','—','Disponibilidade','Sem horas disponíveis no período');
 const ym=curYM;
 const lsMes=S.lancamentos.filter(l=>ms.has(l.maquina_id)&&l.data.slice(0,7)===ym&&(!F.turno||l.turno===F.turno));
 let real=0,ideal=0;
 S.maquinas.filter(m=>ms.has(m.id)).forEach(m=>{
  const cap=(+m.cap_h||0)*(+m.hdia||8)*dias(ym);
  const boas=lsMes.filter(l=>l.maquina_id===m.id).reduce((a,l)=>a+(+l.boas||0),0);
  real+=boas;ideal+=cap;
 });
 const c2=ideal>0?kpiC(LVC[lvl(real/ideal)],pc(real/ideal),'Performance (mês atual)',`${n0(real)} de ${n0(ideal)} peças possíveis`):kpiC('var(--mut)','—','Performance (mês atual)','Importe o HTML para calcular');
 return c1+c2;
}

function resChart(){
 const sel=mset(F),ms=S.maquinas.filter(m=>sel.has(m.id)&&(+m.cap_h>0)),lvl1=F.maq||F.cell,
  key=m=>lvl1?m.id:F.setor?(m.cell_id||''):((gc(m.cell_id)||{}).setor_id||''),
  nome=k=>lvl1?(gm(k)||{}).nome:F.setor?(gc(k)||{nome:'Sem célula'}).nome:(S.setores.find(x=>x.id===k)||{nome:'Sem setor'}).nome,
  nivel=lvl1?(F.maq?'máquina':'máquinas da célula'):F.setor?'células do setor':'setores',
  tt=`<h2>📈 Capacidade × produzido × projeção — ${nivel} (mês atual)</h2>`;
 if(!ms.length)return `<div class="card">${tt}<span class="mut">Nenhuma máquina com capacidade cadastrada.</span></div>`;
 const ym=curYM,G={};
 ms.forEach(m=>{const k=key(m),o=G[k]=G[k]||{k,cap:0,prod:0},dd=dias(ym),dc=decor(ym);
  o.cap+=(+m.cap_h||0)*(+m.hdia||8)*dd;
  const boas=S.lancamentos.filter(l=>l.maquina_id===m.id&&l.data.slice(0,7)===ym).reduce((a,l)=>a+(+l.boas||0),0);
  o.prod+=boas;o.proj=(o.proj||0)+(dc>0?boas/dc*dd:0);
 });
 const A=Object.values(G).map(o=>({...o,n:nome(o.k)})),n=A.length,sc=A.reduce((a,o)=>a+o.cap,0),sp=A.reduce((a,o)=>a+o.prod,0),sj=A.reduce((a,o)=>a+o.proj,0);
 const W=760,H=300,L=58,R=14,T=14,B=n>6?62:36,mx=Math.max(1,...A.map(o=>Math.max(o.cap,o.prod,o.proj)))*1.08,X=i=>L+(i+.5)/n*(W-L-R),Y=v=>T+(1-v/mx)*(H-T-B);
 const C1='#1e90ff',C2='#ff8a00',C3='#fff200',pts=f=>A.map((o,i)=>X(i).toFixed(1)+','+Y(o[f]).toFixed(1)).join(' ');
 const ser=(f,c,dash)=>`<polyline points="${pts(f)}" fill="none" stroke="${c}" stroke-width="2.5" ${dash?'stroke-dasharray="7 5"':''} style="filter:drop-shadow(0 0 4px ${c})"/>`+A.map((o,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(o[f]).toFixed(1)}" r="4" fill="${c}"/>`).join('');
 let g='';for(let i=0;i<=5;i++){const v=mx*i/5,yy=Y(v).toFixed(1);g+=`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" stroke="var(--bd)"/><text x="${L-6}" y="${(+yy+3).toFixed(1)}" text-anchor="end" font-size="10" style="fill:var(--mut)">${n0(v)}</text>`}
 A.forEach((o,i)=>{const x=X(i).toFixed(1),y=H-B+16,t=esc(o.n.length>16?o.n.slice(0,15)+'…':o.n);g+=n>6?`<text x="${x}" y="${y}" font-size="10" text-anchor="end" transform="rotate(-35 ${x} ${y})" style="fill:var(--mut)">${t}</text>`:`<text x="${x}" y="${y}" font-size="11" text-anchor="middle" style="fill:var(--mut)">${t}</text>`});
 return `<div class="card">${tt}<div style="margin-bottom:6px"><span style="color:${C1};text-shadow:0 0 8px ${C1}">━ Capacidade do mês: ${n0(sc)}</span> · <span style="color:${C2};text-shadow:0 0 8px ${C2}">━ Produzido: ${n0(sp)}${sc?' ('+pc(sp/sc)+')':''}</span> · <span style="color:${C3};text-shadow:0 0 8px ${C3}">┅ Projeção do mês: ${n0(sj)}${sc?' ('+pc(sj/sc)+')':''}</span></div><div class="tw"><svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:560px;height:auto">${g}${ser('cap',C1)}${ser('prod',C2)}${ser('proj',C3,true)}</svg></div></div>`;
}

function prodRows(){const ms=mset(F),P={};S.prod_mensal.filter(x=>x.ym===curYM).forEach(x=>{P[x.maquina_id+'|'+x.turno]=x}),out=[];
 S.maquinas.filter(m=>ms.has(m.id)).forEach(m=>(F.turno?[F.turno]:TURN).forEach(t=>{const v=P[m.id+'|'+t];if(!v||!(+v.prog>0))return;
  const prog=+v.prog,real=+v.real||0,cad=+v.cad||0,hd=+v.h||8,dr=Math.max(0,dias(curYM)-decor(curYM)),horas=dr*hd,cap=horas*cad,proj=real+cap,pp=proj/prog;
  out.push({m,t,prog,real,falta:Math.max(0,prog-real),cad,hd,dr,horas,cap,proj,pp,lv:pp>=1?'g':pp>=.9?'o':'r'})}));return out}
function prodHTML(){const rs=prodRows(),tt=`<h2>🏭 Produção programada × realizada (${curYM})</h2>`;
 if(!rs.length)return `<div class="card">${tt}<span class="mut">Cadastre peças programadas, realizadas e cadência em <b>Cadastros</b>.</span></div>`;
 const mx=Math.max(...rs.map(x=>x.prog));
 const bar=rs.map(x=>`<div class="row" style="grid-template-columns:minmax(110px,1.1fr) 3fr minmax(150px,1.3fr)"><div class="l" title="${esc(x.m.nome)}">${esc(x.m.nome)} · ${x.t}º</div><div class="t" style="width:${Math.max(8,x.prog/mx*100)}%;display:flex"><i style="width:${Math.min(100,x.real/x.prog*100)}%;background:var(--ma);color:var(--ma);border-radius:5px 0 0 5px"></i><i style="flex:1;box-shadow:none;background:repeating-linear-gradient(45deg,#ff8a0066 0 4px,#ff8a0022 4px 8px)"></i></div><div class="v" style="color:var(--tx)">${n0(x.real)}/${n0(x.prog)} · <span style="color:var(--prv)">falta ${n0(x.falta)}</span></div></div>`).join('');
 const cards=rs.map(x=>{const c=LVC[x.lv];return `<div class="al" style="border-color:${c};color:${c};background:${c}14"><b>${esc(x.m.nome)} · ${x.t}º turno — ${x.lv==='g'?'ATINGE o programado':'NÃO atinge o programado'}</b>Realizado ${n0(x.real)} de ${n0(x.prog)} (${(x.real/x.prog*100).toFixed(1).replace('.',',')}%) · falta ${n0(x.falta)} peças<br><span style="opacity:.85">Restam ${x.dr} dias × ${x.hd} h = ${n0(x.horas)} h × ${x.cad}/h = capacidade de ${n0(x.cap)} peças → projeção ${n0(x.proj)} (${(x.pp*100).toFixed(1).replace('.',',')}% do programado)</span></div>`}).join('');
 return `<div class="card">${tt}<div class="mut" style="margin-bottom:6px"><span style="color:var(--ma)">■ Realizado</span> · <span style="color:var(--prv)">▨ Falta</span></div>${bar}</div><div class="card"><h2>🎯 Consegue atingir o programado com as horas que faltam?</h2><div class="cols">${cards}</div></div>`}
function prodCad(){const P={};S.prod_mensal.filter(x=>x.ym===curYM).forEach(x=>{P[x.maquina_id+'|'+x.turno]=x});
 return `<div class="card"><h2>Produção programada de ${curYM}</h2>`+(S.maquinas.length?`<div class="tw"><table><tr><th>Máquina</th><th>Turno</th><th>Programadas</th><th>Realizadas</th><th>Cadência (peças/h)</th><th>Horas/dia</th></tr>${S.maquinas.map(m=>TURN.map(t=>{const v=P[m.id+'|'+t]||{};return `<tr><td>${t==='1'?`<b>${esc(m.nome)}</b>`:''}</td><td>${t}º</td>${['prog','real','cad','h'].map(f=>`<td><input type="number" min="0" step="any" style="width:100px" data-pr="${m.id}|${t}|${f}" placeholder="${f==='h'?8:''}" value="${v[f]??''}"></td>`).join('')}</tr>`}).join('')).join('')}</table></div>`:'<span class="mut">Cadastre máquinas primeiro.</span>')+`</div>`}
function limM(){return `<div class="card"><h2>Limite diário por máquina (min/dia)</h2>`+(S.maquinas.length&&S.par
