
'use strict'
const $=s=>document.querySelector(s)
const dlg=$('#modal')
let app=$('#main')
let blankLedger=new URLSearchParams(location.search).get('history')==='empty'
const defaults=()=>({draft:{value:'1 000',method:'sbp',symbol:'USDT',net:'TRON',rocket:'USDT'},bills:blankLedger?[]:openingLedger(),outcome:'success',initialized:true})
const example=new URLSearchParams(location.search).get('example')==='lolz'
const storageKey=(empty=blankLedger)=>(example?'example-':'')+(empty?'izi-topup-empty-v1':'izi-topup-local-v1')
const scenarios={success:'Успешная оплата',delay:'Задержка зачисления',failed:'Отказ в оплате',expired:'Истёк срок счёта'}
const statuses={waiting:'Ожидает оплаты',processing:'Проверяем платёж',success:'Зачислено',failed:'Платёж отклонён',expired:'Срок истёк',cancelled:'Отменено'}
const banks=[['СберБанк','#079d68'],['Т-Банк','#ffdd2d'],['Альфа-Банк','#fa3330'],['ВТБ','#2065dd'],['Газпромбанк','#28488e'],['Райффайзен Банк','#ffeb13'],['Ozon Банк','#005bff']]
let storageWarning=''
function validBill(b){
  if(!b||typeof b.id!=='string'||!/^\d{8}$/.test(b.id)||!Number.isSafeInteger(b.created)||
    !Number.isFinite(new Date(b.created).getTime())||!Object.hasOwn(methods,b.method)||!Object.hasOwn(statuses,b.status))return false
  if(b.status==='success'&&!Number.isSafeInteger(b.after))return false
  if(b.kind==='withdraw'){
    const dest=b.destination
    return b.method==='sbp'&&b.status==='success'&&Number.isSafeInteger(b.amount)&&b.amount>0&&
      (!dest||(Number.isInteger(dest.bank)&&!!banks[dest.bank]&&/^\d{2}$/.test(dest.last)))
  }
  if(b.status==='waiting'&&!Number.isSafeInteger(b.until))return false
  if(b.status==='processing'&&(!Object.hasOwn(scenarios,b.scenario)||!Number.isSafeInteger(b.finish)))return false
  if(b.coin!=null&&!Object.hasOwn(coins,b.coin))return false
  if(b.method==='crypto'?!coins[b.coin]?.[2].includes(b.network):b.network!=null)return false
  if(b.method==='rocket'&&!rocketCoins.includes(b.coin))return false
  const p=price(b.amount,b.method)
  return p!==null&&p.fee===b.fee&&p.total===b.total
}
function storedWallet(empty){
  try{
    const stored=JSON.parse(sessionStorage.getItem(storageKey(empty)))
    if(stored===null)return null
    if(!Array.isArray(stored.bills)||!stored.bills.every(validBill))throw new Error('Invalid ledger')
    return stored
  }catch{
    storageWarning='Не удалось загрузить сохранённые операции этой вкладки'
    return null
  }
}
function readWallet(){
  const stored=storedWallet(blankLedger)
  if(!stored)return defaults()
  if(!stored.initialized&&!stored.bills.length&&!blankLedger)stored.bills=openingLedger()
  stored.initialized=true
  if(!Object.hasOwn(scenarios,stored.outcome))stored.outcome='success'
  if(!Number.isInteger(stored.hiddenCount)||stored.hiddenCount<0||stored.hiddenCount>stored.bills.length)stored.hiddenCount=0
  const draft=stored.draft
  if(typeof draft?.value!=='string'||!Object.hasOwn(methods,draft.method)||!Object.hasOwn(coins,draft.symbol)||
    !coins[draft.symbol][2].includes(draft.net)||!rocketCoins.includes(draft.rocket))stored.draft=defaults().draft
  return stored
}
let data=readWallet()
let d=data.draft
let storageFailed=false
function save(){
  try{
    sessionStorage.setItem(storageKey(),JSON.stringify(data))
    storageFailed=false
  }catch{
    if(!storageFailed)notify('После перезагрузки изменения не сохранятся')
    storageFailed=true
  }
}
function billId(created){
  let n=created%100000000
  const id=()=>String(n).padStart(8,'0')
  while(data.bills.some(b=>b.id===id()))n=(n+1)%100000000
  return id()
}
const balance=()=>valueOfBalance(data.bills)
const idOf=()=>location.hash.slice(1).split('/')[1]
const page=()=>location.hash.slice(1).split('/')[0]||'wallet'
const current=()=>data.bills.find(b=>b.id===idOf())
const brand=(id,s=28)=>`<img class="brand ${id}" src="assets/${id}.${methods[id].ext}" width="${s}" height="${s}" alt="">`
const coinImg=(name,s=30)=>`<img width="${s}" height="${s}" src="assets/${name}.svg" alt="">`
const button=(txt,act,cl='secondary',extra='')=>`<button type="button" class="${cl}" data-do="${act}" ${extra}>${txt}</button>`
const link=(address,label,cl='')=>`<a href="${address}" class="${cl}" target="_blank" rel="noopener noreferrer">${label}</a>`
function announce(text){
  $('#announcement').textContent=text
}
function showScenario(){
  const control=$('.scenario-control')
  if(!control)return
  control.classList.toggle('custom',data.outcome!=='success')
  control.title='Настройки · '+scenarios[data.outcome]
}
const faq=[
  ['Как считается комиссия?','Комиссия прибавляется к сумме пополнения. Например, по СБП вы заплатите 1 040 ₽, а на баланс поступит 1 000 ₽.'],
  ['Когда придут деньги?','Баланс обновится после подтверждения платежа. Для криптовалюты срок зависит от загрузки сети и проверки перевода.'],
  ['Деньги не пришли. Что делать?','Откройте платёж в кошельке и нажмите «Проверить платёж». Если через 15 минут после списания деньги не поступили, обратитесь в поддержку с номером платежа.']
]

let keyboard=false,closeTimer
document.addEventListener('keydown',e=>{
  keyboard=true
  document.body.classList.add('keyboard')
  const opened=$('header details[open]')
  if(e.key==='Escape'&&!dlg.open&&opened){
    opened.open=false
    opened.querySelector('summary').focus()
  }
},true)
$('.skip').addEventListener('click',e=>{
  e.preventDefault()
  app.querySelector('h1')?.focus()
})
function mouseMode(){
  if(!keyboard)return
  keyboard=false
  document.body.classList.remove('keyboard')
}
document.addEventListener('pointerdown',mouseMode,true)
document.addEventListener('pointermove',e=>{if(keyboard&&e.pointerType==='mouse')mouseMode()},true)
const toast=$('#toast')
let toastTimer,toastLeft=0,toastStart=0,toastHover=false
function runToast(){
  if(toastTimer){
    clearTimeout(toastTimer)
    toastTimer=null
    toastLeft=Math.max(0,toastLeft-(performance.now()-toastStart))
  }
  if(!toast.classList.contains('open')||document.hidden||toastHover)return
  toastStart=performance.now()
  toastTimer=setTimeout(()=>{toastTimer=null;toastHover=false;toast.classList.remove('open')},toastLeft)
}
function notify(msg){
  clearTimeout(toastTimer)
  toastTimer=null
  toastLeft=4000
  toast.textContent=msg
  toast.classList.add('open')
  runToast()
}
toast.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){toastHover=true;runToast()}})
toast.addEventListener('pointerleave',()=>{toastHover=false;runToast()})
document.addEventListener('visibilitychange',runToast)
const help=()=>`<section class="panel help"><h2>Частые вопросы</h2>${faq.map(([q,a],i)=>`<div class="qrow">${button(q+icon('down',18),'faq','question',`aria-expanded="false" aria-controls="a${i}"`)}<div class="answer" id="a${i}" aria-hidden="true"><div><p>${a}</p></div></div></div>`).join('')}</section>`
function site(){
  $('#site').innerHTML=`<div class="wrap"><nav class="utility" aria-label="Справка и проекты">
    ${link('https://izi.market/rules',icon('book',16)+'Правила')}${button(icon('question',16)+'Поддержка','support','plain')}${link('https://izi.market/blog',icon('file',16)+'Блог')}
    <details><summary>Наши проекты${icon('down',15)}</summary><div>${link('https://lolz.team','Lolzteam')}${link('https://lzt.market','Market')}${link('https://zelenka.work','Zelenka.Work')}</div></details><details><summary>Соцсети${icon('down',15)}</summary><div>${link('https://t.me/izimarket','Telegram')}</div></details>
    <span class="space"></span><span><i class="flag"></i>RU</span><span><i class="ruble">₽</i>RUB</span>${link('https://izi.market/sell',icon('plus',17)+'Начать продавать')}
    </nav><nav class="nav" aria-label="Основное меню"><a href="#wallet" aria-label="Кошелёк IziMarket"><img src="assets/logo.svg" height="44" width="44" alt=""></a>
    ${link('https://izi.market/catalog',icon('grid',20)+'Каталог','catalog')}
    <form class="search" role="search" action="https://izi.market/search" target="_blank" rel="noreferrer" autocomplete="off"><button type="submit" aria-label="Найти">${icon('search',21)}</button><input type="search" name="q" aria-label="Поиск товаров" placeholder="Найти товар" required maxlength="100"></form>
    <div class="actions">${link('https://izi.market/chat',icon('chat',21)+'<span class="sr">Сообщения</span>')}${link('https://izi.market/my/purchases',icon('box',21)+'<span class="sr">Мои покупки</span>')}${link('https://izi.market/notifications',icon('bell',21)+'<span class="sr">Уведомления</span>')}</div>
    <div class="account-slot"><a class="account" href="#wallet" aria-label="Открыть кошелёк" aria-describedby="header-money">${icon('wallet',18)}<span id="header-money"></span><img src="assets/avatar.webp" alt="" width="28" height="28"></a></div></nav></div>`
}
const titleRow=(text,back='wallet',backLabel='Кошелёк')=>`<div class="topline"><div>${back?`<a class="back" aria-label="Назад в раздел ${backLabel}" href="#${back}">${icon('back',20)}</a>`:''}<h1 tabindex="-1">${text}</h1></div></div>`
const methodLabel=id=>methods[id].label
const limitsHTML=(id)=>`От ${button(money(minFor(id)),`bound:${minFor(id)}`,'bound',`aria-label="Ввести минимум ${money(minFor(id))}"`)} до ${button(money(maxFor(id)),`bound:${maxFor(id)}`,'bound',`aria-label="Ввести максимум ${money(maxFor(id))}"`)}`
function restrictions(){return '<p class="restriction">Эти деньги можно потратить на покупки.<br>Вывести их нельзя.</p>'}

const quietMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches

// Keep all business values in kopecks. Only the presentation layer rolls digits.
const flowAvailable=!!window.customElements?.get('number-flow')
const fractional=[0,1,2].map(n=>({minimumFractionDigits:n,maximumFractionDigits:n}))
const clockFormat={minimumIntegerDigits:2,useGrouping:false}
const easeDigits='cubic-bezier(.22,.8,.24,1)'
// Cross 9 → 0 in one step. Avoid long spins when replacing a whole amount.
const shortRoll={getDelta(next,old,digit){
  const delta=next-old
  return Math.abs(delta)>digit.length/2?delta-Math.sign(delta)*digit.length:delta
}}
function rollingNumber(el,value,text,{format=fractional[0],prefix='',suffix='',timer=false}={}){
  if(el.textContent===text)return
  if(!flowAvailable||value==null||quietMotion()){
    el.textContent=text
    return
  }
  let counter=el.querySelector('number-flow')
  if(!counter){
    counter=document.createElement('number-flow')
    const typing=el.classList.contains('money-mirror')
    const duration=typing?160:240
    counter.locales='ru-RU'
    counter.transformTiming={duration,easing:easeDigits}
    counter.spinTiming={duration,easing:easeDigits}
    counter.opacityTiming={duration:typing?95:140,easing:'ease-out'}
    if(timer){
      counter.trend=-1
      counter.digits={1:{max:5}}
    }else counter.plugins=[shortRoll]
    el.replaceChildren(counter)
  }
  counter.format=format
  counter.numberPrefix=prefix
  counter.numberSuffix=suffix
  counter.textContent=text
  counter.update(value)
  return counter
}
function rollMoney(el,cents,prefix=''){
  const text=cents==null?'—':prefix+money(cents)
  return rollingNumber(el,cents==null?null:cents/100,text,{
    format:fractional[cents%100?2:0],prefix,suffix:' ₽'
  })
}

function rollQuote(el,total,symbol){
  const {value,text,format,suffix}=coinQuote(total,symbol)
  rollingNumber(el,value,'≈ '+text,{format,prefix:'≈ ',suffix})
}

function bindMoney(field,onEdit){
  const mirror=field.parentElement.querySelector('.money-mirror')
  const stop=()=>field.classList.remove('moving')
  // Only mask a complete amount. The native field always owns the caret and selection.
  let observed
  const reveal=()=>{
    if(!mirror||!flowAvailable)return
    const text=field.value,cents=parseAmount(text)
    if(quietMotion()||cents===null||text.endsWith(',')||/^0\d/.test(text)||field.scrollLeft||
       field.selectionStart!==text.length||field.selectionEnd!==text.length){
      stop()
      mirror.replaceChildren()
      observed=null
      return
    }
    const places=text.split(',')[1]?.length||0
    const counter=rollingNumber(mirror,cents/100,text,{format:fractional[places]})
    if(!counter)return
    if(counter!==observed){
      observed=counter
      counter.addEventListener('animationsstart',()=>{
        if(counter===observed&&mirror.scrollWidth<=mirror.clientWidth)field.classList.add('moving')
      })
      counter.addEventListener('animationsfinish',()=>{if(counter===observed)stop()})
    }
  }
  reveal()
  function update(){
    const {value,selectionStart,selectionEnd,selectionDirection}=field
    const next=groupedAmount(value,selectionStart,selectionEnd)
    if(next.text!==value){
      field.value=next.text
      field.setSelectionRange(next.start,next.end,selectionDirection)
    }
    reveal()
    onEdit(field.value)
  }
  field.addEventListener('beforeinput',e=>{
    if(!e.cancelable||e.isComposing||field.selectionStart!==field.selectionEnd)return
    const range=deletionRange(field.value,field.selectionStart,e.inputType)
    if(!range)return
    e.preventDefault()
    field.setRangeText('',range[0],range[1],'end')
    update()
  })
  field.addEventListener('input',e=>{if(!e.isComposing)update()})
  field.addEventListener('compositionstart',stop)
  field.addEventListener('compositionend',update)
  field.addEventListener('select',()=>{if(field.selectionStart!==field.selectionEnd)stop()})
  field.addEventListener('pointerdown',stop)
  field.addEventListener('scroll',stop)
  field.addEventListener('blur',stop)
  return reveal
}
let replayAmount
function renderDeposit(){
  const outstanding=data.bills.find(b=>isOpen(b))
  app.innerHTML=titleRow('Пополнение баланса')+
    (outstanding?`<a class="pending" href="#pay/${outstanding.id}">${icon('clock',20)}<div><b>${statuses[outstanding.status]} · ${money(outstanding.total)}</b><small>${methodLabel(outstanding.method)} · Открыть платёж</small></div>${icon('right',17)}</a>`:'')+
    `<form id="deposit-form" class="layout" novalidate>
      <section class="panel options">
        <div class="flex amount-row"><label for="amount">Зачислить на баланс</label><span id="limits">${limitsHTML(d.method)}</span></div>
        <div class="amount-wrap"><input id="amount" inputmode="decimal" type="text" placeholder="0" spellcheck="false" maxlength="17" autocomplete="off" aria-describedby="limits problem" data-1p-ignore>
          <span class="money-mirror" aria-hidden="true"></span><div class="currency"><i class="flag"></i>RUB</div></div>
        <div class="flex quick">
          <div class="flex presets">${[500,1000,5000].map(n=>button(money(n*100),`preset:${n*100}`,'chip')).join('')}</div>
        </div>
        <h2 id="methodTitle">Способ оплаты</h2>
        <div role="radiogroup" aria-labelledby="methodTitle" id="methods">${Object.keys(methods).map(id=>`
          <label class="method" data-type="${id}"><input type="radio" name="method" value="${id}" ${id===d.method?'checked':''}>
          ${brand(id,28)}<span class="m-label">${methodLabel(id)}</span><span class="rate"><span class="sr">Комиссия </span>${percent(id)}</span>${selectionMark()}</label>`).join('')}</div>
      </section>
      <aside class="right" aria-label="Расчёт и помощь">
        <section class="panel summary">
        <div class="sum-body">
          <div id="coin-controls" class="coin-slot"></div>
          <number-flow-group class="receipt-values">
          <div class="line"><span>Зачислим</span><b id="credit"></b></div>
          <div class="line"><span>Комиссия <span id="rate"></span></span><b id="fee"></b></div>
          <div class="perforation" aria-hidden="true"></div>
          <div class="line total" aria-live="polite"><span>К оплате</span><strong id="total"></strong></div>
          </number-flow-group>
          <button type="submit" class="primary" id="submit">Перейти к оплате</button>
          ${restrictions()}
        </div></section>
        ${help()}
      </aside>
    </form><span class="sr" id="problem" role="status"></span>`
  const field=$('#amount')
  field.value=d.value=groupedAmount(d.value).text
  let touched=false
  replayAmount=bindMoney(field,value=>{
    d.value=value
    save()
    const n=parseAmount(value)
    refresh(touched||n>maxFor(d.method)||n===null&&!!value)
  })
  field.onfocus=()=>{if(!matchMedia('(pointer:coarse)').matches)field.select()}
  // Don't replace a limit button on blur between pointerdown and click.
  $('#limits').addEventListener('pointerdown',e=>{
    if(e.target.closest('.bound')&&document.activeElement===field)e.preventDefault()
  })
  field.onblur=()=>{
    touched=true
    const amount=parseAmount(d.value)
    if(amount!=null){
      field.value=d.value=format(amount/100)
      save()
    }
    refresh(true)
  }
  $('#methods').onchange=e=>{
    d.method=e.target.value
    save()
    refresh(true)
  }
  $('#deposit-form').onsubmit=e=>{
    e.preventDefault()
    if(page()!=='deposit'||$('#submit').disabled)return
    if(!price(parseAmount(d.value),d.method)){refresh(true);field.focus();return}
    if(outstanding&&isOpen(outstanding)){resumeOrNew(outstanding);return}
    const button=$('#submit')
    if(createBill()){
      button.setAttribute('aria-busy','true')
      button.disabled=true
    }
  }
  refresh(Boolean(d.value))
}
function setAmount(amount){
  const returnToField=keyboard&&$('#limits').contains(document.activeElement)
  d.value=$('#amount').value=format(amount/100)
  replayAmount?.()
  save()
  refresh(true)
  if(returnToField)$('#amount').focus()
}
function renderLimit(id,error,fix){
  const el=$('#limits')
  const k=id+'|'+error
  if(k===el.dataset.key)return
  el.dataset.key=k
  el.classList.toggle('error',Boolean(error))
  el.innerHTML=error?error+(fix?` ${button(money(fix),'bound:'+fix,'bound')}`:''):limitsHTML(id)
  $('#problem').textContent=error+(fix?' '+money(fix):'')
}
function refresh(showError=false){
  const id=d.method, cents=parseAmount(d.value), p=price(cents,id)
  let err='',fix
  if(!p&&showError){
    if(cents===null)err=d.value.trim()?'Например, 1 000,50 ₽':'Введите сумму'
    else if(cents<minFor(id)){err='Минимум';fix=minFor(id)}
    else{err='Максимум';fix=maxFor(id)}
  }
  $('#amount').setAttribute('aria-invalid',Boolean(err))
  renderLimit(id,err,fix)
  document.querySelectorAll('.presets .chip').forEach(btn=>btn.setAttribute('aria-pressed',Number(btn.dataset.do.split(':')[1])===cents))
  const rate=methods[id].fee/100
  rollingNumber($('#rate'),rate,percent(id),{format:fractional[Number.isInteger(rate)?0:1],suffix:'%'})
  rollMoney($('#credit'),p?.amount)
  rollMoney($('#fee'),p?.fee,'+')
  rollMoney($('#total'),p?.total)
  $('#submit').disabled=!p
  // Both methods quote a coin in the receipt. Only a direct transfer has a network.
  const controls=$('#coin-controls')
  const previous=controls.querySelector('.coin-select')
  if(id!=='crypto'&&id!=='rocket'){
    previous?.remove()
    return
  }
  const sym=id==='rocket'?d.rocket:d.symbol
  const networkInvalid=id==='crypto'&&p&&cents<netMin(sym,d.net)
  if(networkInvalid)$('#submit').disabled=true
  if(!previous){
    const contents=coinImg(sym,26)+'<span><b></b><small id="estimate"></small></span>'+icon('down')
    controls.innerHTML=button(contents,'coin','coin-select','aria-haspopup="dialog" aria-describedby="estimate"')
  }
  const picker=controls.querySelector('.coin-select')
  const label=sym+(id==='crypto'?' · '+networkName(d.net):'')
  if(picker.querySelector('b').textContent!==label){
    if(picker.dataset.symbol!==sym)$('#estimate').replaceChildren()
    picker.dataset.symbol=sym
    picker.querySelector('img').src=`assets/${sym}.svg`
    picker.querySelector('b').textContent=label
    picker.setAttribute('aria-label',label+(id==='crypto'?', изменить монету и сеть':', изменить монету'))
  }
  const estimate=$('#estimate')
  estimate.classList.toggle('error',Boolean(networkInvalid))
  if(networkInvalid)estimate.textContent='Минимум для сети '+money(netMin(sym,d.net))
  else if(!p)estimate.textContent=d.value.trim()?'Проверьте сумму':'Введите сумму'
  else rollQuote(estimate,p.total,sym)
}


