{
const PRIZE={4:'Quadra',5:'Quina',6:'Sena'},CAIXA='https://servicebus2.caixa.gov.br/portaldeloterias/api/megasena/';
const $=i=>document.getElementById(i),p2=n=>String(n).padStart(2,'0');
const esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const clean=a=>Array.isArray(a)?[...new Set(a.map(Number).filter(n=>Number.isInteger(n)&&n>0&&n<61))].slice(0,6):[];
let games=[],drawn=[],conc=0,undo=null,dirty=false,busy=false,open=false,mode='';
const say=t=>$('save').textContent=t,msg=t=>$('msg').textContent=t;
$('keys').innerHTML=Array.from({length:60},(_,i)=>`<button type="button" data-n="${i+1}">${p2(i+1)}</button>`).join('');

/* ---- acertos ---- */
function render(){
  const s=[...drawn].sort((a,b)=>a-b),hits=games.map(g=>g[1].filter(n=>drawn.includes(n)).length),max=Math.max(0,...hits);
  $('draw').innerHTML=Array.from({length:6},(_,i)=>s[i]?`<span class="on">${p2(s[i])}</span>`:'<span></span>').join('');
  $('best').textContent=!s.length?`Aguardando o concurso ${conc}`:max>3?`${PRIZE[max]} no jogo ${hits.map((h,i)=>h===max?i+1:0).filter(Boolean).join(' e ')}!`:`Melhor jogo até agora: ${max} ${max===1?'acerto':'acertos'}`;
  for(const b of $('keys').children){const on=drawn.includes(+b.dataset.n);b.setAttribute('aria-pressed',on);b.disabled=!on&&drawn.length>5}
  $('clear').textContent=undo&&!s.length?'Desfazer':'Limpar';
  $('clear').disabled=!s.length&&!undo;
  $('games').innerHTML=games.map((g,i)=>[...g,i]).sort((a,b)=>hits[b[2]]-hits[a[2]]||a[2]-b[2]).map(([name,ns,i])=>`<li class="${hits[i]>3?'win':''}"><div class="row"><b>Jogo ${i+1}: ${esc(name)}</b><strong>${PRIZE[hits[i]]||hits[i]+(hits[i]===1?' acerto':' acertos')}</strong></div><div class="nums">${ns.map(n=>`<span class="${drawn.includes(n)?'on':''}">${p2(n)}</span>`).join('')}</div></li>`).join('');
}
async function save(ok='Salvo'){
  dirty=true;
  if(busy)return;
  busy=true;say('Salvando…');
  let fail=false;
  while(dirty&&!fail){dirty=false;const r=await sb.from('mega').update({concurso:conc,dezenas:drawn}).eq('id',1).select('id');fail=!!r.error||!r.data?.length}
  busy=false;dirty=false;
  say(fail?'Não salvou. Confira a internet e tente de novo.':ok);
}
async function fetchDraw(n){
  say('Buscando na Caixa…');
  try{
    const r=await fetch(CAIXA+n,{signal:AbortSignal.timeout(15000)}),d=await r.json().catch(()=>({})),nums=clean(d.listaDezenas);
    if(d.numero===n&&nums.length===6){conc=n;drawn=nums;undo=null;render();return save(`Resultado oficial de ${d.dataApuracao}`)}
    if(n!==conc){conc=n;drawn=[];undo=null;render();await save()}
    say(`O concurso ${n} ainda não tem resultado.`);
  }catch{say('A Caixa não respondeu. Tente de novo ou toque nas dezenas.')}
}
$('get').onsubmit=e=>{e.preventDefault();fetchDraw(+$('conc').value)};
$('keys').onclick=e=>{const n=+e.target.dataset.n;if(!n)return;undo=null;drawn=drawn.includes(n)?drawn.filter(x=>x!==n):[...drawn,n].slice(0,6);render();save()};
$('clear').onclick=()=>{if(drawn.length){undo=drawn;drawn=[]}else{drawn=undo||[];undo=null}render();save()};

/* ---- entrar ---- */
const MODES={
  entrar:['Entrar','Entrar','Primeiro acesso: criar senha','Esqueci a senha'],
  criar:['Criar sua senha','Enviar e-mail de confirmação','Já tenho senha',''],
  esqueci:['Receber link para trocar a senha','Enviar link','Voltar',''],
  nova:['Escolha a senha nova','Salvar senha','','']};
function show(m){
  mode=m;const [t,s,a,b]=MODES[m];
  $('login').hidden=false;$('app').hidden=$('top').hidden=true;open=false;
  $('lt').textContent=t;$('send').textContent=s;$('b1').textContent=a;$('b1').hidden=!a;$('b2').textContent=b;$('b2').hidden=!b;
  $('le').hidden=$('email').disabled=m==='nova';$('lp').hidden=$('pass').disabled=m==='esqueci';
  $('pass').autocomplete=m==='entrar'?'current-password':'new-password';$('pass').value='';msg(m==='criar'||m==='nova'?'Use pelo menos 8 caracteres.':'');
}
$('b1').onclick=()=>show(mode==='entrar'?'criar':'entrar');
$('b2').onclick=()=>show('esqueci');
const back=()=>location.origin+location.pathname;
$('login').onsubmit=async e=>{
  e.preventDefault();$('send').disabled=true;msg('Aguarde…');
  const email=$('email').value.trim().toLowerCase(),password=$('pass').value;
  const r=await(mode==='entrar'?sb.auth.signInWithPassword({email,password}):mode==='criar'?sb.auth.signUp({email,password,options:{emailRedirectTo:back()}}):mode==='esqueci'?sb.auth.resetPasswordForEmail(email,{redirectTo:back()}):sb.auth.updateUser({password})).catch(x=>({error:x}));
  $('send').disabled=false;
  if(r.error){const c=r.error.code||'',s=r.error.status;
    return msg(c==='invalid_credentials'?'E-mail ou senha não conferem.':c==='email_not_confirmed'?'Abra o link que chegou no seu e-mail e tente de novo.':c==='weak_password'?'Senha fraca. Use mais caracteres.':c==='same_password'?'Essa já é a senha atual. Escolha outra.':s===429?'Muitas tentativas. Espere um pouco.':'Não deu certo. Confira a internet e tente de novo.')}
  $('pass').value='';
  if(mode==='nova'){mode='';return enter()}
  if(mode==='criar'||mode==='esqueci')msg('Pronto. Se o e-mail estiver certo, o link chega em alguns minutos. Veja também o spam.');
};
async function enter(){
  if(open||mode==='nova')return;open=true;
  const r=await sb.from('mega').select('jogos,concurso,dezenas').eq('id',1).maybeSingle();
  if(!open)return;
  if(r.error||!r.data){show('entrar');msg(r.error?'Não foi possível carregar. Tente de novo.':'Este e-mail não tem acesso.');if(!r.error)await sb.auth.signOut({scope:'local'});return}
  games=r.data.jogos;conc=r.data.concurso;drawn=clean(r.data.dezenas);undo=null;$('conc').value=conc;
  $('login').hidden=true;$('app').hidden=$('top').hidden=false;say('');render();
  if(drawn.length<6)fetchDraw(conc);
}
$('out').onclick=()=>sb.auth.signOut({scope:'local'});
if(!BANCO.url||!window.supabase){$('login').hidden=false;show('entrar');$('send').disabled=true;msg(window.supabase?'O banco ainda não foi ligado.':'Sem internet. Abra de novo quando voltar.')}
else{
  const bad=/error_code=/.test(location.hash);
  var sb=window.supabase.createClient(BANCO.url,BANCO.chave);
  /* o Supabase pede para não chamar o banco dentro deste aviso: por isso o setTimeout */
  sb.auth.onAuthStateChange((ev,ses)=>setTimeout(()=>{
    if(ev==='PASSWORD_RECOVERY')show('nova');
    else if(ses&&(ev==='SIGNED_IN'||ev==='INITIAL_SESSION'))enter();
    else if(!ses&&(ev==='INITIAL_SESSION'||ev==='SIGNED_OUT')){const m=$('msg').textContent;show('entrar');if(bad&&ev==='INITIAL_SESSION')msg('O link venceu ou já foi usado. Peça outro.');else if(m==='Este e-mail não tem acesso.')msg(m)}
  }));
}
}
