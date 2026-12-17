
'use strict'
// All money values use integer kopecks, percentage fees use basis points.
const methods = {
  sbp: {label:'СБП', fee:400, ext:'svg'},
  lolz: {label:'Баланс LolzTeam',fee:100, ext:'svg'},
  crypto: {label:'Криптовалюта',fee:250, ext:'svg', min:9756,max:4878049},
  bot: {label:'CryptoBot',fee:300, ext:'svg'},
  rocket: {label:'xRocket',fee:150, ext:'svg'}
}
const minFor = id => methods[id].min ?? 1000
const maxFor = id => methods[id].max ?? 30000000
function price(amount,id){
  const valid=Number.isSafeInteger(amount)&&amount>=minFor(id)&&amount<=maxFor(id)
  if(!valid) return null
  const fee=Math.floor((amount*methods[id].fee+5000)/10000)
  return {amount,fee,total:amount+fee}
}
const format=(amt)=>amt.toLocaleString('ru-RU',{maximumFractionDigits:2,minimumFractionDigits:Number.isInteger(amt)?0:2})
const money=cents=>cents==null?'—':format(cents/100)+' ₽'
const percent=id=>String(methods[id].fee/100).replace('.',',')+'%'
function parseAmount(text){
  const num=text.trim().replace(/\s/g,'').replace(/₽$/,'').replace(',','.')
  if(!/^\d{1,9}(\.\d{0,2})?$/.test(num))return null
  const [whole,fraction='']=num.split('.')
  return (+whole*100)+Number(fraction.padEnd(2,'0'))
}
// Static example quotes, never fetched from a payment provider.
const coins={
  USDT:['Tether',83.46,['TRON','BSC','TON','Solana','Polygon','Arbitrum','Avalanche','Ethereum']],
  BTC:['Bitcoin',3660000,['Bitcoin']], ETH:['Ethereum',113100,['BSC','Arbitrum','Ethereum']],
  TON:['Toncoin',59.58,['TON']], TRX:['TRON',23.4,['TRON']],
  AVAX:['Avalanche',1450,['Avalanche']], BCH:['Bitcoin Cash',33100,['Bitcoin Cash']],
  BNB:['BNB',35670,['BSC']], DAI:['Dai',83.44,['BSC','Polygon','Ethereum']],
  DASH:['Dash',2500,['Dash']], DOGE:['Dogecoin',12.22,['Dogecoin']],
  LTC:['Litecoin',5880,['Litecoin']], POL:['Polygon',17.5,['Polygon','Ethereum']],
  SHIB:['Shiba Inu',.0013,['Ethereum']], SOL:['Solana',4500,['Solana']],
  USDC:['USD Coin',83.6,['BSC','Solana','Polygon','Arbitrum','Avalanche','Ethereum']], XMR:['Monero',11980,['Monero']]
}
const rocketCoins=['USDT','BTC','ETH','TON','TRX','BNB','SOL','USDC']
const netNames={TRON:'TRC-20',BSC:'BEP-20',Ethereum:'ERC-20',Avalanche:'C-Chain'}
const networkName=n=>netNames[n]?`${n} · ${netNames[n]}`:n
const netMin=(symbol,n)=>symbol==='ETH'&&['BSC','Arbitrum'].includes(n)?115700:9756
const quoteFormat={stable:{maximumFractionDigits:2},other:{maximumFractionDigits:8}}
function coinQuote(total,symbol){
  const value=total/100/coins[symbol][1]
  const format=['USDT','USDC','DAI'].includes(symbol)?quoteFormat.stable:quoteFormat.other
  const suffix=' '+symbol
  return {value,format,suffix,text:value.toLocaleString('ru-RU',format)+suffix}
}
const quantity=(total,symbol)=>coinQuote(total,symbol).text
// The opening demo balance is eligible. Deposits only add purchasing power.
const openingFunds=245000
function withdrawable(history){
  return history.reduce((sum,b)=>b.kind==='withdraw'&&b.status==='success'?sum-b.amount:sum,openingFunds)
}
function valueOfBalance(history){
  return history.reduce((sum,b)=>b.kind!=='withdraw'&&b.status==='success'?sum+b.amount:sum,withdrawable(history))
}