const isOpen=b=>b.status==='waiting'||b.status==='processing'
const date=t=>new Date(t).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const row=(k,v,cls='')=>`<div class="line ${cls}"><span>${k}</span><b>${v}</b></div>`
const billName=b=>methodLabel(b.method)+(b.coin?' · '+b.coin:'')
function invalidateExpired(){
  let changed=false
  for(const b of data.bills)if(b.status==='waiting'&&b.until<=Date.now()){b.status='expired';changed=true}
  if(changed)save()
  return changed
}
function go(path,replace=false){
  if(replace)history.replaceState(null,'','#'+path)
  else if(location.hash!=='#'+path)history.pushState(null,'','#'+path)
  render()
}
function createBill(){
  const p=price(parseAmount(d.value),d.method)
  if(!p||data.bills.some(isOpen)||(d.method==='crypto'&&p.amount<netMin(d.symbol,d.net)))return
  const created=Date.now(),id=billId(created)
  const coin=d.method==='crypto'?d.symbol:d.method==='rocket'?d.rocket:null
  const bill={...p,id,created,until:created+1800000,method:d.method,coin,network:d.method==='crypto'?d.net:null,status:'waiting'}
  flowFilter='all'
  data.bills.unshift(bill)
  save()
  go('pay/'+id)
  return true
}
function resumeOrNew(b){
  dialog('Есть незавершённый платёж',`<p>Вы уже создали счёт на ${money(b.total)} через ${methodLabel(b.method)}. ${b.status==='processing'?'Дождитесь зачисления.':'Можно вернуться к нему или отменить и создать новый.'}</p>`+
  button('Открыть платёж','resume:'+b.id,'primary')+(b.status==='waiting'?button('Отменить старый и создать новый','replace:'+b.id,'secondary'):''))
}
function qr(){
 // Illustration only. No account data, link or payment payload.
 let ink='',seed=859
 for(let y=0;y<33;y++)for(let x=0;x<33;x++){
   if((x<8&&y<8)||(x>24&&y<8)||(x<8&&y>24)||(x>=12&&x<=20&&y>=12&&y<=20))continue
   seed=seed*16807%2147483647
   if(seed%2===0)ink+=`M${x} ${y}h1v1h-1Z`
 }
 return `<div class="qr"><svg viewBox="-2 -2 37 37" aria-label="QR-код без платёжных данных" role="img"><path d="${ink}" fill="#151516"/>${[[0,0],[26,0],[0,26]].map(([x,y])=>`<g transform="translate(${x} ${y})"><rect width="7" height="7" rx="1.25"/><rect x="1" y="1" width="5" height="5" fill="white" rx=".7"/><rect x="2" y="2" width="3" height="3" rx=".6"/></g>`).join('')}</svg><img src="assets/logo.svg" height="40" width="40" alt=""></div>`
}
const timeLeft=b=>{
  const n=Math.max(Math.ceil((b.until-Date.now())/1000),0)
  return [Math.floor(n/60),n%60].map(n=>String(n).padStart(2,'0')).join(':')
}
const clock=()=>`<span class="time">${icon('clock',15)}<span id="clock"><span></span>:<span></span></span></span>`
function updateClock(b){
  const el=$('#clock')
  if(!el||b?.status!=='waiting')return
  const time=timeLeft(b)
  if(time===el.textContent)return
  time.split(':').forEach((part,i)=>rollingNumber(el.children[i],Number(part),part,{format:clockFormat,timer:true}))
}

const copyMark=size=>`<span class="copy-mark" aria-hidden="true">${icon('copy',size)}${icon('check',size)}</span>`
const copyLine=(label,value)=>`<div class="copy-row"><small>${label}</small>${button(`<b>${value}</b>${copyMark(17)}`,'copy','copy-field',`aria-label="Скопировать ${label==='Сумма перевода'?'сумму перевода':label.toLowerCase()}" data-copy="${value}"`)}</div>`

