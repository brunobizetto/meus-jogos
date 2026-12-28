{
const PRIZE={4:'Quadra',5:'Quina',6:'Sena'},CAIXA='https://servicebus2.caixa.gov.br/portaldeloterias/api/megasena/';
const $=i=>document.getElementById(i),p2=n=>String(n).padStart(2,'0');
const esc=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const clean=a=>Array.isArray(a)?[...new Set(a.map(Number).filter(n=>Number.isInteger(n)&&n>0&&n<61))].slice(0,6):[];
let games=JOGOS,drawn=[],conc=CONCURSO,undo=null;
const say=t=>$('save').textContent=t;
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
/* guarda o concurso e as dezenas só neste aparelho */
const KEY='meus-jogos';
function save(ok='Salvo neste aparelho'){
  try{localStorage.setItem(KEY,JSON.stringify({conc,drawn}));say(ok)}catch{say('Este navegador não deixou salvar. Ao fechar, as dezenas somem.')}
}
async function fetchDraw(n){
  say('Buscando na Caixa…');
  try{
    const r=await fetch(CAIXA+n,{signal:AbortSignal.timeout(15000)}),d=await r.json().catch(()=>({})),nums=clean(d.listaDezenas);
    if(d.numero===n&&nums.length===6){conc=n;drawn=nums;undo=null;render();return save(`Resultado oficial de ${d.dataApuracao}`)}
    if(n!==conc){conc=n;drawn=[];undo=null;render();save()}
    say(`O concurso ${n} ainda não tem resultado.`);
  }catch{say('A Caixa não respondeu. Tente de novo ou toque nas dezenas.')}
}
$('get').onsubmit=e=>{e.preventDefault();fetchDraw(+$('conc').value)};
$('keys').onclick=e=>{const n=+e.target.dataset.n;if(!n)return;undo=null;drawn=drawn.includes(n)?drawn.filter(x=>x!==n):[...drawn,n].slice(0,6);render();save()};
$('clear').onclick=()=>{if(drawn.length){undo=drawn;drawn=[]}else{drawn=undo||[];undo=null}render();save()};

/* ---- abrir ---- */
try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&v.conc>0){conc=v.conc;drawn=clean(v.drawn)}}catch{}
$('conc').value=conc;render();
if(drawn.length<6)fetchDraw(conc);
}