// Group integer digits as in the Steam field. Keep a trailing comma or zero
// while editing. Positions are counted in meaningful characters, not gaps.
function groupedAmount(raw,start=raw.length,end=start){
  const clean=raw.replace(/\s/g,'').replace(/₽$/,'').replace('.',',')
  if(!/^\d{0,9}(?:,\d{0,2})?$/.test(clean))return {text:raw,start,end}
  const [whole,fraction]=clean.split(',')
  const integer=whole.replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')
  const prefix=clean.startsWith(',')?'0':''
  const text=prefix+integer+(fraction==null?'':','+fraction)
  function offset(position){
    let count=raw.slice(0,position).replace(/[\s₽]/g,'').length
    if(prefix&&count)count++
    let i=0
    while(i<text.length&&count>0){
      if(text[i++]!=='\u00a0')count--
    }
    if(i>0&&text[i]==='\u00a0'&&/\s/.test(raw[position-1]))i++
    return i
  }
  return {text,start:offset(start),end:offset(end)}
}
// Consume the neighboring digit with the automatic group separator.
function deletionRange(value,cursor,kind){
  if(kind==='deleteContentBackward'&&cursor>1&&/\s/.test(value[cursor-1]))return [cursor-2,cursor]
  if(kind==='deleteContentForward'&&cursor+1<value.length&&/\s/.test(value[cursor]))return [cursor,cursor+2]
  return null
}


// Separate example ledger. Entries are ordinary transactions, so detail
// pages, availability and fees use the same calculations as new payments.
function openingLedger(now=Date.now()){
  const items=[]
  const start=new Date(now)
  start.setHours(0,0,0,0)
  function add(id,days,hours,minutes,method,amount,coin,network,status='success',destination){
    const stamp=new Date(start)
    stamp.setDate(stamp.getDate()-days)
    stamp.setHours(hours,minutes)
    const created=stamp.getTime()
    const item={id:String(id),created,method,status}
    if(destination)Object.assign(item,{kind:'withdraw',amount,destination})
    else Object.assign(item,price(amount,method),{coin,network})
    items.unshift(item)
    if(status==='success')item.after=valueOfBalance(items)
  }
  // Keep the original receipt links stable when adding new examples.
  add(92400107,4,10,14,'bot',100000,'USDT')
  add(92400113,3,10,25,'sbp',250000,null,null,'cancelled')
  add(92400108,3,19,45,'crypto',100000,'USDT','TRON')
  add(92400114,2,9,33,'rocket',75000,'TON',null,'expired')
  add(92400109,2,12,16,'lolz',50000)
  add(92400110,1,13,35,'sbp',45000,null,null,'success',{bank:1,last:'48'})
  add(92400115,1,16,24,'lolz',120000,null,null,'failed')
  add(92400111,1,18,8,'rocket',195000,'USDT')
  add(92400112,0,0,0,'sbp',100000)
  items[0].created=Math.max(start.getTime(),now-12*60000)
  return items
}

// Older tabs may only have today's manual payments or the first six examples.
function datedLedger(bills,now=Date.now()){
  const examples=openingLedger(now)
  const ids=new Set(examples.map(b=>b.id))
  const manual=bills.filter(b=>!ids.has(b.id))
  const rows=[...manual,...examples].sort((a,b)=>a.created-b.created)
  let running=openingFunds
  for(const item of rows){
    if(item.status!=='success')continue
    running+=item.kind==='withdraw'?-item.amount:item.amount
    item.after=running
  }
  return rows.reverse()
}

// The full number stays in the active dialog. Receipts only store its last two digits.
function sbpDigits(raw){
  const digits=raw.replace(/\D/g,'')
  if(/^[78]/.test(digits))return digits.slice(1)
  return digits
}
function formatPhone(digits){
  if(!digits)return ''
  return '+7 ('+digits.slice(0,3)+(digits.length>3?') '+digits.slice(3,6):'')+
     (digits.length>6?'‑'+digits.slice(6,8):'')+(digits.length>8?'‑'+digits.slice(8):'')
}
const validPhone=digits=>/^9\d{9}$/.test(digits)