function operationArt(b,state){
  const graphic=state==='waiting'
    ?`<span class="op-source">${brand(b.method,32)}</span>${transferGlyph()}<span class="op-target"><img src="assets/logo.svg" width="36" height="36" alt=""></span>`
    :`<span class="op-symbol">${operationGlyph(state)}</span>`
  return `<div class="op-art ${state}" aria-hidden="true">${graphic}</div>`
}
function operationAmount(cents){
  const [whole,part]=format(cents/100).split(',')
  return `${whole}${part?`<span>,${part}</span>`:''} ₽`
}
function printedReceipt(b,lines,copy){
  const out=b.kind==='withdraw'
  const totalLabel=out?'Сумма вывода':b.status==='waiting'?'К оплате':
    b.status==='processing'?'Итого':b.status==='success'?'Оплачено':'Сумма счёта'
  const idLabel=out?'Номер операции':'Номер платежа'
  return `<div class="op-lines" role="group" aria-label="Детали операции">
    <div class="printer-slot" aria-hidden="true"></div>
    <div class="print-window">
      <div class="print-sheet">
        ${lines}
        <div class="perforation" aria-hidden="true"></div>
        ${row(totalLabel,money(out?b.amount:b.total),'print-total')}
        ${row(idLabel,copy,'print-number')}
      </div>
    </div>
  </div>`
}
function operation(b,label,lines,extra,actions){
  const out=b.kind==='withdraw', state=b.status
  const title=out?'Вывод средств':'Пополнение'
  const back=`<a class="back" aria-label="В кошелёк" href="#wallet">${icon('back',20)}</a>`
  const helpButton=out?'':button(icon('question',20),'support','op-help','aria-label="Помощь с платежом" title="Помощь с платежом"')
  const copy=button(`<span>№ <span class="print-id">${b.id}</span></span>`+copyMark(15),'copy','copy-id',`aria-label="Скопировать номер ${out?'операции':'платежа'} ${b.id}" data-copy="${b.id}"`)
  const meta=b.status==='waiting'?clock():`<time datetime="${new Date(b.created).toISOString()}">${date(b.created)}</time>`
  const amount=out?b.amount:b.total
  app.innerHTML=`<div class="narrow">
    <div class="topline"><div>${back}<h1 tabindex="-1">${title}</h1></div><div class="op-meta">${meta}${helpButton}</div></div>
    <section class="operation ${state}" data-method="${b.method}" data-bill="${b.id}" data-stage="${state}" aria-labelledby="op-label">
      <div class="op-paper" aria-hidden="true"><div class="op-fill"></div><div class="op-end"></div></div>
      <div class="op-visual">${operationArt(b,state)}</div>
      <div class="op-amount"><span class="sr">${out?'Сумма вывода':state==='success'?'Списали с комиссией':'Сумма счёта'}</span>${operationAmount(amount)}</div>
      <h2 class="op-label" id="op-label">${label}</h2>
      ${printedReceipt(b,lines,copy)}
      <div class="op-bottom">${extra}<div class="op-actions">${actions}</div></div>
    </section>
  </div>`
}
function chargeRows(b){
  const closed=['expired','failed','cancelled'].includes(b.status)
  const credit=b.status==='success'?'Зачислено':closed?'Пополнение':'Зачислим'
  return row('Способ',brand(b.method,20)+billName(b))+
    (b.network?row('Сеть',networkName(b.network)):'')+
    row(credit,money(b.amount))+
    row(`Комиссия ${percent(b.method)}`,'+'+money(b.fee))
}
const hint=text=>`<p class="op-hint">${text}</p>`
function paymentControls(b){
  const {method:id,total,coin,network}=b
  let extra='',action
  if(id==='lolz'){
    extra=`<div class="op-more">${row('Баланс LolzTeam',money(45000000))}${row('После оплаты',money(45000000-total))}</div>`
    action=button('Подтвердить оплату','pay','primary')
  }else if(id==='sbp'){
    extra=qr()+hint('Отсканируйте QR-код в приложении банка или выберите банк ниже.')
    action=button('Выбрать банк','banks','primary')
  }else if(id==='crypto'){
    extra=`<div class="op-more">
      ${copyLine('Сумма перевода',quantity(total,coin))}${copyLine('Адрес кошелька',`${coin}-${network.replace(' ','-').toUpperCase()}-${b.id}`)}</div>
      <div class="alert">${icon('warn',17)}<span>В другой сети деньги могут потеряться. Проверка AML может задержать перевод.</span></div>`
    action=button('Я отправил перевод','pay','primary')
  }else{
    const bot=methodLabel(id)
    extra=id==='bot'?hint('Выберите валюту и подтвердите оплату в боте.'):
      `<div class="op-more">${row('С баланса xRocket','≈ '+quantity(total,coin))}</div>`
    action=button(icon('tg',18)+'Открыть '+bot,'telegram','primary')
  }
  return {extra,actions:action+`<div class="op-links">${button('Проверить платёж','check','text-btn')}${button('Отменить счёт','cancel','text-btn')}</div>`}
}
function renderPayment(b){
  const s=b.status
  const label={success:'Платёж прошёл',cancelled:'Счёт отменён',expired:'Срок оплаты истёк'}[s]||statuses[s]
  const info={
    processing:'Повторно платить не нужно. Результат появится здесь и в кошельке.',
    failed:'Попробуйте ещё раз или смените способ оплаты.',
    expired:'Создайте новый счёт. Сумма и способ оплаты сохранены.',
    cancelled:'Для пополнения создайте новый счёт.'
  }
  let extra=info[s]?hint(info[s]):''
  const wallet=button('В кошелёк','wallet','primary')
  let actions
  if(s==='waiting'){
    const controls=paymentControls(b)
    extra=controls.extra
    actions=controls.actions
  }else if(s==='success'){
    extra=`<div class="op-more">${row('Баланс после операции',money(b.after))}</div>`
    actions=wallet+button('Пополнить ещё','edit','text-btn')
  }else if(s==='processing'){
    actions=wallet+(b.scenario==='delay'?button('Проверить платёж','check','text-btn'):'')
  }else{
    actions=button(s==='failed'?'Попробовать снова':'Создать новый счёт','retry','primary')+
      button('Изменить сумму или способ','edit','text-btn')
  }
  operation(b,label,chargeRows(b),extra,actions)
}

const available=()=>withdrawable(data.bills)
const flowNames={all:'Все',in:'Пополнения',out:'Выводы'}
let flowFilter='all'
const flow=b=>b.kind==='withdraw'?'out':'in'
const dayLabel=timestamp=>{
  const day=new Date(timestamp), now=new Date(), yesterday=new Date(now)
  yesterday.setDate(now.getDate()-1)
  if(day.toDateString()===now.toDateString())return 'Сегодня'
  if(day.toDateString()===yesterday.toDateString())return 'Вчера'
  return day.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:day.getFullYear()!==now.getFullYear()?'numeric':undefined})
}
const directionIcon=k=>`<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.5v3A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5v-3"/><path d="${k==='out'?'M12 14.25V3.75m-4 4 4-4 4 4':'M12 3.75v10.5m-4-4 4 4 4-4'}"/></svg>`
function walletEntry(b){
  const outgoing=flow(b)==='out',complete=b.status==='success'
  const title=outgoing?'Вывод по СБП':billName(b)
  const time=new Date(b.created).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})
  const label=complete?(outgoing?(recipientBank(b)||'Выполнено'):'Пополнение'):statuses[b.status]
  const sign=complete?(outgoing?'−':'+'):''
  return `<a class="entry ${b.status} ${flow(b)}" href="#${outgoing?'status':'pay'}/${b.id}">
      ${brand(b.method,26)}
      <span class="entry-title" title="${title}">${title}</span>
      <small class="entry-state">${label}</small>
      <span class="entry-price">${sign}${money(b.amount)}</span>
      <time class="entry-time" datetime="${new Date(b.created).toISOString()}">${time}</time>
    </a>`
}
function renderEmptyLog(container,filter){
  const [title,subtitle]={
    all:['Операций пока нет','Здесь появятся пополнения и выводы средств.'],
    in:['Пополнений пока нет','После пополнения здесь появятся сумма и статус платежа.'],
    out:['Выводов пока нет','Здесь появится история выводов с баланса.']
  }[filter]
  const outgoing=filter==='out'
  // Keep the paper moving through filter changes.
  if(!container.querySelector('.log-empty')){
    container.innerHTML=`<div class="log-empty">${transactionReceipt()}<h3></h3><p></p>${button('','','secondary')}</div>`
  }
  const empty=container.querySelector('.log-empty')
  empty.dataset.filter=filter
  empty.querySelector('h3').textContent=title
  empty.querySelector('p').textContent=subtitle
  const action=empty.querySelector('button')
  action.dataset.do=outgoing?'withdraw':'deposit'
  action.innerHTML=directionIcon(outgoing?'out':'in')+(outgoing?'Вывести средства':'Пополнить баланс')
}

