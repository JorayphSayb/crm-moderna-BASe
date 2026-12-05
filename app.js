// Endereço e chave PÚBLICA (anon). É seguro ficar aqui: quem protege os dados é o login.
const CFG={url:'https://bvdixfwpywhunmzlxzkm.supabase.co',key:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2ZGl4ZndweXdodW5temx4emttIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMDY0NTMsImV4cCI6MjExMTc4MjQ1M30.VTuO17_4WigRx2pIxEpImavI35wWIb0k_3G-TSswzxY'};
const sb=supabase.createClient(CFG.url,CFG.key),app=document.getElementById('app'),$=s=>document.querySelector(s);
const PAPEL={consultor:'Consultor(a)',coordenador:'Coordenador(a)',supervisor:'Supervisor(a)',gerente:'Gerente',admin:'Administrador'};
const MODS=['A confirmar','Unificação','Unificação velada','Por escola'];
const HINT={'A confirmar':'Modelo ainda não descoberto. Pergunte na secretaria e registre aqui.','Por escola':'Cada escola escolhe. Vale visitar a escola.','Unificação':'Escolha unificada no município. Alinhe com a secretaria.','Unificação velada':'Unificação velada. Confirme com a secretaria.'};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fd=d=>d?d.split('-').reverse().join('/'):'';
let ST={perfil:null,camp:null,camps:[],D:null,tab:'hoje',id:null,f:{q:'',m:'',t:'',s:''}};
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';setTimeout(()=>e.style.display='none',2800)}
function erroLogin(m){m=(m||'').toLowerCase();return m.includes('invalid login')?'E-mail ou senha incorretos.':m.includes('network')||m.includes('fetch')?'Sem conexão. Verifique a internet e tente de novo.':'Não foi possível entrar. Tente de novo.'}
function login(msg){app.innerHTML=`<h1 style="font-size:30px;margin-top:40px">CRM BASe</h1><p class="mut">Bahia · Alagoas · Sergipe</p>
<form id="f" class="card" style="margin-top:24px"><label for="em">E-mail</label><input id="em" type="email" autocomplete="username" required>
<label for="pw">Senha</label><input id="pw" type="password" autocomplete="current-password" required>
<div class="err" id="er" role="alert">${esc(msg||'')}</div><button class="btn" id="bt">Entrar</button></form>`;
$('#f').onsubmit=async e=>{e.preventDefault();const bt=$('#bt');bt.disabled=true;bt.textContent='Entrando...';
const {error}=await sb.auth.signInWithPassword({email:$('#em').value.trim(),password:$('#pw').value});
if(error){$('#er').textContent=erroLogin(error.message);bt.disabled=false;bt.textContent='Entrar'}}}
async function all(fn){let out=[],i=0;for(;;){const r=await fn().order('id').range(i,i+999);if(r.error)throw r.error;out=out.concat(r.data);if(r.data.length<1000)break;i+=1000}return out}
const netErr=e=>!navigator.onLine||/failed to fetch|networkerror|network request|load failed|fetch/i.test(String((e&&(e.message||e))||''));
const off=()=>{if(ST.off||!navigator.onLine){toast('Sem internet. Esta ação precisa de conexão.');return true}return false};
const lerLast=()=>{try{return JSON.parse(localStorage.getItem('crm:last'))}catch(e){return null}},lerCache=(u,c)=>{try{return JSON.parse(localStorage.getItem('crm:data:'+u+':'+c))}catch(e){return null}};
function salvaCache(R){if(ST.perfil.papel!=='consultor')return;try{localStorage.setItem('crm:last',JSON.stringify({uid:ST.perfil.id,perfil:ST.perfil,camps:ST.camps,camp:ST.camp}));localStorage.setItem('crm:data:'+ST.perfil.id+':'+ST.camp,JSON.stringify({t:Date.now(),R}))}catch(e){}}
async function carregar(){const c=ST.camp,cons=ST.perfil.papel==='consultor',vb='id,escola_id,secretaria_id,data_visita,hora_inicio,tipo_atividade,tipo_visita,observacoes,proximo_passo,data_retorno,retorno_feito,lancada_crm,consultor_id';
const [mu,es,se,vi,op,ma,me,pe,eq,ct]=await Promise.all([
all(()=>sb.from('municipios').select('id,nome,classificacao,modelo_ef1').eq('campanha_id',c)),
all(()=>sb.from('escolas').select('id,codigo,nome,municipio_id,localizacao,classificacao,alunos_ef1,cluster,alvo,escolheu_anterior,consultor_id').eq('campanha_id',c)),
all(()=>sb.from('secretarias').select('id,municipio_id,classificacao,consultor_id,municipios!inner(campanha_id)').eq('municipios.campanha_id',c)),
all(()=>sb.from('visitas').select(cons?vb+',visita_contatos(contatos(nome)),visita_materiais(materiais(titulo))':vb).eq('campanha_id',c)),
sb.from('opcoes').select('lista,valor,ordem').eq('ativo',true).order('ordem'),
sb.from('materiais').select('id,titulo,tipo,url,categoria,fixado,mensagem,usar_texto_padrao').eq('ativo',true).order('titulo'),
all(()=>sb.from('metas').select('id,alvo,classes,quantidade,inicio,fim,consultor_id').eq('campanha_id',c)),
sb.from('perfis').select('id,nome,equipe_id,codigo').eq('papel','consultor').order('nome'),sb.from('equipes').select('id,nome').order('nome'),
cons?all(()=>sb.from('contatos').select('id,escola_id,secretaria_id,nome,cargo,email,telefone')):Promise.resolve([])]);
const R={mu,es,se,vi,op:op.data||[],ma:ma.data||[],me,pe:pe.data||[],eq:eq.data||[],ct};montar(R);ST.cacheT=Date.now();salvaCache(R)}
function montar(R){const {mu,es,se,vi,me}=R,MU={};mu.forEach(m=>MU[m.id]=m);const V={};vi.forEach(x=>{const k=(x.escola_id?'e:':'s:')+(x.escola_id||x.secretaria_id);(V[k]=V[k]||[]).push(x)});
Object.values(V).forEach(l=>l.sort((a,b)=>b.data_visita.localeCompare(a.data_visita)));
const L=[...es.map(e=>({k:'e:'+e.id,t:'e',n:e.nome,m:e.municipio_id,c:e.classificacao,cons:e.consultor_id,e})),...se.map(s=>({k:'s:'+s.id,t:'s',n:'Secretaria de Educação de '+(MU[s.municipio_id]?.nome||''),m:s.municipio_id,c:s.classificacao||MU[s.municipio_id]?.classificacao,cons:s.consultor_id,s}))];
const O={atividade:[],visita:[],cargo:[]};R.op.forEach(o=>O[o.lista]&&O[o.lista].push(o.valor));const keys=new Set(L.map(x=>x.k)),CT={};(R.ct||[]).forEach(c=>{const k=(c.escola_id?'e:':'s:')+(c.escola_id||c.secretaria_id);if(keys.has(k))(CT[k]=CT[k]||[]).push(c)});
ST.D={MU,V,L,O,CT,VI:vi,mats:R.ma,metas:me,pe:R.pe,eq:R.eq,mu:mu.sort((a,b)=>a.nome.localeCompare(b.nome))};aplicaPend()}
async function usaCache(){const c=lerCache(ST.perfil.id,ST.camp);if(!c){app.innerHTML='<h1>Sem conexão</h1><p>Não há dados salvos neste aparelho. Entre uma vez com internet para baixar a sua carteira.</p><button class="btn sec" onclick="location.reload()">Tentar de novo</button>';return false}ST.off=true;ST.cacheT=c.t;montar(c.R);render();return true}
async function reconecta(){if(!navigator.onLine){toast('Ainda sem internet.');return}ST.off=false;await iniciar2()}
async function entraOff(l){ST.uid=l.uid;ST.perfil=l.perfil;ST.camps=l.camps;ST.camp=l.camp;ST.tab='hoje';ST.off=true;return usaCache()}
async function iniciar2(){app.innerHTML='<p class="mut">Carregando carteira...</p>';if(!navigator.onLine&&ST.perfil){return usaCache()}
try{await carregar();ST.off=false;render();sync()}catch(e){if(netErr(e)&&ST.perfil&&await usaCache())return;app.innerHTML=`<h1>Algo deu errado</h1><p class="err">${esc(e.message||e)}</p><button class="btn sec" onclick="sair()">Sair</button>`}}
async function sair(){if(ST.perfil&&lerOut().length){await sync(true);if(lerOut().length){toast('Há pendências não enviadas. Conecte-se para enviar antes de sair.');return}}try{await sb.auth.signOut()}catch(e){}try{Object.keys(localStorage).filter(k=>k.startsWith('crm:')).forEach(k=>localStorage.removeItem(k))}catch(e){}ST.uid=null;ST.D=null;ST.perfil=null;ST.off=false;login()}
window.addEventListener('online',()=>{if(ST.off&&ST.perfil)reconecta();else sync()});setInterval(()=>{if(navigator.onLine&&ST.perfil&&lerOut().length)sync()},45000);window.addEventListener('offline',()=>{if(ST.perfil&&ST.perfil.papel==='consultor'&&ST.D){ST.off=true;toast('Sem conexão. Você continua vendo os dados salvos.')}});
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
function dias(k){const v=ST.D.V[k];if(!v)return null;return Math.max(0,Math.floor((Date.now()-new Date(v[0].data_visita+'T00:00:00'))/864e5))}
const sem=k=>{const d=dias(k);return d===null?'Nunca visitado':d===0?'Visitado hoje':'Há '+d+' dias sem visita'};
const ord=(a,b)=>(dias(b.k)??9999)-(dias(a.k)??9999);
const mn=m=>ST.D.MU[m]?.nome||'';
function item(x){return `<button class="item" onclick="abre('${x.k}')"><div class="row sp"><b>${esc(x.n)}</b><span class="chip ${esc(x.c||'D')}">${esc(x.c||'-')}</span></div><span class="mut">${esc(mn(x.m))} · ${x.t==='s'?'Secretaria':esc(x.e.localizacao||'')} · ${sem(x.k)}</span><div>${x.t==='s'?'<span class="tag">Secretaria</span>':x.e.alvo?'<span class="tag">Alvo</span>':''}${dias(x.k)!==null?'<span class="tag">Visitado</span>':''}<span class="tag">${esc(ST.D.MU[x.m]?.modelo_ef1||'A confirmar')}</span></div></button>`}
function abre(k){ST.tab='det';ST.id=k;render();scrollTo(0,0)}
function go(t){ST.tab=t;ST.id=null;render();scrollTo(0,0)}
function hoje(){const L=[...ST.D.L].filter(x=>x.t==='s'||'ABC'.includes(x.c)).sort(ord).slice(0,5),n=ST.D.L.filter(x=>x.t==='e'),nv=n.filter(x=>dias(x.k)===null).length;
return `<div class="card"><b>${esc(ST.perfil.nome.split(' ')[0])}, esta é a sua carteira</b><div class="mut">${n.length} escolas · ${ST.D.L.length-n.length} secretarias · ${nv} escolas nunca visitadas</div></div>
${metasHtml()}<h2>Escolas e secretarias sem visita</h2><p class="mut" style="margin:0 0 8px">As nunca visitadas vêm primeiro, depois as que estão há mais tempo sem visita.</p>${L.map(item).join('')||'<p class="mut">Nenhum local na carteira desta campanha.</p>'}
<button class="btn sec" onclick="go('visitas')">Ver todos</button>
${retornosHtml()}<div class="note">Metas e o painel do supervisor chegam nas próximas etapas.</div>`}
function listaHtml(){const f=ST.f,q=f.q.toLowerCase(),l=ST.D.L.filter(x=>x.n.toLowerCase().includes(q)&&(!f.m||x.m===f.m)&&(!f.t||x.t===f.t)&&(!f.s||(f.s==='v'?dias(x.k)!==null:f.s==='n'?dias(x.k)===null:dias(x.k)!==null&&dias(x.k)>30))).sort(ord);
return `<p class="mut">${l.length} locais${l.length>100?' · mostrando os 100 primeiros, use os filtros':''}</p>${l.slice(0,100).map(item).join('')||'<p class="mut">Nada encontrado. Tente outro filtro.</p>'}`}
function setF(k,v){ST.f[k]=v;if(k==='q'){$('#lista').innerHTML=listaHtml()}else render()}
function visitas(){const f=ST.f,P=(arr,k)=>`<div class="pills">${arr.map(a=>`<button class="pill ${f[k]===a[0]?'on':''}" onclick="setF('${k}','${a[0]}')">${a[1]}</button>`).join('')}</div>`;
return `<select aria-label="Município" onchange="setF('m',this.value)"><option value="">Todos os municípios</option>${ST.D.mu.map(m=>`<option value="${m.id}" ${f.m===m.id?'selected':''}>${esc(m.nome)}</option>`).join('')}</select>
<input style="margin-top:8px" placeholder="Buscar pelo nome" value="${esc(f.q)}" oninput="setF('q',this.value)">${P([['','Todos'],['e','Escolas'],['s','Secretarias']],'t')}${P([['','Qualquer situação'],['v','Visitados'],['n','Nunca visitados'],['o','Mais de 30 dias']],'s')}<div id="lista">${listaHtml()}</div>`}
function det(){const x=ST.D.L.find(y=>y.k===ST.id);if(!x){go('visitas');return ''}const m=ST.D.MU[x.m]||{},md=m.modelo_ef1||'A confirmar',h=ST.D.V[x.k]||[];
setTimeout(()=>contatos(x),0);
return `<button class="back" onclick="go('visitas')">‹ Visitas</button>
<div class="card"><div class="row sp"><b style="font-size:18px">${esc(x.n)}</b><span class="chip ${esc(x.c||'D')}">${esc(x.c||'-')}</span></div>
<div class="mut">${esc(m.nome||'')} · ${x.t==='s'?'Secretaria de Educação':esc(x.e.localizacao||'')+(x.e.alunos_ef1?' · '+x.e.alunos_ef1+' alunos no EF1':'')} · ${sem(x.k)}</div>
${x.t==='e'?`<div style="margin-top:8px">${x.e.alvo?'<span class="tag">Alvo</span>':''}${x.e.cluster?`<span class="tag">${esc(x.e.cluster)}</span>`:''}${x.e.escolheu_anterior?`<span class="tag">Escolheu antes: ${esc(x.e.escolheu_anterior)}</span>`:''}${x.e.codigo?`<span class="tag">Código ${esc(x.e.codigo)}</span>`:''}</div>`:''}</div>
<div class="note"><b>Modelo em ${esc(m.nome||'')}: ${esc(md)}.</b> ${esc(HINT[md]||'')}<label for="md" style="margin-top:10px">Descobriu o modelo? Altere para o município inteiro</label><select id="md" onchange="mudaModelo('${x.m}',this.value)">${MODS.map(o=>`<option ${o===md?'selected':''}>${o}</option>`).join('')}</select></div>
<button class="btn" onclick="novo('${x.k}')">Lançar visita aqui</button><h2>Contatos</h2><div id="ct" class="mut">Carregando...</div>
<h2>Histórico</h2>${h.map(v=>`<button class="item" onclick="abreVis('${v.id}')"><b>${fd(v.data_visita)} · ${esc(v.tipo_atividade||'Visita')}</b><div class="mut">${esc(v.tipo_visita||'')}</div><div>${v.data_retorno&&!v.retorno_feito?`<span class="tag">Retorno em ${fd(v.data_retorno)}</span>`:''}${v.pendente||v._pu?'<span class="tag">Pendente de envio</span>':''}${v.lancada_crm?'':'<span class="tag">Falta lançar na Moderna</span>'}</div></button>`).join('')||'<p class="mut">Ainda sem visitas nesta campanha.</p>'}`}
const dig=s=>String(s||'').replace(/\D/g,''),norm=s=>{let d=dig(s);if(d.startsWith('55')&&d.length>=12)d=d.slice(2);return d.replace(/^0+/,'').slice(0,11)};
function fmtTel(s){const d=norm(s);if(d.length<3)return d.length?'('+d:'';const a='('+d.slice(0,2)+') ',r=d.slice(2);return d.length>10?a+r.slice(0,5)+'-'+r.slice(5):r.length>4?a+r.slice(0,4)+'-'+r.slice(4):a+r}
const telMsg=d=>!d?'':d.length<10?'Telefone incompleto. Use DDD + número.':+d.slice(0,2)<11?'DDD inválido.':d.length===10&&!'2345'.includes(d[2])?'Celular precisa de 11 dígitos: DDD + 9 + número.':d.length===11&&d[2]!=='9'?'Celular com 11 dígitos começa com 9 depois do DDD.':'',telOk=d=>!!d&&!telMsg(d);
function onTel(el){const d=norm(el.value);el.value=fmtTel(d);const c=$('#cnt');if(c){c.textContent=d.length+' de 11 dígitos'+(d.length===10?' (telefone fixo)':'');c.style.color=telOk(d)?'var(--pri)':'var(--mut)'}}
function acoesTel(t){const d=norm(t);if(!telOk(d))return '';return `<div class="pills" style="margin:6px 0 0">${d.length===11?`<a class="pill on" href="https://wa.me/55${d}" target="_blank" rel="noopener">WhatsApp</a>`:''}<a class="pill" href="tel:+55${d}">Ligar</a></div>`}
function ctRow(c,pick){if(ST.editC===c.id)return ctForm(c);const conf=ST.delC===c.id;
return `<div class="card" style="padding:10px 12px"><div class="row sp"><div style="flex:1">${pick?`<button type="button" class="item" style="margin:0;padding:8px 10px" onclick="tgCt('${c.id}')">${ST.N.ct.includes(c.id)?'☑':'☐'} <b>${esc(c.nome)}</b> <span class="mut">${esc(c.cargo||'')}</span></button>`:`<b>${esc(c.nome)}</b><div class="mut">${esc(c.cargo||'')}</div>`}</div><div style="display:flex;flex-direction:column;gap:6px"><button class="pill" aria-label="Apagar contato ${esc(c.nome)}" onclick="askDelCt('${c.id}')">✕</button><button class="pill" aria-label="Editar contato ${esc(c.nome)}" onclick="ST.editC='${c.id}';if(ST.N)ST.N.novoC=false;repCt()">✎</button></div></div>
${c.telefone?`<div style="margin-top:6px">${esc(fmtTel(c.telefone))}</div>`:''}${c.email?`<div class="mut">${esc(c.email)}</div>`:''}${acoesTel(c.telefone)}
${conf?`<div class="note">Apagar o contato ${esc(c.nome)}? Ele sai de todas as visitas em que aparece.<div class="row" style="margin-top:8px"><button class="btn" style="margin:0;background:var(--bad);color:#fff" onclick="delCt('${c.id}')">Apagar</button><button class="btn sec" style="margin:0" onclick="ST.delC=null;repCt()">Cancelar</button></div></div>`:''}</div>`}
const repCt=()=>ST.tab==='novo'?paintCt():paintContatos();
function askDelCt(id){ST.delC=id;repCt()}
async function delCt(id){if(off()){ST.delC=null;repCt();return}const r=await sb.from('contatos').delete().eq('id',id);ST.delC=null;if(r.error){toast('Não foi possível apagar o contato.');repCt();return}toast('Contato apagado.');
Object.keys(ST.D.CT||{}).forEach(k=>ST.D.CT[k]=ST.D.CT[k].filter(c=>c.id!==id));if(ST.tab==='novo'){ST.N.cts=ST.N.cts.filter(c=>c.id!==id);ST.N.ct=ST.N.ct.filter(c=>c!==id)}else ST.CTD=(ST.CTD||[]).filter(c=>c.id!==id);repCt()}
function paintContatos(){const el=$('#ct');if(el)el.innerHTML=(ST.CTD||[]).map(c=>ctRow(c,false)).join('')||'<span class="mut">Nenhum contato cadastrado. Cadastre ao lançar uma visita.</span>'}
async function contatos(x){if(ST.perfil.papel==='consultor'){ST.CTD=[...(ST.D.CT[x.k]||[])];paintContatos();return}
const r=await sb.from('contatos').select('id,nome,cargo,email,telefone').eq(x.t==='e'?'escola_id':'secretaria_id',x.k.slice(2));if(!$('#ct'))return;if(r.error){$('#ct').innerHTML='<span class="err">Não foi possível carregar os contatos.</span>';return}ST.CTD=r.data||[];paintContatos()}
async function mudaModelo(m,v){if(off()){render();return}const r=await sb.rpc('atualizar_modelo_municipio',{p_municipio:m,p_modelo:v});if(r.error){toast('Não foi possível alterar o modelo.');render();return}
ST.D.MU[m].modelo_ef1=v;toast('Modelo de '+ST.D.MU[m].nome+' atualizado para '+v+'.');render()}
function perfil(){const p=ST.perfil,L=ST.D.L,es=L.filter(x=>x.t==='e'),mu=ST.D.mu.map(m=>({m,n:es.filter(x=>x.m===m.id).length})).filter(a=>a.n||L.some(x=>x.m===a.m.id)),cl=c=>es.filter(x=>x.c===c).length,vis=es.filter(x=>dias(x.k)!==null).length;
const kv=(a,b)=>`<div class="kv"><span class="mut">${a}</span><b>${esc(b||'não cadastrado')}</b></div>`;
return `<div class="card">${kv('Nome',p.nome)}${kv('Perfil',PAPEL[p.papel]||p.papel)}${kv('Código pessoal',p.codigo)}${kv('Setor',p.setor)}${kv('Equipe',p.equipe)}${kv('E-mail',p.email)}</div>
<h2>Minha carteira</h2><div class="card">${kv('Escolas',es.length)}${kv('Secretarias',L.length-es.length)}${kv('Municípios',mu.length)}${kv('Escolas já visitadas',vis+' de '+es.length)}
<div style="margin-top:8px">${['A','B','C','D'].map(c=>`<span class="tag"><span class="chip ${c}" style="margin-right:4px">${c}</span>${cl(c)}</span>`).join('')}</div></div>
<h2>Cidades</h2>${mu.map(a=>`<div class="card"><div class="row sp"><b>${esc(a.m.nome)}</b><span class="chip ${esc(a.m.classificacao||'D')}">${esc(a.m.classificacao||'-')}</span></div><div class="mut">${a.n} escolas · modelo: ${esc(a.m.modelo_ef1||'A confirmar')}</div></div>`).join('')||'<p class="mut">Nenhuma cidade na carteira desta campanha.</p>'}
<button class="btn sec" onclick="sair()">Sair</button>`}
function render(){const T={hoje:'Hoje',visitas:'Visitas',det:'Detalhe',perfil:'Perfil',novo:'Lançar visita',vis:'Visita',materiais:'Materiais',mform:'Material',meta:'Meta',pend:'Pendências',painel:'Painel',cons:'Consultor',metas:'Metas',gmeta:ST.MM&&ST.MM.key?'Editar meta':'Nova meta'};
const cs=ST.camps.length>1?`<select aria-label="Campanha" style="width:auto;padding:8px" onchange="trocaCamp(this.value)">${ST.camps.map(c=>`<option value="${c.id}" ${c.id===ST.camp?'selected':''}>${esc(c.nome)}</option>`).join('')}</select>`:'';
app.innerHTML=`<header><h1>${T[ST.tab]}</h1>${cs}</header>${banner()}<main>${{hoje,visitas,det,perfil,novo:novoHtml,vis:visHtml,materiais:matTab,mform:mformHtml,meta:metaHtml,pend:pendHtml,painel:painelHtml,cons:consHtml,metas:metasTab,gmeta:gmetaHtml}[ST.tab]()}</main><nav><div style="--n:${navs().length}">${navs().map(a=>`<button class="${ST.tab===a[0]||(['det','vis'].includes(ST.tab)&&a[0]==='visitas')||(ST.tab==='mform'&&a[0]==='materiais')||(ST.tab==='cons'&&a[0]==='painel')||(ST.tab==='gmeta'&&a[0]==='metas')?'on':''}" onclick="${a[0]==='novo'?'novo(null)':`go('${a[0]}')`}">${a[1]}</button>`).join('')}</div></nav>`}

const hojeIso=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const LK=v=>ST.D.L.find(y=>y.k===(v.escola_id?'e:':'s:')+(v.escola_id||v.secretaria_id));
const CARGOS=['Professor(a)','Diretor(a)','Coordenador(a) pedagógico(a)','Secretário(a) escolar','Secretário(a) de educação','Outro'],TVIS=['Presencial','Telefone','WhatsApp','E-mail','Videochamada'],TATV=['Apresentação das novidades','Agendamento','Entrega de material','Acompanhamento da escolha','Reunião com a secretaria','Outra'];
function novo(k){const x=k?ST.D.L.find(y=>y.k===k):null;ST.N={k:k||'',m:x?x.m:'',q:'',vt:'Presencial',ct:[],cts:[],nc:[],mat:[],mq:'',novoC:false,busy:false};ST.tab='novo';render();scrollTo(0,0);carregaCt()}
function locOpts(){const N=ST.N,q=N.q.toLowerCase(),l=ST.D.L.filter(x=>(!N.m||x.m===N.m)&&x.n.toLowerCase().includes(q)).sort((a,b)=>a.n.localeCompare(b.n));if(!l.find(x=>x.k===N.k))N.k='';
return '<option value="">Escolha o local</option>'+l.map(x=>`<option value="${x.k}" ${x.k===N.k?'selected':''}>${esc(x.n)}</option>`).join('')}
function nMun(v){ST.N.m=v;$('#nl').innerHTML=locOpts();ST.N.ct=[];ST.N.nc=[];carregaCt()}
function nBusca(v){ST.N.q=v;$('#nl').innerHTML=locOpts();ST.N.ct=[];ST.N.nc=[];carregaCt()}
function nLocal(v){ST.N.k=v;ST.N.ct=[];ST.N.nc=[];carregaCt()}
function vtHtml(){const O=ST.D.O.visita.length?ST.D.O.visita:TVIS;return `<div class="pills">${O.map(a=>`<button type="button" class="pill ${ST.N.vt===a?'on':''}" onclick="ST.N.vt='${esc(a)}';$('#vtp').innerHTML=vtHtml()">${esc(a)}</button>`).join('')}</div>`}
async function carregaCt(){const N=ST.N,x=ST.D.L.find(y=>y.k===N.k);N.cts=[];paintCt();if(!x)return;if(ST.perfil.papel==='consultor'){N.cts=[...(ST.D.CT[x.k]||[])];paintCt();return}const r=await sb.from('contatos').select('id,nome,cargo,email,telefone').eq(x.t==='e'?'escola_id':'secretaria_id',x.k.slice(2));if(ST.N!==N||N.k!==x.k)return;N.cts=r.data||[];paintCt()}
function ctForm(c){const cg=ST.D.O.cargo.length?ST.D.O.cargo:CARGOS,id=c?c.id:'';
return `<div class="card"><label for="cn">Nome *</label><input id="cn" value="${esc(c?c.nome:'')}"><label for="cc">Cargo *</label><select id="cc"><option value="">Escolha o cargo</option>${cg.map(x=>`<option ${c&&c.cargo===x?'selected':''}>${esc(x)}</option>`).join('')}</select>
<div class="mut" style="margin-top:12px">Informe pelo menos um: telefone ou e-mail.</div><label for="ctel">Telefone com DDD</label><input id="ctel" type="tel" inputmode="numeric" placeholder="(71) 99999-9999" value="${esc(c&&c.telefone?fmtTel(c.telefone):'')}" oninput="onTel(this)"><div class="mut" id="cnt" aria-live="polite">${c&&c.telefone?norm(c.telefone).length:0} de 11 dígitos</div>
<label for="ce">E-mail</label><input id="ce" type="email" value="${esc(c?c.email||'':'')}"><button type="button" class="btn" onclick="salvaCt('${id}')">${c?'Salvar alterações':'Adicionar contato'}</button><button type="button" class="btn sec" onclick="fechaCt()">Cancelar</button></div>`}
function fechaCt(){ST.editC=null;if(ST.N)ST.N.novoC=false;repCt()}
async function salvaCt(id){if(id&&off())return;const n=$('#cn').value.trim(),cg=$('#cc').value,d=norm($('#ctel').value),e=$('#ce').value.trim();
if(!n){toast('Digite o nome do contato.');return}if(!cg){toast('Escolha o cargo.');return}if(!d&&!e){toast('Informe o telefone ou o e-mail.');return}
if(d&&telMsg(d)){toast(telMsg(d));return}if(e&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)){toast('E-mail inválido.');return}
if(!id){ST.N.nc.push({nome:n,cargo:cg,email:e,telefone:d});ST.N.novoC=false;repCt();return}
const r=await sb.from('contatos').update({nome:n,cargo:cg,email:e||null,telefone:d||null}).eq('id',id);if(r.error){toast('Não foi possível salvar o contato.');return}
const up=c=>c.id===id?{...c,nome:n,cargo:cg,email:e||null,telefone:d||null}:c;Object.keys(ST.D.CT||{}).forEach(k=>ST.D.CT[k]=ST.D.CT[k].map(up));if(ST.tab==='novo')ST.N.cts=ST.N.cts.map(up);else ST.CTD=(ST.CTD||[]).map(up);ST.editC=null;toast('Contato atualizado.');repCt()}
function paintCt(){const N=ST.N,el=$('#ctn');if(!el)return;
el.innerHTML=(N.k?'':'<div class="mut">Escolha o local para ver os contatos.</div>')+N.cts.map(c=>ctRow(c,true)).join('')+N.nc.map((c,i)=>`<div class="card" style="padding:10px 12px"><div class="row sp"><div>☑ <b>${esc(c.nome)}</b> <span class="mut">${esc(c.cargo||'')} · novo</span></div><button class="pill" aria-label="Remover contato novo" onclick="ST.N.nc.splice(${i},1);paintCt()">✕</button></div></div>`).join('')+
(N.k?(N.novoC?ctForm(null):`<button type="button" class="btn sec" onclick="ST.editC=null;ST.N.novoC=true;paintCt()">+ Novo contato</button>`):'')}
function tgCt(id){const a=ST.N.ct,i=a.indexOf(id);i<0?a.push(id):a.splice(i,1);paintCt()}
function matHead(){const N=ST.N,t=N.mat.map(id=>ST.D.mats.find(m=>m.id===id)?.titulo).filter(Boolean);return `<div class="mut" style="margin-bottom:6px">${t.length?t.map(a=>`<span class="tag">${esc(a)}</span>`).join(''):'Nenhum marcado.'}</div>`}
function matRows(){const q=ST.N.mq.toLowerCase();return ST.D.mats.filter(m=>m.titulo.toLowerCase().includes(q)).map(m=>`<button type="button" class="item" style="margin:0;border:0;border-bottom:1px solid var(--line);border-radius:0" onclick="tgMat('${m.id}')">${ST.N.mat.includes(m.id)?'☑':'☐'} ${esc(m.titulo)}</button>`).join('')||'<p class="mut" style="padding:10px">Nenhum material encontrado.</p>'}
function tgMat(id){const a=ST.N.mat,i=a.indexOf(id);i<0?a.push(id):a.splice(i,1);$('#mats').innerHTML=matHead();$('#matl').innerHTML=matRows()}
function matHtml(){return ST.D.mats.length?`<div id="mats">${matHead()}</div><input placeholder="Buscar material para marcar" oninput="ST.N.mq=this.value;$('#matl').innerHTML=matRows()"><div id="matl" style="max-height:210px;overflow:auto;border:1px solid var(--line);border-radius:10px;margin-top:6px">${matRows()}</div>`:'<div class="mut">Nenhum material cadastrado ainda. Eles aparecem aqui quando forem cadastrados.</div>'}
function novoHtml(){const O=ST.D.O,A=O.atividade.length?O.atividade:TATV;
return `<p class="mut" style="margin-top:0">Pode lançar visitas de datas passadas. Elas contam na meta do período.</p>
<label for="nm">Município</label><select id="nm" onchange="nMun(this.value)"><option value="">Todos</option>${ST.D.mu.map(m=>`<option value="${m.id}" ${ST.N.m===m.id?'selected':''}>${esc(m.nome)}</option>`).join('')}</select>
<label for="nq">Buscar pelo nome</label><input id="nq" oninput="nBusca(this.value)">
<label for="nl">Onde foi a visita</label><select id="nl" onchange="nLocal(this.value)">${locOpts()}</select>
<div class="row"><div style="flex:1"><label for="nd">Data da visita</label><input id="nd" type="date" value="${hojeIso()}"></div><div style="flex:1"><label for="nh">Horário</label><input id="nh" type="time" value="${new Date().toTimeString().slice(0,5)}"></div></div>
<label for="na">Tipo de atividade</label><select id="na">${A.map(a=>`<option>${esc(a)}</option>`).join('')}</select>
<label>Tipo de visita</label><div id="vtp">${vtHtml()}</div>
<label>Quem você encontrou</label><div id="ctn"></div>
<label>Materiais entregues</label><div id="matx">${matHtml()}</div>
<label for="nob">Observações</label><textarea id="nob" rows="3"></textarea>
<label for="npp">Próximo passo</label><input id="npp" placeholder="Ex.: voltar com o guia">
<label for="nrt">Voltar em (opcional)</label><input id="nrt" type="date">
<button class="btn" id="sv" onclick="salvar()">Salvar visita</button>`}
function abreVis(id){ST.tab='vis';ST.vid=id;ST.confDel=false;render();scrollTo(0,0)}
function visHtml(){setTimeout(loadVis,0);return `<button class="back" onclick="backVis()">‹ Voltar</button><div id="vx" class="mut">Carregando...</div>`}
function backVis(){const v=ST.V1||ST.D.VI.find(y=>y.id===ST.vid),x=v&&LK(v);if(x)abre(x.k);else go('hoje')}
async function loadVis(){const lv=(ST.D.VI||[]).find(y=>y.id===ST.vid);if(lv&&lv.visita_contatos){ST.V1=lv;paintVis();return}
const r=await sb.from('visitas').select('*,visita_contatos(contatos(nome)),visita_materiais(materiais(titulo))').eq('id',ST.vid).maybeSingle(),el=$('#vx');if(!el)return;if(r.error||!r.data){el.innerHTML='<span class="err">Não foi possível carregar a visita.</span>';return}ST.V1=r.data;paintVis()}
function paintVis(){const v=ST.V1,el=$('#vx');if(!el)return;const x=LK(v),row=(a,b)=>`<div style="margin-bottom:10px"><div class="mut">${a}</div><div>${b?esc(b):'<span class="mut">Não informado</span>'}</div></div>`,
ct=(v.visita_contatos||[]).map(c=>c.contatos?.nome).filter(Boolean).join(', '),mt=(v.visita_materiais||[]).map(m=>m.materiais?.titulo).filter(Boolean).join(', ');
const rb=v.data_retorno?`<div class="card"><b>Retorno combinado: ${fd(v.data_retorno)}</b> ${v.retorno_feito?'<span class="tag">Realizado</span>':v.data_retorno<hojeIso()?'<span class="tag">Atrasado</span>':''}<div class="mut">${esc(v.proximo_passo||'sem anotação')}</div>
<label for="nr">Adiar para</label><input id="nr" type="date" value="${v.data_retorno}"><button class="btn sec" onclick="retorno('m')">Salvar nova data</button><button class="btn sec" onclick="retorno('d')">${v.retorno_feito?'Reabrir retorno':'Marcar como realizado'}</button><button class="btn sec" onclick="retorno('x')">Excluir retorno</button></div>`
:`<div class="card"><b>Sem retorno combinado</b><label for="nr">Combinar retorno para</label><input id="nr" type="date"><button class="btn sec" onclick="retorno('m')">Salvar retorno</button></div>`;
el.innerHTML=`<div class="card"><b style="font-size:18px">${esc(x?x.n:'')}</b><div class="mut" style="margin-bottom:12px">${fd(v.data_visita)}${v.hora_inicio?' às '+esc(v.hora_inicio.slice(0,5)):''}${v.pendente||v._pu?' <span class="tag">Pendente de envio</span>':''}</div>${row('Atividade',v.tipo_atividade)}${row('Tipo de visita',v.tipo_visita)}${row('Contatos presentes',ct)}${row('Materiais entregues',mt)}${row('Observações',v.observacoes)}${row('Próximo passo',v.proximo_passo)}</div>${rb}
<div class="pills"><button class="pill ${v.lancada_crm?'on':''}" onclick="upd({lancada_crm:${!v.lancada_crm}})">${v.lancada_crm?'Lançada':'Marcar como lançada'} no CRM da Moderna</button></div>
${ST.confDel?`<button class="btn" style="background:var(--bad);color:#fff" onclick="delVis()">Confirmar exclusão da visita</button><button class="btn sec" onclick="ST.confDel=false;paintVis()">Cancelar</button>`:`<button class="btn sec" onclick="ST.confDel=true;paintVis()">Excluir visita</button>`}`}
function retorno(a){const v=ST.V1;if(a==='d')upd({retorno_feito:!v.retorno_feito});else if(a==='x')upd({data_retorno:null,retorno_feito:false});else{const n=$('#nr').value;if(!n){toast('Escolha uma data.');return}upd({data_retorno:n,retorno_feito:false})}}
async function delVis(){const v0=ST.V1;if(v0&&v0.pendente){gravaOut(lerOut().filter(o=>o.id!==v0.id));const x0=LK(v0);try{if(navigator.onLine)await carregar();else await usaCache()}catch(e){await usaCache()}toast('Lançamento pendente cancelado.');if(x0)abre(x0.k);else go('hoje');return}
if(off())return;const v=ST.V1,x=LK(v),r=await sb.from('visitas').delete().eq('id',v.id);if(r.error){toast('Não foi possível excluir.');return}gravaOut(lerOut().filter(o=>o.id!==v.id));ST.V1=null;await carregar();toast('Visita excluída.');if(x)abre(x.k);else go('hoje')}
function retornosHtml(){const hj=hojeIso(),VI=ST.D.VI||[],R=VI.filter(v=>v.data_retorno&&!v.retorno_feito).sort((a,b)=>a.data_retorno.localeCompare(b.data_retorno)),np=VI.filter(v=>!v.lancada_crm).length;
return `<h2>Retornos combinados</h2>${R.slice(0,8).map(v=>{const x=LK(v);return `<button class="item" onclick="abreVis('${v.id}')"><b>${esc(x?x.n:'')}</b><div class="mut">Voltar em ${fd(v.data_retorno)}${v.data_retorno<hj?' · atrasado':''} · ${esc(v.proximo_passo||'sem anotação')}</div></button>`}).join('')||'<p class="mut">Nenhum retorno combinado. Preencha “Voltar em” ao lançar uma visita.</p>'}${np?`<div class="note">${np} visita${np>1?'s':''} ainda não marcada${np>1?'s':''} como lançada${np>1?'s':''} no CRM da Moderna.</div>`:''}`}
const GEST=['coordenador','supervisor','gerente','admin'],CATS=['Livros','Revistas','Conteúdo online','Apresentações','Outros'],okUrl=u=>/^https?:\/\/\S+$/i.test(u||'');
const dl=u=>{const m=(u||'').match(/\/d\/([\w-]+)/)||(u||'').match(/[?&]id=([\w-]+)/);return m&&/drive\.google\.com/.test(u)?'https://drive.google.com/uc?export=download&id='+m[1]:u};
const defTxt=t=>'Olá! Segue o material da Editora Moderna: '+(t||'[título do material]'),msgM=m=>{const t=m.usar_texto_padrao!==false?defTxt(m.titulo):(m.mensagem||'').trim();return (t?t+'\n':'')+m.url};
function copiaM(id){const t=ST.D.mats.find(x=>x.id===id).url;let ok=false;try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.focus();a.select();ok=document.execCommand('copy');a.remove()}catch(e){}
if(ok)toast('Link copiado.');else if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>toast('Link copiado.'),()=>toast('Não foi possível copiar. Use Abrir e copie o endereço.'));else toast('Não foi possível copiar. Use Abrir e copie o endereço.')}
function matCard(m){const g=GEST.includes(ST.perfil.papel),u=okUrl(m.url);
return `<div class="card"><b>${esc(m.titulo)}</b><div style="margin:4px 0 10px">${m.fixado?'<span class="tag">Fixado</span>':''}${m.categoria?`<span class="tag">${esc(m.categoria)}</span>`:''}<span class="tag">${m.tipo==='pdf'?'PDF':'Link'}</span></div>
${u?`<div class="pills"><a class="pill on" href="https://wa.me/?text=${encodeURIComponent(msgM(m))}" target="_blank" rel="noopener">WhatsApp</a><a class="pill" href="mailto:?subject=${encodeURIComponent(m.titulo)}&amp;body=${encodeURIComponent(msgM(m))}">E-mail</a><button class="pill" onclick="copiaM('${m.id}')">Copiar link</button><a class="pill" href="${esc(m.url)}" target="_blank" rel="noopener">Abrir</a>${m.tipo==='pdf'?`<a class="pill" href="${esc(dl(m.url))}" target="_blank" rel="noopener">Baixar PDF</a>`:''}</div>`:'<div class="err">Link inválido. Corrija o cadastro do material.</div>'}
${g?`<div class="row" style="margin-top:8px"><button class="btn sec" style="margin:0" onclick="mform('${m.id}')">Editar</button>${ST.delM===m.id?`<button class="btn" style="margin:0;background:var(--bad);color:#fff" onclick="retiraM('${m.id}')">Confirmar retirada</button><button class="btn sec" style="margin:0" onclick="ST.delM=null;render()">Cancelar</button>`:`<button class="btn sec" style="margin:0" onclick="ST.delM='${m.id}';render()">Retirar</button>`}</div>`:''}</div>`}
function mListHtml(){const f=ST.MQ,q=f.q.toLowerCase(),l=ST.D.mats.filter(m=>m.titulo.toLowerCase().includes(q)&&(!f.c||m.categoria===f.c)).sort((a,b)=>(b.fixado?1:0)-(a.fixado?1:0)||a.titulo.localeCompare(b.titulo));
return `<p class="mut">${l.length} ${l.length===1?'material':'materiais'}</p>${l.map(matCard).join('')||'<p class="mut">Nenhum material encontrado.</p>'}`}
function matTab(){const f=ST.MQ=ST.MQ||{q:'',c:''},cats=[...new Set(ST.D.mats.map(m=>m.categoria).filter(Boolean))];
return `${GEST.includes(ST.perfil.papel)?'<button class="btn" style="margin-top:0" onclick="mform(null)">Cadastrar material</button>':''}<input style="margin-top:10px" placeholder="Buscar material" value="${esc(f.q)}" oninput="ST.MQ.q=this.value;$('#mlist').innerHTML=mListHtml()"><div class="pills">${[['','Todos'],...cats.map(c=>[c,c])].map(a=>`<button class="pill ${f.c===a[0]?'on':''}" data-c="${esc(a[0])}" onclick="ST.MQ.c=this.dataset.c;render()">${esc(a[1])}</button>`).join('')}</div><div id="mlist">${mListHtml()}</div>`}
function mform(id){const m=id?ST.D.mats.find(x=>x.id===id):null;ST.MF=m?{...m}:{id:null,titulo:'',tipo:'link',url:'',categoria:'Livros',fixado:false,usar_texto_padrao:true,mensagem:''};ST.tab='mform';render();scrollTo(0,0)}
function mformHtml(){const m=ST.MF;return `<button class="back" onclick="go('materiais')">‹ Materiais</button>
<label for="mt">Título *</label><input id="mt" value="${esc(m.titulo)}"><label for="mtp">Tipo</label><select id="mtp"><option value="link" ${m.tipo==='link'?'selected':''}>Link</option><option value="pdf" ${m.tipo==='pdf'?'selected':''}>PDF (link do Google Drive ou outro)</option></select>
<label for="mu">Link *</label><input id="mu" type="url" inputmode="url" placeholder="https://drive.google.com/file/d/..." value="${esc(m.url)}"><div class="mut">No Drive: Compartilhar, "Qualquer pessoa com o link". O botão Baixar PDF é criado sozinho.</div>
<label for="mc">Categoria</label><select id="mc">${CATS.map(c=>`<option ${m.categoria===c?'selected':''}>${c}</option>`).join('')}</select>
<label for="mmsg">Mensagem que acompanha o link</label><textarea id="mmsg" rows="3" ${m.usar_texto_padrao!==false?'disabled':''}>${esc(m.usar_texto_padrao!==false?defTxt(m.titulo):(m.mensagem||''))}</textarea><div class="mut">O link do material é colocado automaticamente no fim da mensagem.</div>
<label style="display:flex;gap:10px;align-items:center;margin-top:12px"><input id="mpad" type="checkbox" style="width:auto" ${m.usar_texto_padrao!==false?'checked':''} onchange="togPad()"> Usar texto padrão</label>
<label style="display:flex;gap:10px;align-items:center;margin-top:16px"><input id="mf" type="checkbox" style="width:auto" ${m.fixado?'checked':''}> Fixar no topo</label>
<button class="btn" onclick="salvaM()">${m.id?'Salvar alterações':'Cadastrar material'}</button>`}
function togPad(){const c=$('#mpad').checked,t=$('#mmsg');if(c){t.value=defTxt($('#mt').value.trim());t.disabled=true}else t.disabled=false}
async function salvaM(){const t=$('#mt').value.trim(),u=$('#mu').value.trim();if(!t){toast('Digite o título.');return}if(!okUrl(u)){toast('Cole um link válido, começando com https://');return}
const row={titulo:t,tipo:$('#mtp').value,url:u,categoria:$('#mc').value,fixado:$('#mf').checked,usar_texto_padrao:$('#mpad').checked,mensagem:$('#mpad').checked?null:($('#mmsg').value.trim()||null)},r=ST.MF.id?await sb.from('materiais').update(row).eq('id',ST.MF.id):await sb.from('materiais').insert(row);
if(r.error){toast('Não foi possível salvar o material.');return}await recMats();toast('Material salvo.');go('materiais')}
async function retiraM(id){const r=await sb.from('materiais').update({ativo:false}).eq('id',id);ST.delM=null;if(r.error){toast('Não foi possível retirar.');return}await recMats();toast('Material retirado.');render()}
async function recMats(){const r=await sb.from('materiais').select('id,titulo,tipo,url,categoria,fixado,mensagem,usar_texto_padrao').eq('ativo',true).order('titulo');ST.D.mats=r.data||[]}
function metaCalc(m,cid){const t=m.alvo==='escola'?'e':'s',al=ST.D.L.filter(x=>x.t===t&&(!cid||x.cons===cid)&&(!m.classes||m.classes.includes(x.c))),fe=al.filter(x=>(ST.D.V[x.k]||[]).some(v=>v.data_visita>=m.inicio&&v.data_visita<=m.fim&&(!cid||v.consultor_id===cid)));return {al,fe,t:m.quantidade??al.length,f:fe.length}}
const metaNome=m=>(m.alvo==='escola'?'Escolas':'Secretarias')+(m.classes&&m.classes.length?' '+m.classes.join(' e '):'');
function metasHtml(){if(ST.perfil.papel!=='consultor')return '';const hj=hojeIso(),ms=(ST.D.metas||[]).filter(m=>m.inicio<=hj&&m.fim>=hj).sort((a,b)=>a.alvo.localeCompare(b.alvo)||String(a.classes).localeCompare(String(b.classes)));
if(!ms.length)return '<div class="note">Nenhuma meta cadastrada para hoje. O supervisor cadastra as metas de cada período.</div>';
return `<h2>Metas de ${fd(ms[0].inicio)} a ${fd(ms[0].fim)}</h2>${ms.map(m=>{const c=metaCalc(m),p=c.t?Math.round(c.f/c.t*100):0;return `<button class="item" onclick="abreMeta('${m.id}')"><div class="row sp"><b>${esc(metaNome(m))}</b><span>${c.f} de ${c.t}${c.f>c.t?' · acima da meta':''}</span></div><div class="bar" style="height:10px;background:var(--line);border-radius:6px;overflow:hidden;margin:8px 0 2px"><i style="display:block;height:100%;width:${Math.min(p,100)}%;background:${c.f>c.t?'var(--C)':'var(--pri)'};border-radius:6px"></i></div><span class="mut">${c.f>=c.t?'Meta cumprida':'Faltam '+(c.t-c.f)} · toque para ver a lista</span></button>`}).join('')}`}
function abreMeta(id){ST.mid=id;ST.mt='v';ST.tab='meta';render();scrollTo(0,0)}
function metaHtml(){const m=ST.D.metas.find(x=>x.id===ST.mid);if(!m){go('hoje');return ''}const c=metaCalc(m),ids=new Set(c.fe.map(x=>x.k)),fa=c.al.filter(x=>!ids.has(x.k)).sort(ord);
const it=(x,t)=>`<button class="item" onclick="abre('${x.k}')"><b>${esc(x.n)}</b><div class="mut">${esc(mn(x.m))} · ${t}</div></button>`,dv=x=>{const v=(ST.D.V[x.k]||[]).filter(v=>v.data_visita>=m.inicio&&v.data_visita<=m.fim);return 'Visita em '+fd(v[0].data_visita)};
return `<button class="back" onclick="go('hoje')">‹ Hoje</button><h2 style="margin-top:0">${esc(metaNome(m))}: ${c.f} de ${c.t}</h2><p class="mut">Período de ${fd(m.inicio)} a ${fd(m.fim)}. Cada escola ou secretaria conta uma vez no período.</p>
<div class="pills"><button class="pill ${ST.mt==='v'?'on':''}" onclick="ST.mt='v';render()">Visitadas (${c.f})</button><button class="pill ${ST.mt==='f'?'on':''}" onclick="ST.mt='f';render()">Faltam (${fa.length})</button></div>
${ST.mt==='v'?(c.fe.map(x=>it(x,dv(x))).join('')||'<p class="mut">Nenhuma visita neste período ainda.</p>'):(fa.slice(0,100).map(x=>it(x,sem(x.k))).join('')||'<p class="mut">Tudo visitado. Meta cumprida.</p>')}${ST.mt==='f'&&fa.length>100?'<p class="mut">Mostrando as 100 que estão há mais tempo sem visita.</p>':''}`}
const navs=()=>GEST.includes(ST.perfil.papel)?[['painel','Painel'],['metas','Metas'],['visitas','Visitas'],['materiais','Materiais'],['perfil','Perfil']]:[['hoje','Hoje'],['visitas','Visitas'],['novo','Lançar'],['materiais','Materiais'],['perfil','Perfil']];
const eqn=id=>(ST.D.eq.find(e=>e.id===id)||{}).nome||'Sem equipe',dd=(a,b)=>Math.round((new Date(b+'T00:00')-new Date(a+'T00:00'))/864e5);
function periodos(){const o={};(ST.D.metas||[]).forEach(m=>{const k=m.inicio+'|'+m.fim;o[k]=o[k]||{k,i:m.inicio,f:m.fim,c:new Set()};o[k].c.add(m.consultor_id)});return Object.values(o).sort((a,b)=>a.i.localeCompare(b.i)||a.f.localeCompare(b.f))}
function per(){const hj=hojeIso(),L=periodos();if(!L.length)return null;let p=L.find(x=>x.k===ST.pp);if(!p){const cur=L.filter(x=>x.i<=hj&&x.f>=hj);p=cur.length?cur[cur.length-1]:(L.filter(x=>x.f<hj).pop()||L[0])}
const ms=ST.D.metas.filter(m=>m.inicio===p.i&&m.fim===p.f),tot=dd(p.i,p.f)+1,dia=hj<p.i?0:hj>p.f?tot:dd(p.i,hj)+1;return {ms,i:p.i,f:p.f,k:p.k,dia,tot,esp:dia/tot,estado:hj<p.i?'futuro':hj>p.f?'encerrado':'atual',L}}
const sit2=(p,P)=>p===null?['Sem meta','D']:P.estado==='encerrado'?(p>=1?['Cumpriu','A']:p>=.85?['Quase','C']:['Não cumpriu','R']):P.estado==='futuro'?['Não iniciado','D']:sit(p,P.esp);
function consStat(c,P){const r={f:0,t:0,por:{}};P.ms.filter(m=>m.consultor_id===c.id).forEach(m=>{const x=metaCalc(m,c.id),k=m.alvo==='escola'?(m.classes||['*']).join(''):'S';r.f+=x.f;r.t+=x.t;r.por[k]=r.por[k]||{f:0,t:0};r.por[k].f+=x.f;r.por[k].t+=x.t});r.p=r.t?r.f/r.t:null;return r}
const sit=(p,e)=>p===null?['Sem meta','D']:p>=e?['No ritmo','A']:p>=e-.15?['Atenção','C']:['Atrasado','R'];
const tbar=(l,f,t,e)=>`<div style="margin:12px 0"><div class="row sp"><b>${esc(l)}</b><span>${f} de ${t} · ${t?Math.round(f/t*100):0}%</span></div><div style="position:relative;height:10px;background:var(--line);border-radius:6px;margin:8px 0"><i style="display:block;height:100%;width:${t?Math.min(Math.round(f/t*100),100):0}%;background:var(--pri);border-radius:6px"></i><u style="position:absolute;left:${Math.round(e*100)}%;top:-4px;height:18px;width:3px;background:var(--ink);border-radius:2px"></u></div></div>`;
function painelHtml(){const P=per(),g=ST.gq||'',C=ST.D.pe.filter(c=>!g||c.equipe_id===g),ids=new Set(C.map(c=>c.id));
const fp=`<div class="pills"><button class="pill ${g?'':'on'}" onclick="ST.gq='';render()">Todas as equipes</button>${ST.D.eq.map(e=>`<button class="pill ${g===e.id?'on':''}" onclick="ST.gq='${e.id}';render()">${esc(e.nome)}</button>`).join('')}</div>`;
if(!P)return fp+'<div class="note">Nenhuma meta cadastrada para o período atual. O cadastro de metas chega na próxima etapa.</div>';
const S=C.map(c=>({c,r:consStat(c,P)})),F=S.reduce((a,x)=>a+x.r.f,0),T=S.reduce((a,x)=>a+x.r.t,0),at=S.filter(x=>sit2(x.r.p,P)[1]==='R').length,NM={A:'Escolas A',B:'Escolas B',C:'Escolas C',S:'Secretarias'};
const gr=g?['A','B','C','S'].map(k=>tbar(NM[k],S.reduce((a,x)=>a+(x.r.por[k]?x.r.por[k].f:0),0),S.reduce((a,x)=>a+(x.r.por[k]?x.r.por[k].t:0),0),P.esp)).join(''):ST.D.eq.map(e=>{const M=S.filter(x=>x.c.equipe_id===e.id);return tbar(e.nome,M.reduce((a,x)=>a+x.r.f,0),M.reduce((a,x)=>a+x.r.t,0),P.esp)}).join('');
const es=ST.D.L.filter(x=>x.t==='e'&&ids.has(x.cons));
return `<label for="pp" style="margin-top:0">Período da meta</label><select id="pp" onchange="ST.pp=this.value;render()">${P.L.map(x=>`<option value="${x.k}" ${x.k===P.k?'selected':''}>${fd(x.i)} a ${fd(x.f)} · ${x.c.size} consultor${x.c.size>1?'es':''}${x.i<=hojeIso()&&x.f>=hojeIso()?' (atual)':''}</option>`).join('')}</select>
<p class="mut">${P.estado==='atual'?'Dia '+P.dia+' de '+P.tot:P.estado==='encerrado'?'Período encerrado. Resultado final da meta.':'Período que ainda não começou.'}</p>${fp}
<div class="k3"><div class="card"><b>${F}</b><span class="mut">visitados na meta</span></div><div class="card"><b>${T?Math.round(F/T*100):0}%</b><span class="mut">da meta</span></div><div class="card"><b>${at}</b><span class="mut">${P.estado==='encerrado'?'não cumpriram':'atrasados'}</span></div></div>
<div class="pg"><div><h2>Meta x realizado ${g?'· '+esc(eqn(g))+', por classe':'por equipe'}</h2><div class="card">${gr}<span class="mut">${P.estado==='atual'?'A marca vertical mostra onde o grupo deveria estar hoje.':'A marca vertical indica a meta (100%).'}</span></div>
<h2>Cobertura da carteira</h2><div class="card">${['A','B','C','D'].map(c=>{const t=es.filter(x=>x.c===c),v=t.filter(x=>ST.D.V[x.k]).length,p=t.length?Math.round(v/t.length*100):0;return `<div class="row sp" style="margin:6px 0"><span class="chip ${c}">${c}</span><div style="flex:1;height:10px;background:var(--line);border-radius:6px;overflow:hidden"><i style="display:block;height:100%;width:${p}%;background:var(--pri)"></i></div><span>${p}%</span></div>`}).join('')}<span class="mut">Escolas já visitadas na campanha, por classificação.</span></div></div>
<div><h2>Consultores</h2>${S.sort((a,b)=>(a.r.p??9)-(b.r.p??9)).map(x=>{const s=sit2(x.r.p,P),pr=x.r.p===null||P.estado!=='atual'?null:Math.round(x.r.p/P.esp*100);return `<button class="item" onclick="abreCons('${x.c.id}')"><div class="row sp"><b>${esc(x.c.nome)}</b><span class="chip ${s[1]}" style="font-size:12px">${s[0]}</span></div><div style="height:10px;background:var(--line);border-radius:6px;overflow:hidden;margin:8px 0 2px"><i style="display:block;height:100%;width:${Math.min(Math.round((x.r.p||0)*100),100)}%;background:var(--pri)"></i></div><span class="mut">${x.r.f} de ${x.r.t}${pr!==null?' · no ritmo atual fecha em '+pr+'%':''} · ${esc(eqn(x.c.equipe_id))}</span></button>`}).join('')||'<p class="mut">Nenhum consultor nesta equipe.</p>'}</div></div>`}
function abreCons(id){ST.cid=id;ST.tab='cons';render();scrollTo(0,0)}
function consHtml(){const c=ST.D.pe.find(x=>x.id===ST.cid),P=per(),vs=ST.D.VI.filter(v=>v.consultor_id===c.id).map(v=>v.data_visita).sort(),ul=vs.length?dd(vs[vs.length-1],hojeIso()):null,al=ST.D.L.filter(x=>x.cons===c.id),nv=al.filter(x=>x.t==='e'&&!ST.D.V[x.k]).length,r=P?consStat(c,P):null,s=r?sit2(r.p,P):null;
return `<button class="back" onclick="go('painel')">‹ Painel</button><div class="card"><div class="row sp"><b style="font-size:18px">${esc(c.nome)}</b>${s?`<span class="chip ${s[1]}" style="font-size:12px">${s[0]}</span>`:''}</div><div class="mut">${esc(eqn(c.equipe_id))}${c.codigo?' · código '+esc(c.codigo):''} · ${ul===null?'sem visitas':'última visita há '+ul+(ul===1?' dia':' dias')} · ${nv} escolas nunca visitadas</div>${r&&r.p!==null?`<div class="mut" style="margin-top:6px">${P.estado==='atual'?'Fecha o período em '+Math.round(r.p/P.esp*100)+'% se mantiver o ritmo.':P.estado==='encerrado'?'Período encerrado: atingiu '+Math.round(r.p*100)+'% da meta.':''}</div>`:''}</div>
<div class="pg"><div><h2>Metas do período${P?' de '+fd(P.i)+' a '+fd(P.f):''}</h2>${P?P.ms.filter(m=>m.consultor_id===c.id).map(m=>{const x=metaCalc(m,c.id);return tbar(metaNome(m),x.f,x.t,P.esp)}).join('')||'<p class="mut">Sem metas neste período.</p>':'<p class="mut">Sem metas neste período.</p>'}</div>
<div><h2>Sem visita há mais tempo</h2>${al.filter(x=>x.t==='s'||'ABC'.includes(x.c)).sort(ord).slice(0,6).map(item).join('')||'<p class="mut">Carteira vazia.</p>'}</div></div>`}
const nx=d=>{const [y,m]=d.split('-').map(Number),a=new Date(y,m,1),b=new Date(y,m+1,0),p=n=>String(n).padStart(2,'0');return [a.getFullYear()+'-'+p(a.getMonth()+1)+'-01',b.getFullYear()+'-'+p(b.getMonth()+1)+'-'+p(b.getDate())]};
const nomeC=id=>(ST.D.pe.find(c=>c.id===id)||{}).nome||'';
function grupos(){const g={};ST.D.metas.forEach(m=>{const k=m.consultor_id+'|'+m.inicio+'|'+m.fim;(g[k]=g[k]||{k,cid:m.consultor_id,i:m.inicio,f:m.fim,rows:[]}).rows.push(m)});return Object.values(g)}
function gDesc(g){const e=['A','B','C'].map(c=>{const r=g.rows.find(m=>m.alvo==='escola'&&m.classes&&m.classes[0]===c);return r?c+' '+r.quantidade:null}).filter(Boolean),s=g.rows.filter(m=>m.alvo==='secretaria'),
sd=!s.length?'nenhuma':s.length===1&&!s[0].classes?(s[0].quantidade==null?'todas da carteira':s[0].quantidade+' no total'):s.map(m=>(m.classes||['?'])[0]+' '+m.quantidade).join(' · ');return 'Escolas '+(e.join(' · ')||'nenhuma')+' · Secretarias: '+sd}
const FPG=(c,k)=>`<div class="pills">${[['','Todas as equipes'],...ST.D.eq.map(e=>[e.id,e.nome])].map(a=>`<button class="pill ${c===a[0]?'on':''}" onclick="${k}='${a[0]}';render()">${esc(a[1])}</button>`).join('')}</div>`;
function metasTab(){const g=ST.mq||'',H=hojeIso(),per={};grupos().filter(x=>!g||(ST.D.pe.find(c=>c.id===x.cid)||{}).equipe_id===g).forEach(x=>{(per[x.i+'|'+x.f]=per[x.i+'|'+x.f]||[]).push(x)});
return `<button class="btn" style="margin-top:0" onclick="gInit(null)">Nova meta</button><p class="mut">Cada meta é individual. Escolas e secretarias contam uma vez no período.</p>${FPG(g,'ST.mq')}
${Object.keys(per).sort().map(k=>{const [i,f]=k.split('|');return `<h2>${fd(i)} a ${fd(f)}${i<=H&&f>=H?' <span class="tag">Período atual</span>':''}</h2><button class="btn sec" style="margin:0 0 8px" onclick="cpg('${k}')">Copiar este período para o próximo mês</button>${per[k].sort((a,b)=>nomeC(a.cid).localeCompare(nomeC(b.cid))).map(x=>{const c=ST.D.pe.find(y=>y.id===x.cid)||{};return `<div class="card"><div class="row sp"><b>${esc(c.nome)}</b><span class="tag">${esc(eqn(c.equipe_id))}</span></div><div class="mut">${esc(gDesc(x))}</div><div class="row" style="margin-top:8px"><button class="btn sec" style="margin:0" onclick="gInit('${x.k}')">Editar</button>${ST.delG===x.k?`<button class="btn" style="margin:0;background:var(--bad);color:#fff" onclick="delG('${x.k}')">Confirmar exclusão</button><button class="btn sec" style="margin:0" onclick="ST.delG=null;render()">Cancelar</button>`:`<button class="btn sec" style="margin:0" onclick="ST.delG='${x.k}';render()">Excluir</button>`}</div></div>`}).join('')}`}).join('')||'<p class="mut">Nenhuma meta cadastrada.</p>'}`}
async function recMetas(){ST.D.metas=await all(()=>sb.from('metas').select('id,alvo,classes,quantidade,inicio,fim,consultor_id').eq('campanha_id',ST.camp))}
async function delG(k){const g=grupos().find(x=>x.k===k);ST.delG=null;if(!g)return;const r=await sb.from('metas').delete().in('id',g.rows.map(x=>x.id));if(r.error){toast('Não foi possível excluir.');render();return}await recMetas();toast('Meta excluída.');render()}
async function cpg(k){const [i,f]=k.split('|'),n=nx(i);if(ST.D.metas.some(m=>m.inicio===n[0]&&m.fim===n[1])){toast('Já existem metas em '+fd(n[0])+' a '+fd(n[1])+'.');return}
const rows=ST.D.metas.filter(m=>m.inicio===i&&m.fim===f).map(m=>({campanha_id:ST.camp,consultor_id:m.consultor_id,alvo:m.alvo,classes:m.classes,quantidade:m.quantidade,inicio:n[0],fim:n[1]})),r=await sb.from('metas').insert(rows);
if(r.error){toast('Não foi possível copiar.');return}await recMetas();toast('Metas copiadas para '+fd(n[0])+' a '+fd(n[1])+'. Edite as que precisar.');render()}
function gInit(key){const g=key?grupos().find(x=>x.k===key):null,M={key:key||null,i:hojeIso(),f:'',A:0,B:0,C:0,sm:'todas',sA:0,sB:0,sC:0,sT:0,s:[],eq:''};
if(g){M.i=g.i;M.f=g.f;M.s=[g.cid];g.rows.forEach(m=>{if(m.alvo==='escola')M[m.classes[0]]=m.quantidade;else if(!m.classes)M.sm=m.quantidade==null?'todas':'total',M.sT=m.quantidade||0;else{M.sm='classe';M['s'+m.classes[0]]=m.quantidade}})}ST.MM=M;ST.tab='gmeta';render();scrollTo(0,0)}
function rdg(){const M=ST.MM;['i','f','A','B','C','sA','sB','sC','sT'].forEach(k=>{const e=$('#g'+k);if(e)M[k]=e.type==='number'?+e.value:e.value});const e=$('#gsm');if(e)M.sm=e.value}
function tgcG(id){rdg();const a=ST.MM.s,i=a.indexOf(id);i<0?a.push(id):a.splice(i,1);render()}
function selEqG(e){rdg();ST.D.pe.filter(c=>c.equipe_id===e).forEach(c=>{if(!ST.MM.s.includes(c.id))ST.MM.s.push(c.id)});render()}
function gmetaHtml(){const M=ST.MM,ed=!!M.key,N=(k,l)=>`<div style="flex:1"><label for="g${k}">${l}</label><input id="g${k}" type="number" min="0" value="${M[k]}"></div>`;
return `<button class="back" onclick="go('metas')">‹ Metas</button><div class="pg"><div>
<div class="row"><div style="flex:1"><label for="gi">Início</label><input id="gi" type="date" value="${M.i}"></div><div style="flex:1"><label for="gf">Fim</label><input id="gf" type="date" value="${M.f}"></div></div>
<div class="row">${N('A','Escolas A')}${N('B','Escolas B')}${N('C','Escolas C')}</div>
<label for="gsm">Secretarias</label><select id="gsm" onchange="rdg();render()">${[['todas','Todas as da carteira'],['classe','Por classificação (A, B, C)'],['total','Quantidade total']].map(a=>`<option value="${a[0]}" ${M.sm===a[0]?'selected':''}>${a[1]}</option>`).join('')}</select>
${M.sm==='classe'?`<div class="row">${N('sA','Secretarias A')}${N('sB','Secretarias B')}${N('sC','Secretarias C')}</div><p class="mut">A classificação das secretarias chega mais à frente. Até lá, use "todas" ou "quantidade total".</p>`:M.sm==='total'?`<div class="row">${N('sT','Total de secretarias')}</div>`:''}
<p class="mut">Escolas e secretarias contam uma vez no período, mesmo com várias visitas.</p></div>
<div><label>${ed?'Consultor':'Aplicar a (escolha um ou mais)'}</label>${ed?`<div class="card">${esc(nomeC(M.s[0]))}</div>`:`${FPG(M.eq,'ST.MM.eq')}<div class="card" style="padding:4px 0">${ST.D.pe.filter(c=>!M.eq||c.equipe_id===M.eq).map(c=>`<button type="button" class="item" style="margin:0;border:0;border-bottom:1px solid var(--line);border-radius:0" onclick="tgcG('${c.id}')">${M.s.includes(c.id)?'☑':'☐'} ${esc(c.nome)} · ${esc(eqn(c.equipe_id))}</button>`).join('')}</div>${M.eq?`<button class="btn sec" onclick="selEqG('${M.eq}')">Selecionar toda a ${esc(eqn(M.eq))}</button>`:''}`}
<button class="btn" id="gsv" onclick="svg()">Salvar ${ed?'alterações':'meta'}</button></div></div>`}
async function svg(){rdg();const M=ST.MM;if(!M.i||!M.f||M.f<M.i){toast('Confira as datas de início e fim.');return}
const b=[];['A','B','C'].forEach(c=>{if(+M[c]>0)b.push({alvo:'escola',classes:[c],quantidade:+M[c]})});
if(M.sm==='todas')b.push({alvo:'secretaria',classes:null,quantidade:null});else if(M.sm==='total'){if(+M.sT>0)b.push({alvo:'secretaria',classes:null,quantidade:+M.sT})}else['A','B','C'].forEach(c=>{if(+M['s'+c]>0)b.push({alvo:'secretaria',classes:[c],quantidade:+M['s'+c]})});
if(!b.length){toast('Informe pelo menos uma quantidade.');return}if(!M.s.length){toast('Escolha pelo menos um consultor.');return}
const rows=[];M.s.forEach(cid=>b.forEach(x=>rows.push({...x,campanha_id:ST.camp,consultor_id:cid,inicio:M.i,fim:M.f})));const old=M.key?(grupos().find(x=>x.k===M.key)||{rows:[]}).rows.map(r=>r.id):[];
const ov=M.s.filter(cid=>grupos().some(g=>g.cid===cid&&g.k!==M.key&&g.i<=M.f&&g.f>=M.i)).length;const bt=$('#gsv');bt.disabled=true;const r=await sb.from('metas').insert(rows);if(r.error){bt.disabled=false;toast('Não foi possível salvar a meta.');return}
if(old.length){const d=await sb.from('metas').delete().in('id',old);if(d.error)toast('Salvou, mas não removeu a versão antiga. Confira a lista.')}
await recMetas();toast((M.key?'Meta atualizada.':'Meta salva para '+M.s.length+(M.s.length>1?' consultores.':' consultor.'))+(ov?' Atenção: '+ov+' consultor(es) já tinha(m) meta em datas que se sobrepõem.':''));go('metas')}
const uid=()=>(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
const kOut=()=>'crm:out:'+(ST.perfil&&ST.perfil.id);
function lerOut(){try{return JSON.parse(localStorage.getItem(kOut()))||[]}catch(e){return[]}}
function gravaOut(a){try{localStorage.setItem(kOut(),JSON.stringify(a))}catch(e){toast('Memória do aparelho cheia. Envie as pendências assim que tiver internet.')}}
function salvaOp(op){const o=lerOut(),i=o.findIndex(x=>x.oid===op.oid);if(i>=0){o[i]=op;gravaOut(o)}}
function enfileira(op){op.oid=uid();const o=lerOut();o.push(op);gravaOut(o);return op}
function aplicaPend(){if(!ST.perfil||ST.perfil.papel!=='consultor')return;lerOut().forEach(op=>{if(op.t==='visita'){if(ST.D.VI.some(v=>v.id===op.id))return;const k=(op.col==='escola_id'?'e:':'s:')+op.aid,
ctn=[...op.ct.map(id=>((ST.D.CT[k]||[]).find(c=>c.id===id)||{}).nome),...op.nc.map(c=>c.nome)].filter(Boolean),mt=op.mat.map(id=>(ST.D.mats.find(m=>m.id===id)||{}).titulo).filter(Boolean);
const v={...op.row,retorno_feito:!!op.row.retorno_feito,lancada_crm:!!op.row.lancada_crm,consultor_id:ST.perfil.id,pendente:true,visita_contatos:ctn.map(n=>({contatos:{nome:n}})),visita_materiais:mt.map(t=>({materiais:{titulo:t}}))};
ST.D.VI.push(v);(ST.D.V[k]=ST.D.V[k]||[]).push(v);ST.D.V[k].sort((a,b)=>b.data_visita.localeCompare(a.data_visita));
op.nc.forEach(c=>{if(!(ST.D.CT[k]||[]).some(y=>y.id===c.id))(ST.D.CT[k]=ST.D.CT[k]||[]).push({id:c.id,nome:c.nome,cargo:c.cargo,email:c.email||null,telefone:c.telefone||null,pendente:true})})}
else if(op.t==='upd'){const v=ST.D.VI.find(y=>y.id===op.id);if(v){Object.assign(v,op.patch);v._pu=true}}})}
const passo=async f=>{const r=await f();if(r.error&&r.error.code!=='23505')throw r.error};
async function enviaOp(op){if(op.t==='upd'){const r=await sb.from('visitas').update(op.patch).eq('id',op.id);if(r.error)throw r.error;return}
op.s=op.s||{c:[],v:0,vc:0,vm:0};
for(const c of op.nc){if(op.s.c.includes(c.id))continue;await passo(()=>sb.from('contatos').insert({id:c.id,[op.col]:op.aid,nome:c.nome,cargo:c.cargo||null,email:c.email||null,telefone:c.telefone||null}));op.s.c.push(c.id);salvaOp(op)}
if(!op.s.v){await passo(()=>sb.from('visitas').insert(op.row));op.s.v=1;salvaOp(op)}
const ids=[...op.ct,...op.nc.map(c=>c.id)];if(ids.length&&!op.s.vc){await passo(()=>sb.from('visita_contatos').insert(ids.map(c=>({visita_id:op.id,contato_id:c}))));op.s.vc=1;salvaOp(op)}
if(op.mrows.length&&!op.s.vm){await passo(()=>sb.from('visita_materiais').insert(op.mrows));op.s.vm=1;salvaOp(op)}}
async function sync(manual){if(ST.syncing||!ST.perfil||ST.perfil.papel!=='consultor')return;if(!navigator.onLine){if(manual)toast('Sem internet.');return}
const fila=lerOut().filter(o=>!o.erro);if(!fila.length)return;ST.syncing=true;let ok=0,er=0,parou=false;
try{for(const o of fila){const op=lerOut().find(x=>x.oid===o.oid);if(!op||op.erro)continue;
try{await enviaOp(op);gravaOut(lerOut().filter(x=>x.oid!==op.oid));ok++}catch(e){if(netErr(e)){parou=true;break}op.erro=e.message||String(e);salvaOp(op);er++}}}
finally{ST.syncing=false}
if(ok){toast(ok+(ok>1?' pendências enviadas.':' pendência enviada.'))}
if(!parou&&(ok||manual)){try{await carregar();ST.off=false}catch(e){}}
if(ST.tab!=='novo'&&(ok||er||manual||ST.tab==='pend'))render()}
const pendInfo=()=>{const o=lerOut();return {n:o.length,e:o.filter(x=>x.erro).length}};
const banner=()=>{let h='';if(ST.off)h+=`<div class="note" style="margin-top:0"><b>Sem conexão.</b> Mostrando os dados salvos em ${new Date(ST.cacheT).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}. Você pode lançar visitas normalmente: elas são enviadas quando a internet voltar.<button class="btn sec" style="margin-top:8px" onclick="reconecta()">Tentar conectar</button></div>`;
if(ST.perfil&&ST.perfil.papel==='consultor'&&ST.tab!=='pend'){const p=pendInfo();if(p.n)h+=`<div class="note" style="margin-top:0"><b>${p.n} pendência${p.n>1?'s':''} de envio.</b> ${p.e?p.e+' com erro. ':''}Elas são enviadas sozinhas quando houver internet.<button class="btn sec" style="margin-top:8px" onclick="go('pend')">Ver pendências</button></div>`}return h};
function pendHtml(){const o=lerOut();return `<button class="back" onclick="go('hoje')">‹ Hoje</button><button class="btn" style="margin-top:0" onclick="sync(true)">Enviar agora</button><p class="mut">${navigator.onLine?'':'Sem internet no momento. '}O que ficou pendente é guardado no aparelho e enviado sozinho.</p>
${o.map(op=>{const k=(op.col==='escola_id'?'e:':'s:')+op.aid,x=op.t==='visita'?ST.D.L.find(y=>y.k===k):null,v=op.t==='upd'?ST.D.VI.find(y=>y.id===op.id):null,l=v&&ST.D.L.find(y=>y.k===(v.escola_id?'e:':'s:')+(v.escola_id||v.secretaria_id));
return `<div class="card"><b>${op.t==='visita'?'Visita em '+esc(x?x.n:'')+' · '+fd(op.row.data_visita):'Alteração em visita de '+esc(l?l.n:'')}</b><div class="mut">${op.erro?'Erro: '+esc(op.erro):'Aguardando envio'}</div><div class="row" style="margin-top:8px">${op.erro?`<button class="btn sec" style="margin:0" onclick="retenta('${op.oid}')">Tentar de novo</button>`:''}${ST.delP===op.oid?`<button class="btn" style="margin:0;background:var(--bad);color:#fff" onclick="descarta('${op.oid}')">Confirmar descarte</button>`:`<button class="btn sec" style="margin:0" onclick="ST.delP='${op.oid}';render()">Descartar</button>`}</div></div>`}).join('')||'<p class="mut">Nenhuma pendência. Tudo enviado.</p>'}`}
function retenta(oid){const op=lerOut().find(x=>x.oid===oid);if(op){delete op.erro;salvaOp(op)}sync(true)}
async function descarta(oid){gravaOut(lerOut().filter(x=>x.oid!==oid));ST.delP=null;try{if(navigator.onLine)await carregar();else await usaCache()}catch(e){await usaCache()}toast('Pendência descartada.');render()}
async function salvar(){const N=ST.N;if(N.busy)return;const x=ST.D.L.find(y=>y.k===N.k),d=$('#nd').value;if(!x){toast('Escolha onde foi a visita.');return}if(!d){toast('Informe a data da visita.');return}
N.busy=true;const col=x.t==='e'?'escola_id':'secretaria_id',aid=x.k.slice(2),id=uid(),nc=N.nc.map(c=>({id:uid(),...c}));
enfileira({t:'visita',id,col,aid,row:{id,campanha_id:ST.camp,[col]:aid,data_visita:d,hora_inicio:$('#nh').value||null,tipo_atividade:$('#na').value||null,tipo_visita:N.vt,observacoes:$('#nob').value.trim()||null,proximo_passo:$('#npp').value.trim()||null,data_retorno:$('#nrt').value||null},ct:[...N.ct],nc,mat:[...N.mat],mrows:N.mat.map(m=>({id:uid(),visita_id:id,material_id:m})),s:{c:[],v:0,vc:0,vm:0}});
aplicaPend();toast(navigator.onLine&&!ST.off?'Visita salva.':'Visita salva no aparelho. Será enviada quando houver internet.');ST.tab='det';ST.id=x.k;render();scrollTo(0,0);sync()}
async function upd(p){const v=ST.V1,o=lerOut(),op=o.find(x=>x.t==='visita'&&x.id===v.id);
if(op)Object.assign(op.row,p);else{const u=o.find(x=>x.t==='upd'&&x.id===v.id&&!x.erro);if(u)Object.assign(u.patch,p);else o.push({t:'upd',oid:uid(),id:v.id,patch:{...p}})}
gravaOut(o);Object.assign(v,p);if(!v.pendente)v._pu=true;paintVis();toast('Atualizado.');sync()}
async function trocaCamp(id){ST.camp=id;try{localStorage.setItem('camp',id)}catch(e){}ST.f={q:'',m:'',t:'',s:''};await iniciar2()}
async function home(user){app.innerHTML='<p class="mut">Carregando...</p>';
const p=await sb.from('perfis').select('nome,papel,ativo,codigo,setor,email,equipes(nome)').eq('id',user.id).maybeSingle();
if(p.error&&netErr(p.error)){const l=lerLast();if(l&&l.uid===user.id){await entraOff(l);return}}
if(p.error||!p.data||p.data.ativo===false){app.innerHTML=`<h1>${p.error?'Algo deu errado':'Acesso não liberado'}</h1><p class="${p.error?'err':''}">${p.error?esc(p.error.message):'Seu login existe, mas ainda não tem perfil de acesso. Avise o administrador.'}</p><button class="btn sec" onclick="sair()">Sair</button>`;return}
ST.perfil={...p.data,equipe:p.data.equipes?.nome,id:user.id};const c=await sb.from('campanhas').select('id,nome,ativa').order('nome',{ascending:false});
if(c.error&&netErr(c.error)){const l=lerLast();if(l&&l.uid===user.id){await entraOff(l);return}}
if(c.error||!c.data.length){app.innerHTML='<h1>Sem campanha</h1><p>Nenhuma campanha cadastrada.</p>';return}
ST.camps=c.data;let sv=null;try{sv=localStorage.getItem('camp')}catch(e){}
ST.camp=(c.data.find(x=>x.id===sv)||c.data.find(x=>x.ativa)||c.data[0]).id;ST.tab=GEST.includes(p.data.papel)?'painel':'hoje';await iniciar2()}
sb.auth.onAuthStateChange((ev,ses)=>{if(ev==='TOKEN_REFRESHED')return;if(ses&&ses.user){if(ST.uid===ses.user.id&&ST.D)return;ST.uid=ses.user.id;home(ses.user)}else{ST.uid=null;ST.D=null;login()}});
(async()=>{const l=lerLast();if(!navigator.onLine&&l){await entraOff(l);return}
try{const r=await sb.auth.getSession();if(!r.data.session)login()}catch(e){if(l)await entraOff(l);else login()}})();