const filterEase='cubic-bezier(.22,.75,.22,1)'
function selectFilter(animate){
  const group=$('.filters')
  let pill=group.querySelector('.filter-pill')
  const start=animate&&pill?.getBoundingClientRect()
  if(!pill){
    pill=document.createElement('span')
    pill.className='filter-pill'
    pill.setAttribute('aria-hidden','true')
  }
  pill.getAnimations().forEach(a=>a.cancel())
  for(const tab of group.querySelectorAll('button')){
    const selected=tab.dataset.do==='filter:'+flowFilter
    tab.setAttribute('aria-pressed',selected)
    if(selected)tab.append(pill)
  }
  if(!start)return
  const end=pill.getBoundingClientRect()
  // Move only the highlight. Its real size follows the active button on resize.
  const scale=start.width/end.width
  pill.animate([
    {transform:`translateX(${start.left-end.left}px) scaleX(${scale})`,borderRadius:`${8/scale}px / 8px`},
    {transform:'none',borderRadius:'8px'}
  ],{duration:230,easing:filterEase})
}
function revealLedger(container,oldList,currentList,startHeight){
  const finishHeight=currentList.getBoundingClientRect().height
  if(startHeight!==finishHeight){
    container.animate([{height:startHeight+'px'},{height:finishHeight+'px'}],{duration:240,easing:filterEase})
  }
  // An unchanged prefix (e.g. today's deposits) must not blink when filtered.
  const oldRows=oldList.querySelectorAll('h3,.entry')
  const newRows=currentList.querySelectorAll('h3,.entry')
  for(let i=0;i<Math.min(oldRows.length,newRows.length);i++){
    const a=oldRows[i],b=newRows[i]
    if(a.tagName!==b.tagName||(a.href||a.textContent)!==(b.href||b.textContent))break
    a.style.visibility='hidden'
    b.classList.add('stationary')
  }
  oldList.classList.add('ledger-leaving')
  oldList.inert=true
  oldList.setAttribute('aria-hidden','true')
  const exit=oldList.animate([{opacity:1},{opacity:0}],{duration:90,easing:'ease-out',fill:'forwards'})
  exit.finished.then(()=>oldList.remove(),()=>oldList.remove())
  const fresh=currentList.querySelectorAll(':is(h3,.entry):not(.stationary)')
  const enter=el=>el.animate([{opacity:0,transform:'translateY(3px)'},{opacity:1,transform:'none'}],
    {duration:170,delay:55,easing:filterEase,fill:'backwards'})
  if(!currentList.querySelector('.stationary'))enter(currentList)
  else{
    const visible=[]
    for(const row of fresh){
      if(row.getBoundingClientRect().top>=innerHeight+30)break
      visible.push(row)
    }
    visible.forEach(enter)
  }
}
const ledgerPageSize=50
function refreshLog(filter=flowFilter,index=0){
  const container=$('.ledger-rows')
  const animate=filter!==flowFilter&&!keyboard&&!quietMotion()&&!document.hidden&&!!container.animate
  flowFilter=filter
  const entries=blankLedger&&data.hiddenCount?data.bills.slice(0,-data.hiddenCount):data.bills
  const matches=flowFilter==='all'?entries:entries.filter(b=>flow(b)===flowFilter)
  const pages=Math.ceil(matches.length/ledgerPageSize)
  const rows=matches.slice(index*ledgerPageSize,(index+1)*ledgerPageSize)
  const groups=new Map()
  for(const item of rows){
    const k=dayLabel(item.created)
    if(!groups.has(k))groups.set(k,[])
    groups.get(k).push(item)
  }
  selectFilter(animate)
  container.querySelector('.ledger-leaving')?.remove()
  const oldList=container.firstElementChild
  const startHeight=animate?container.getBoundingClientRect().height:0
  if(oldList){
    // Keep the filters under the pointer if a short tab would clamp scroll.
    // The reserved space belongs to the page, outside the visible card.
    const wallet=container.closest('.wallet-page')
    const bounds=wallet.getBoundingClientRect()
    wallet.style.minHeight=Math.min(bounds.height,Math.max(0,innerHeight-bounds.top))+'px'
  }
  container.getAnimations().forEach(a=>a.cancel())
  if(!rows.length&&oldList?.querySelector('.log-empty')){
    renderEmptyLog(oldList,flowFilter)
    if(animate)for(const text of oldList.querySelectorAll('h3,p'))text.animate([{opacity:.4},{opacity:1}],{duration:170,easing:filterEase})
    return
  }
  const list=document.createElement('div')
  list.className='ledger-items'
  if(rows.length)list.innerHTML=[...groups.entries()].map(([day,entries])=>
    `<section class="day"><h3>${day}</h3>${entries.map(walletEntry).join('')}</section>`).join('')
  else renderEmptyLog(list,flowFilter)
  if(pages>1){
    const pager=document.createElement('nav')
    pager.className='ledger-pager'
    pager.setAttribute('aria-label','Страницы операций')
    pager.innerHTML=button('Назад','ledger:'+(index-1),'chip',index===0?'disabled':'')+
      '<span>'+(index+1)+' из '+pages+'</span>'+
      button('Дальше','ledger:'+(index+1),'chip',index+1>=pages?'disabled':'')
    list.append(pager)
  }
  if(animate&&oldList){
    oldList.getAnimations({subtree:true}).forEach(a=>a.cancel())
    container.append(list)
    revealLedger(container,oldList,list,startHeight)
  }else container.replaceChildren(list)
}
// On return from a payment, roll from the last displayed balance, never from zero.
let lastFunds=[balance(),available()]
function renderWallet(){
  app.innerHTML=`<div class="wallet-page">
    <h1 class="sr" tabindex="-1">Кошелёк</h1>
    <section class="panel funds">
      <div class="funds-value"><h2>Баланс</h2><strong id="wallet-balance"></strong>
      <small>Доступно для вывода <b id="wallet-available"></b></small></div>
      <div class="wallet-actions">
        ${button(directionIcon('in')+'Пополнить','deposit','primary')}
        ${button(directionIcon('out')+'Вывести','withdraw','secondary')}
      </div>
    </section>
    <section class="panel log">
      <div class="log-header"><h2>Операции</h2><div class="filters" role="group" aria-label="Показать операции">
      ${Object.entries(flowNames).map(([k,v])=>button(v,'filter:'+k,'filter')).join('')}</div></div>
      <div class="ledger-rows"></div>
    </section>
  </div>`
  refreshFunds()
  refreshLog()
}
function refreshFunds(){
  const funds=[balance(),available()]
  const counters=[$('#wallet-balance'),$('#wallet-available')]
  counters.forEach((el,i)=>{
    if(lastFunds[i]!==funds[i])rollMoney(el,lastFunds[i])
    rollMoney(el,funds[i])
  })
  lastFunds=funds
}

let payout=null
const recipientBank=b=>banks[b.destination?.bank]?.[0]
function payoutRows(b){
  const destination=b.destination
  const name=recipientBank(b)
  return row('Способ',brand('sbp',21)+'СБП')+(name?row('Банк',name):'')+
     (destination?.last?row('Телефон','+7 ••• ••• •• '+destination.last):'')
}
function startWithdrawal(resume=false){
  const limit=available()
  if(!limit){
    dialog('Вывод средств',`<p>Средств для вывода пока нет. Деньги от пополнений можно потратить только на покупки.</p>${button('Понятно','close','secondary')}`)
    return
  }
  if(!resume||!payout)payout={amount:'',phone:'',bank:null}
  const dest=banks[payout.bank]
  dialog('Вывод средств',`<form id="withdraw-form" novalidate autocomplete="off">
    <div class="flex amount-row"><label for="withdraw-amount">Сумма вывода</label>
      ${button('Вывести всё','max-out','bound')}</div>
    <div class="amount-wrap"><input id="withdraw-amount" inputmode="decimal" type="text" placeholder="0" autocomplete="off" maxlength="24" aria-describedby="out-note">
      <span class="money-mirror" aria-hidden="true"></span><div class="currency">₽</div></div>
    <small id="out-note" role="status"></small>
    <div class="payout-destination">
      <h3>${brand('sbp',20)}Вывод по СБП</h3>
      <div class="phone-label"><label for="payout-phone">Номер телефона</label>
        <small id="phone-error" class="error" role="status"></small></div>
      <input id="payout-phone" type="tel" inputmode="tel" maxlength="25" autocomplete="off" placeholder="+7 (000) 000-00-00" aria-describedby="phone-error" required>
      <label for="payout-bank">Банк получателя</label>
      ${button(`${dest?bankSymbol(dest):''}<span>${dest?dest[0]:'Выберите банк'}</span>${icon('down',18)}`,'out-bank','recipient'+(dest?' selected':''),'id="payout-bank" aria-haspopup="dialog"')}
    </div>
    <button class="primary" type="submit" disabled>Продолжить</button>
    </form>`)
  const field=$('#withdraw-amount'),note=$('#out-note'),form=$('#withdraw-form')
  const phone=$('#payout-phone'),error=$('#phone-error')
  field.value=payout.amount
  phone.value=payout.phone
  let touched=resume&&!!phone.value
  const sync=()=>{
    payout.amount=field.value
    payout.phone=phone.value
    const n=parseAmount(field.value),valid=n!==null&&n>0&&n<=limit
    note.textContent=n>limit?'Можно вывести до '+money(limit):!valid&&field.value?'Укажите сумму от 0,01 ₽':'Доступно для вывода '+money(limit)
    note.classList.toggle('error',!!field.value&&!valid)
    field.setAttribute('aria-invalid',!!field.value&&!valid)
    const validNumber=validPhone(sbpDigits(phone.value))
    const invalid=!!phone.value&&!validNumber&&touched
    phone.setAttribute('aria-invalid',invalid)
    error.textContent=invalid?'Формат +7 9ХХ ХХХ-ХХ-ХХ':''
    form.querySelector('button[type=submit]').disabled=!(valid&&validNumber&&dest)
  }
  const motion=bindMoney(field,sync)
  phone.oninput=()=>{
    const clean=phone.value.replace(/[^\d+()\s‑-]/g,'')
    if(clean!==phone.value)phone.value=clean
    if(validPhone(sbpDigits(phone.value))&&phone.selectionStart===phone.value.length)phone.value=formatPhone(sbpDigits(phone.value))
    sync()
  }
  phone.onblur=()=>{
    touched=true
    const number=sbpDigits(phone.value)
    if(validPhone(number))phone.value=formatPhone(number)
    sync()
  }
  form.querySelector('[data-do="max-out"]').onclick=()=>{field.value=format(limit/100);motion();sync()}
  form.onsubmit=e=>{
    e.preventDefault()
    const n=parseAmount(field.value)
    if(n>0&&n<=available()&&validPhone(sbpDigits(phone.value))&&dest)confirmWithdrawal(n)
  }
  sync()
  if(resume&&keyboard)$('#payout-bank').focus()
  else if(!resume&&matchMedia('(pointer:fine)').matches)field.focus()
}
function confirmWithdrawal(n){
  dialog('Проверьте вывод',`<div class="receipt">
      ${row('Способ',brand('sbp',21)+'СБП')}${row('Телефон',formatPhone(sbpDigits(payout.phone)))}
      ${row('Банк',banks[payout.bank][0])}
      ${row('Сумма',money(n),'receipt-total')}${row('Останется на балансе',money(balance()-n),'remaining')}</div>
      ${button('Вывести '+money(n),'confirm-out:'+n,'primary')}
      ${button('Отмена','close','text-btn')}`,'withdraw:resume')
}
function debit(n){
  if(page()!=='wallet'||!dlg.open||!payout||!banks[payout.bank]||!validPhone(sbpDigits(payout.phone))||
      !Number.isSafeInteger(n)||n<=0||n>available()||parseAmount(payout.amount)!==n)return
  const created=Date.now(),id=billId(created)
  const destination={bank:payout.bank,last:sbpDigits(payout.phone).slice(-2)}
  const item={kind:'withdraw',status:'success',method:'sbp',id,created,amount:n,after:balance()-n,destination}
  payout=null
  data.bills.unshift(item)
  flowFilter='all'
  save()
  go('status/'+id)
}

function renderWithdrawal(b){
  operation(b,'Деньги выведены',payoutRows(b),
    `<div class="op-more">${row('Баланс после операции',money(b.after))}</div>`,
    button('В кошелёк','wallet','primary'))
}
const receiptEase='cubic-bezier(.22,.82,.22,1)'
function animatePage(previous,from,oldHeight,scrollOffset){
  if(!from||keyboard||quietMotion()||document.hidden||!app.animate)return
  const to=app.dataset.view
  const oldBill=previous.querySelector('.operation'),next=app.querySelector('.operation')
  const same=oldBill&&next&&oldBill.dataset.bill===next.dataset.bill
  if(!same){
    if(from===to&&!next)return
    const back=to==='wallet'||(to==='deposit'&&oldBill)
    app.animate([{opacity:0,transform:`translateX(${back?-14:14}px)`},{opacity:1,transform:'none'}],
      {duration:220,easing:receiptEase})
    return
  }
  if(scrollOffset>0){
    app.animate([{transform:'translateY(-'+scrollOffset+'px)'},{transform:'none'}],
      {duration:240,easing:receiptEase})
  }
  if(next.dataset.stage===oldBill.dataset.stage)return
  // Only decorative art survives the outgoing page. Never duplicate actions, IDs or timers.
  const leaving=oldBill.querySelector('.op-visual > .op-art:not(.leaving)')
  leaving.classList.add('leaving')
  next.querySelector('.op-visual').append(leaving)
  const exit=leaving.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.86)'}],
    {duration:120,easing:'ease-out',fill:'forwards'})
  exit.finished.then(()=>leaving.remove(),()=>leaving.remove())
  const incoming=next.querySelector('.op-art:not(.leaving)')
  // Acknowledge a new credit once. Opening a saved receipt stays quiet.
  const credited=to==='pay'&&oldBill.dataset.stage==='processing'&&next.dataset.stage==='success'
  if(credited)incoming.classList.add('credited')
  incoming.animate([{opacity:0,transform:credited?'scale(.96)':'scale(.88)'},{opacity:1,transform:'scale(1)'}],
    {duration:210,delay:30,easing:receiptEase,fill:'backwards'})
  const parts=next.dataset.method==='lolz'
    ?'.op-label,.op-bottom > :not(.op-actions),.op-actions > :not(.primary)'
    :'.op-label,.op-bottom'
  if(next.dataset.method==='lolz'){
    const cta=next.querySelector('.op-actions .primary')
    if(cta.textContent!==oldBill.querySelector('.op-actions .primary').textContent){
      const label=document.createElement('span')
      label.append(...cta.childNodes)
      cta.append(label)
      label.animate([{opacity:.12,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:180,easing:receiptEase})
    }
  }
  for(const node of next.querySelectorAll(parts)){
    node.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
      {duration:200,easing:receiptEase})
  }
  const delta=oldHeight-next.offsetHeight
  const fill=next.querySelector('.op-fill')
  if(delta&&fill.offsetHeight){
    // Isolate the curved end cap from the stretchable centre of the paper.
    fill.animate([{transform:`scaleY(${1+delta/fill.offsetHeight})`},{transform:'scaleY(1)'}],
      {duration:240,easing:receiptEase})
    next.querySelector('.op-end').animate([{transform:`translateY(${delta}px)`},{transform:'none'}],
      {duration:240,easing:receiptEase})
  }
}
let pageTransition
function render(){
  pageTransition?.skipTransition()
  pageTransition=null
  const from=app.dataset.view,to=page()
  const sameBill=current()&&app.querySelector('.operation')?.dataset.bill===idOf()
  if(!from||from===to||sameBill||!document.startViewTransition||document.hidden||keyboard||quietMotion()||dlg.open){
    mountPage(false)
    return
  }
  const direction=to==='wallet'||(to==='deposit'&&from!=='wallet')?-1:1
  document.documentElement.style.setProperty('--page-step',direction*14+'px')
  const transition=document.startViewTransition(()=>{
    if(pageTransition===transition)mountPage(true)
  })
  pageTransition=transition
  transition.finished.finally(()=>{if(pageTransition===transition)pageTransition=null})
}
function mountPage(nativeTransition){
  invalidateExpired()
  closeDialog(true)
  const b=current()
  // Old status links open the same payment, without adding a history entry.
  if(b&&page()==='status'&&b.kind!=='withdraw')history.replaceState(null,'','#pay/'+b.id)
  const previous=app,from=app.dataset.view
  const oldBill=app.querySelector('.operation')
  const oldHeight=oldBill?oldBill.querySelector('.op-end').getBoundingClientRect().bottom-oldBill.getBoundingClientRect().top:0
  const scrollOffset=window.scrollY
  const next=app.cloneNode(false)
  app.replaceWith(next)
  app=next
  rollMoney($('#header-money'),balance())
  if(page()==='wallet')renderWallet()
  else if(b&&(page()==='pay'||page()==='status')){
    if(b.kind==='withdraw')renderWithdrawal(b)
    else renderPayment(b)
  }
  else if(['pay','status'].includes(page())){
    app.innerHTML='<div class="narrow">'+titleRow('Операция не найдена')+
      '<section class="panel empty"><p>В этой вкладке нет такого чека. Откройте операцию из истории кошелька.</p>'+
      button('В кошелёк','wallet','text-btn')+'</section></div>'
  }
  else{
    if(page()!=='deposit')history.replaceState(null,'','#deposit')
    renderDeposit()
  }
  app.dataset.view=page()
  const receipt=app.querySelector('.op-lines')
  // Issue a ticket on opening a bill. Do not eject the same paper again
  // when its status changes, on timer ticks or on return from confirmation.
  if(receipt&&oldBill?.dataset.bill!==b.id&&!keyboard&&!quietMotion()&&!document.hidden){
    const sheet=receipt.querySelector('.print-sheet')
    const done=()=>receipt.classList.remove('printing','page-entry')
    sheet.addEventListener('animationend',done,{once:true})
    sheet.addEventListener('animationcancel',done,{once:true})
    if(nativeTransition)receipt.classList.add('page-entry')
    receipt.classList.add('printing')
  }
  updateClock(b)
  scheduleBill()
  showScenario()
  const heading=app.querySelector('h1').textContent
  const status=app.querySelector('.op-label')?.textContent
  document.title=(status?status+' · ':'')+heading+' — IziMarket'
  announce(status||'')
  scrollTo(0,0)
  if(keyboard)app.querySelector('h1').focus({preventScroll:true})
  if(!nativeTransition)animatePage(previous,from,oldHeight,scrollOffset)
}

let networkResize
function dialog(title,html,back='',type=''){
  clearTimeout(closeTimer)
  const switchingNetwork=dlg.open&&(back==='coin:back'||dlg.classList.contains('network-picker'))
  const fromHeight=switchingNetwork&&!keyboard&&!quietMotion()?dlg.offsetHeight:0
  if(networkResize){
    networkResize.cancel()
    networkResize=null
  }
  dlg.className=type
  dlg.innerHTML=`<div class="dlg-header">${back?button(icon('back',20),back,'icon-btn','aria-label="Назад"'):''}<h2 id="modal-heading" tabindex="-1">${title}</h2>${button(icon('close',18),'close','icon-btn','aria-label="Закрыть"')}</div><div class="body">${html}</div>`
  // Decide how to enter only on open. Typing followed by a tap must not
  // restart the sheet animation between pointerdown and click.
  if(!dlg.open){
    dlg.toggleAttribute('data-instant',keyboard)
    dlg.showModal()
  }
  else if(!keyboard&&!matchMedia('(prefers-reduced-motion: reduce)').matches)dlg.querySelector('.body').animate([{opacity:.55,transform:'translateX(6px)'},{opacity:1,transform:'none'}],{duration:180,easing:'cubic-bezier(.19,1,.22,1)'})
  $('#modal-heading').focus({preventScroll:true})
  const field=dlg.querySelector('input[type=search]')
  const list=dlg.querySelector('.picker-list,.netlist')
  if(list){
    // Let short lists fit the content without jumping between picker steps.
    const height=dlg.offsetHeight
    if(fromHeight&&height!==fromHeight){
      networkResize=dlg.animate([{height:fromHeight+'px'},{height:height+'px'}],{duration:220,easing:filterEase})
      networkResize.onfinish=()=>{networkResize=null;updateListEdges(list)}
    }
    list.onscroll=()=>updateListEdges(list)
    updateListEdges(list)
  }
  if(field&&matchMedia('(pointer:fine)').matches)field.focus()
  dlg.scrollTop=0
}
function closeDialog(instant=false){
  payout=null
  clearTimeout(closeTimer)
  if(!dlg.open)return
  if(instant||keyboard||matchMedia('(prefers-reduced-motion: reduce)').matches){dlg.close();return}
  dlg.classList.add('closing')
  closeTimer=setTimeout(()=>dlg.close(),145)
}
const choices=(key,label,sub,image='',checked)=>button(`${image}<span><b>${label}</b>${sub?`<small>${sub}</small>`:''}</span>${checked?icon('check',19):icon('right',16)}`,key,'choice'+(checked?' chosen':''),checked==null?'':`aria-pressed="${checked}"`)
function settings(){
  const manual=blankLedger?data:storedWallet(true)
  const mode=!blankLedger?'days':data.bills.length===(data.hiddenCount||0)?'empty':'own'
  const historyModes={days:'За разные дни',empty:'Без операций'}
  if(manual?.bills.length)historyModes.own='Мои операции'
  const options=(label,action,items,active)=>`<h3 class="option-heading">${label}</h3>
    <div class="setting-options" role="group" aria-label="${label}">${Object.entries(items).map(([key,name])=>
      button(`<span>${name}</span>${selectionMark('radio')}`,action+':'+key,'choice',`aria-pressed="${active===key}"`)).join('')}</div>`
  dialog('Настройки',
    options('История операций','history',historyModes,mode)+
    options('Результат пополнения','outcome',scenarios,data.outcome)+
    button('Сбросить изменения','reset','text-btn'),'','wallet-settings')
}
function changeHistory(mode){
  const {outcome,draft}=data
  save()
  blankLedger=mode!=='days'
  const url=new URL(location.href)
  if(blankLedger)url.searchParams.set('history','empty')
  else url.searchParams.delete('history')
  url.hash='wallet'
  history.replaceState(null,'',url)
  data=readWallet()
  if(mode==='days')data.bills=datedLedger(data.bills)
  data.outcome=outcome
  data.draft=draft
  // Keep the user's test transactions. Only hide earlier rows in the blank preview.
  data.hiddenCount=mode==='empty'?data.bills.length:0
  d=data.draft
  flowFilter='all'
  save()
  render()
}
const searchMarkup=placeholder=>`<form class="picker-search">${icon('search',19)}
  <input type="search" aria-label="${placeholder}" placeholder="${placeholder}" autocomplete="off" autocapitalize="off" spellcheck="false">
  <button type="button" class="clear-query" aria-label="Очистить поиск" hidden>${icon('close',18)}</button>
  </form><span class="sr" role="status" id="matches"></span><div class="list picker-list"></div>`
// Soften clipped rows only when there are more results in that direction.
function updateListEdges(list){
  list.classList.toggle('more-above',list.scrollTop>1)
  list.classList.toggle('more-below',list.scrollHeight-list.clientHeight-list.scrollTop>1)
}
window.addEventListener('resize',()=>{
  const list=dlg.querySelector('.picker-list,.netlist')
  if(list&&dlg.open)updateListEdges(list)
})
// Restore the list only when returning within the same picker.
let pickerReturn
function rememberPicker(){
  pickerReturn={text:dlg.querySelector('.picker-search input').value,scroll:dlg.querySelector('.picker-list').scrollTop,focus:document.activeElement?.dataset.do}
}
function searchWith(fn,resume){
  const field=dlg.querySelector('.picker-search input')
  const clear=dlg.querySelector('.clear-query')
  const list=dlg.querySelector('.picker-list')
  const previous=resume&&pickerReturn
  pickerReturn=null
  if(previous)field.value=previous.text
  const update=()=>{
    clear.hidden=!field.value
    list.innerHTML=fn(field.value.trim().toLowerCase())||`<div class="empty" role="status"><b>Ничего не нашли</b><p>Попробуйте другой запрос</p></div>`
    $('#matches').textContent=field.value&&list.querySelector('button')?'Найдено вариантов — '+list.childElementCount:''
    list.scrollTop=0
    updateListEdges(list)
  }
  clear.onclick=()=>{field.value='';update();field.focus()}
  field.oninput=update
  field.form.onsubmit=e=>{e.preventDefault();list.querySelector('button:not(:disabled)')?.click()}
  update()
  if(previous){
    list.scrollTop=previous.scroll
    updateListEdges(list)
    if(keyboard&&previous.focus)list.querySelector(`[data-do="${CSS.escape(previous.focus)}"]`)?.focus({preventScroll:true})
  }
}
let coinQuery=''
function pickCoin(resume=false){
  const rocket=d.method==='rocket',id=rocket?'rocket':'crypto',p=price(parseAmount(d.value),id)
  const set=rocket?rocketCoins:Object.keys(coins)
  dialog('Выберите монету',searchMarkup(rocket?'Найти монету':'Найти монету или сеть'),'','picker')
  searchWith(q=>{
    coinQuery=q
    return set.map(c=>{
      const [name,,nets]=coins[c]
      const match=nets.filter(n=>networkName(n).toLowerCase().replaceAll('-','').includes(q.replaceAll('-','')))
      if(!`${c} ${name}`.toLowerCase().includes(q)&&(rocket||!match.length))return ''
      const sub=rocket&&p?'≈ '+quantity(p.total,c):rocket?name:(q&&match.length?match.map(networkName).join(', '):nets.length+' '+(nets.length===1?'сеть':nets.length<=4?'сети':'сетей'))
      return choices('select:'+c,`${c} <em>${name}</em>`,sub,coinImg(c),c===(rocket?d.rocket:d.symbol))
    }).join('')
  },resume)
}
const networkIcons={
  TRON:'TRX',BSC:'BNB',TON:'TON',Solana:'SOL',Polygon:'network-polygon',Arbitrum:'network-arbitrum',
  Avalanche:'AVAX',Ethereum:'ETH',Bitcoin:'BTC','Bitcoin Cash':'BCH',Dash:'DASH',Dogecoin:'DOGE',Litecoin:'LTC',Monero:'XMR'
}
function networkRow(symbol,net,selected,enabled){
  const code=netNames[net]
  const badge=code?`<em>${code}</em>`:''
  const limit=enabled?'':`<small>Минимум ${money(netMin(symbol,net))}</small>`
  const native=symbol===networkIcons[net]||(net==='Polygon'&&symbol==='POL')
  const nested=native?'':coinImg(symbol,14)
  return button(`<i class="net-symbol">${coinImg(networkIcons[net],28)}${nested}</i>
    <span><b>${net}${badge}</b>${limit}</span>${selectionMark('radio')}`,
    'net:'+net,'choice',`value="${net}" aria-pressed="${selected}" ${enabled?'':'disabled'}`)
}
function selectCoin(c){
  if(d.method==='rocket'){d.rocket=c;finishSelection();return}
  rememberPicker()
  const nets=coins[c][2],a=parseAmount(d.value)
  const available=n=>!price(a,'crypto')||netMin(c,n)<=a
  const matching=n=>coinQuery&&networkName(n).toLowerCase().replaceAll('-','').includes(coinQuery.replaceAll('-',''))
  const usable=nets.filter(available)
  const currentNet=usable.find(matching) || (c===d.symbol&&usable.includes(d.net)?d.net:usable[0])
  dialog('Сеть для '+c,`<div class="list netlist" role="group" aria-labelledby="modal-heading">
    ${nets.map(n=>networkRow(c,n,n===currentNet,available(n))).join('')}
   </div>
   <div class="net-note">${icon('warn',16)}<span>Укажите ту же сеть, что и в кошельке. Иначе можно потерять деньги.</span></div>
   ${button('Выбрать '+(currentNet||'сеть'),'confirmNet:'+c,'primary',currentNet?'':'disabled')}`,'coin:back','picker network-picker')
  const selected=dlg.querySelector('.netlist [aria-pressed=true]')
  selected?.scrollIntoView({block:'nearest'})
}
function finishSelection(){
  closeDialog()
  save()
  refresh(true)
  if(keyboard) requestAnimationFrame(()=>$('.coin-select')?.focus({preventScroll:true}))
}
const bankSymbol=([name,color])=>`<i class="bank-symbol" aria-hidden="true" style="background:${color};color:${['#ffdd2d','#ffeb13'].includes(color)?'#171717':'white'}">${name[0]}</i>`
function pickBank(outgoing=false,resume=false){
  dialog('Выберите банк',searchMarkup('Найти банк'),outgoing?'withdraw:resume':'','picker bank-picker')
  searchWith(q=>banks.map((bank,i)=>bank[0].toLowerCase().replaceAll('-','').includes(q.replaceAll('-',''))?
    choices((outgoing?'recipient:':'bank:')+i,bank[0],'',bankSymbol(bank),outgoing?i===payout.bank:undefined):'').join(''),resume)
}
function auth(provider,coin,act,back){
  const b=current()
  if(!b||b.status!=='waiting')return
  const bot=['rocket','bot'].includes(b.method)
  const coinField=b.method==='bot'?`<div class="tokens">${['USDT','BTC','TON'].map(c=>button(coinImg(c,18)+c,'token:'+c,'chip',`aria-pressed="${c===coin}"`)).join('')}</div>`:''
  dialog(provider,`<div class="approval">${bot?brand(b.method,48):icon('bank',38)}<h3>${bot?'Счёт в Telegram':'Платёж по СБП'}</h3>
   <strong>${money(b.total)}</strong><small>Пополнение IziMarket</small></div>
   ${coinField}${bot?row('С баланса бота','','bot-quote'):row('Банк',provider)}
   ${button('Оплатить '+money(b.total),act,'primary')}`,back)
  if(bot)rollQuote(dlg.querySelector('.bot-quote b'),b.total,coin)
}
function pay(){
  const b=current()
  if(!b||b.status!=='waiting')return
  if(invalidateExpired()){if(b.status==='expired'){render();return}}
  if(b.method==='bot')b.coin=dlg.querySelector('.tokens [aria-pressed=true]')?.textContent.trim()||'USDT'
  toast.classList.remove('open')
  runToast()
  b.status='processing'
  b.scenario=data.outcome
  b.finish=Date.now()+1100
  save()
  scheduleBill()
  // Keep the actual sheet (even mid-print) and button in place for a short check.
  // A delayed payment needs persistent controls to leave and check it later.
  if(b.scenario==='delay'){render();return}
  closeDialog(true)
  const card=$('.operation')
  card.setAttribute('data-stage','processing')
  card.classList.replace('waiting','processing')
  card.querySelector('.op-label').textContent=statuses.processing
  announce(statuses.processing)
  const submit=card.querySelector('.op-actions .primary')
  submit.disabled=true
  submit.innerHTML='<i class="spinner" aria-hidden="true"></i><span class="sr">Проверяем платёж</span>'
  card.querySelector('.op-bottom').inert=true
  card.closest('.narrow').querySelector('.time').hidden=true
  card.classList.add('submitting')
}
function settle(b){
  if(b.status!=='processing')return
  b.status=['expired','failed'].includes(b.scenario)?b.scenario:'success'
  if(b.status==='success')b.after=balance()
  delete b.finish
  save()
  syncBill(b)
}
// Finalising an unrelated bill must never unmount a live form or dialog.
function syncBill(b){
  if(current()===b){render();return}
  rollMoney($('#header-money'),balance())
  if($('#wallet-balance')){
    refreshFunds()
    const entry=app.querySelector(`.entry[href="#pay/${b.id}"]`)
    if(entry){
      const updated=document.createElement('template')
      updated.innerHTML=walletEntry(b)
      const row=updated.content.firstElementChild
      entry.className=row.className
      entry.replaceChildren(...row.childNodes)
    }
    const remaining=dlg.querySelector('.remaining b')
    if(remaining&&payout)remaining.textContent=money(balance()-parseAmount(payout.amount))
  }
  const link=app.querySelector(`.pending[href="#pay/${b.id}"]`)
  if(link){
    const credited=b.status==='success'
    link.classList.toggle('credited',credited)
    link.querySelector('svg').outerHTML=icon(credited?'check':'clock',20)
    link.querySelector('b').textContent=statuses[b.status]+' · '+money(credited?b.amount:b.total)
    if(dlg.open&&dlg.querySelector(`[data-do="resume:${b.id}"]`))closeDialog(true)
  }
  announce(statuses[b.status]+' · '+methodLabel(b.method))
}
function checkBill(b){
  if(!b||!isOpen(b))return
  const btn=$('[data-do="check"]')
  if(!btn||btn.disabled)return
  const status=b.status
  btn.disabled=true
  btn.innerHTML='<i class="spinner" aria-hidden="true"></i>Проверяем…'
  setTimeout(()=>{
    if(!btn.isConnected||b.status!==status)return
    if(status==='processing'){settle(b);return}
    btn.disabled=false
    btn.textContent='Проверить платёж'
    notify('Платёж пока не поступил')
  },690)
}
function repeat(b,payNow){
  d.method=b.method
  d.value=format(b.amount/100)
  if(b.network){d.symbol=b.coin;d.net=b.network}
  if(b.method==='rocket')d.rocket=b.coin
  save()
  if(payNow&&!data.bills.some(isOpen))createBill()
  else go('deposit')
}
const copyTimers=new WeakMap()
async function copyValue(control){
  let message='Скопировано'
  try{
    await navigator.clipboard.writeText(control.dataset.copy)
  }catch{
    const value=control.querySelector('.print-id,b')
    if(!value||!control.isConnected)return
    window.getSelection()?.selectAllChildren(value)
    message='Скопируйте выделенный текст'
  }
  if(!control.isConnected)return
  const label=control.closest('.copy-row')?.querySelector('small')
  if(label){
    label.dataset.original??=label.textContent
    label.setAttribute('role','status')
    label.textContent=message
  }else notify(message)
  control.classList.toggle('copied',message==='Скопировано')
  clearTimeout(copyTimers.get(control))
  copyTimers.set(control,setTimeout(()=>{
    control.classList.remove('copied')
    if(label)label.textContent=label.dataset.original
    copyTimers.delete(control)
  },1900))
}
function support(){
  const b=current()
  dialog('Помощь с пополнением',`<p>Если деньги списали, не оплачивайте счёт повторно. Проверьте статус в кошельке. Через 15 минут можно обратиться в поддержку с номером платежа.</p>
    ${b?copyLine('Номер платежа',b.id):''}${button('Открыть кошелёк','wallet','primary')}`)
}
document.addEventListener('click',async e=>{
  document.querySelectorAll('header details[open]').forEach(x=>{if(!x.contains(e.target))x.open=false})
  const el=e.target.closest('[data-do]')
  if(!el||el.disabled||dlg.classList.contains('closing')&&dlg.contains(el))return
  const [action,arg]=el.dataset.do.split(':')
  const b=current()
  switch(action){
    case 'faq':{
      const open=el.getAttribute('aria-expanded')==='true'
      el.setAttribute('aria-expanded',!open)
      el.nextElementSibling.setAttribute('aria-hidden',open)
      break
    }
    case 'preset':case 'bound':setAmount(Number(arg));break
    case 'settings':settings();break
    case 'outcome':data.outcome=arg;showScenario();save();closeDialog();notify(scenarios[arg]);break
    case 'history':changeHistory(arg);break
    case 'reset':dialog('Сбросить изменения?',`<p>Баланс и история вернутся к исходному состоянию.</p>${button('Сбросить','clear','primary')}${button('Отмена','close','secondary')}`);break
    case 'filter':if(flowFilter!==arg)refreshLog(arg);break
    case 'ledger':
      refreshLog(flowFilter,Number(arg))
      $('.log-header').scrollIntoView({block:'start'})
      $('.entry')?.focus({preventScroll:true})
      announce('Страница '+(Number(arg)+1))
      break
    case 'withdraw':startWithdrawal(arg==='resume');break
    case 'out-bank':pickBank(true);break
    case 'recipient':if(payout&&banks[arg]){payout.bank=Number(arg);startWithdrawal(true)}break
    case 'confirm-out':debit(Number(arg));break
    case 'clear':flowFilter='all';data=defaults();d=data.draft;save();go('wallet',true);break
    case 'close':closeDialog();break
    case 'coin':pickCoin(arg==='back');break
    case 'select':selectCoin(arg);break
    case 'net':
      dlg.querySelectorAll('.netlist button').forEach(n=>n.setAttribute('aria-pressed',el===n))
      dlg.querySelector('.primary').textContent='Выбрать '+arg
      break
    case 'confirmNet':{
      const selected=dlg.querySelector('.netlist [aria-pressed=true]:enabled')
      if(!selected)break
      d.symbol=arg
      d.net=selected.value
      finishSelection()
      break
    }
    case 'wallet':case 'deposit':go(action);break
    case 'resume':go('pay/'+arg);break
    case 'replace':{
      const pending=data.bills.find(r=>r.id===arg&&r.status==='waiting')
      if(pending){pending.status='cancelled';createBill()}
      break
    }
    case 'support':support();break
    case 'copy':await copyValue(el);break
    case 'banks':pickBank(false,arg==='back');break
    case 'bank':rememberPicker();auth(banks[arg][0],null,'pay','banks:back');break
    case 'telegram':auth(methodLabel(b.method),b.coin||'USDT','pay','');break
    case 'token':
      dlg.querySelectorAll('.tokens button').forEach(n=>n.setAttribute('aria-pressed',el===n))
      rollQuote(dlg.querySelector('.bot-quote b'),b.total,arg)
      break
    case 'pay':pay();break
    case 'check':checkBill(b);break
    case 'cancel':dialog('Отменить счёт?',`<p>Если деньги уже списаны, закройте это окно и проверьте платёж.</p>${button('Отменить счёт','cancelYes','primary')}${button('Оставить счёт','close','secondary')}`);break
    case 'cancelYes':if(b.status==='waiting'){b.status='cancelled';save();render()}break
    case 'edit':case 'retry':repeat(b,action==='retry');break
  }
})
dlg.addEventListener('close',()=>{if(!dlg.open)dlg.replaceChildren()})
dlg.addEventListener('cancel',e=>{
  e.preventDefault()
  const back=dlg.querySelector('.dlg-header [aria-label="Назад"]')
  if(back)back.click()
  else closeDialog()
})
dlg.addEventListener('click',e=>{
  if(e.target!==dlg)return
  const r=dlg.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()
})
window.addEventListener('hashchange',()=>{
  const empty=new URLSearchParams(location.search).get('history')==='empty'
  if(empty!==blankLedger){
    blankLedger=empty
    data=readWallet()
    d=data.draft
    flowFilter='all'
  }
  render()
})
// The wallet has at most one open bill. Sleep until its next visible
// second, settlement or expiration. Deadlines are absolute across tab switches.
let billTimer
function scheduleBill(){
  clearTimeout(billTimer)
  if(document.hidden)return
  const bill=data.bills.find(isOpen)
  if(!bill)return
  if(bill.status==='processing'&&bill.scenario==='delay')return
  const waiting=bill.status==='waiting'
  let wait=Math.max(0,(waiting?bill.until:bill.finish)-Date.now())
  if(waiting&&current()===bill)wait=Math.min(wait,wait%1000||1000)
  billTimer=setTimeout(()=>{
    if(bill.status==='processing'&&bill.finish<=Date.now())settle(bill)
    else if(invalidateExpired())syncBill(bill)
    else updateClock(current())
    scheduleBill()
  },wait+1)
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)updateClock(current())
  scheduleBill()
})
// Shortcuts open a separate local ledger so the user's draft is untouched.
if(example&&!blankLedger&&['#pay','#status'].includes(location.hash)){
  invalidateExpired()
  let bill=data.bills.find(isOpen)
  if(!bill){
    const created=Date.now(),id=billId(created)
    bill={...price(122300,'lolz'),id,created,until:created+1800000,method:'lolz',status:'waiting'}
    data.bills.unshift(bill)
    Object.assign(d,{method:'lolz',value:format(1223)})
  }
  history.replaceState(null,'','#pay/'+bill.id)
}
save()
if(storageWarning&&!storageFailed)notify(storageWarning)
site()
$('.scenario-control').innerHTML=icon('settings',19)
render()

