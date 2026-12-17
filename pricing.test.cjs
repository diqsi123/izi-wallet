
'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const script=fs.readFileSync(path.join(__dirname,'pricing.js'),'utf8')
const {methods,price,parseAmount,valueOfBalance,withdrawable,openingLedger,datedLedger,sbpDigits,validPhone,formatPhone,groupedAmount,deletionRange,coins,rocketCoins,netMin,quantity}=
  vm.runInNewContext(script+'\n;({methods,price,parseAmount,valueOfBalance,withdrawable,openingLedger,datedLedger,sbpDigits,validPhone,formatPhone,groupedAmount,deletionRange,coins,rocketCoins,netMin,quantity})')

test('Разделитель, пробелы, копейки и ошибочный ввод',()=>{
  for(const s of ['1 000,45 ₽','1 000,45','1000.45'])assert.equal(parseAmount(s),100045)
  assert.equal(parseAmount('1,5'),150)
  assert.equal(parseAmount('1000,'),100000)
  for(const s of ['','−12','-1','1,234','1.,','число','0x10','1e2'])assert.equal(parseAmount(s),null)
})
test('Итог включает комиссию ровно один раз для каждого способа',()=>{
  const due={sbp:104000,lolz:101000,crypto:102500,bot:103000,rocket:101500}
  assert.deepEqual(Object.keys(methods).sort(),Object.keys(due).sort())
  for(const [id,total] of Object.entries(due)){
    const p=price(100000,id)
    assert.equal(p.amount,100000)
    assert.equal(p.total,total)
    assert.equal(p.fee,total-p.amount)
  }
  assert.equal(price(100045,'sbp').total,104047)
  assert.equal(price(1050,'lolz').total,1061)
})
test('Обе границы, включая разницу в одну копейку',()=>{
  for(const id of Object.keys(methods)){
    const [min,max]=id==='crypto'?[9756,4878049]:[1000,30000000]
    for(const n of [null,NaN,min-1,max+1,12345.1])assert.equal(price(n,id),null)
    for(const n of [min,max])assert.equal(price(n,id).amount,n)
    assert.ok(fs.existsSync(path.join(__dirname,`assets/${id}.${methods[id].ext}`)))
  }
})
test('Фильтр сетей и валют, курсы и иконки',()=>{
  assert.equal(Object.keys(coins).length,17)
  assert.equal(rocketCoins.length,8)
  for(const c of rocketCoins)assert.ok(coins[c])
  for(const [c,[,quote,networks]] of Object.entries(coins)){
    assert.ok(quote>0 && networks.length>0)
    assert.ok(networks.some(n=>netMin(c,n)<=9756))
    assert.ok(quantity(102500,c).endsWith(c))
    assert.ok(fs.existsSync(path.join(__dirname,`assets/${c}.svg`)))
  }
  assert.equal(netMin('ETH','BSC'),115700)
  assert.equal(netMin('ETH','Ethereum'),9756)
})
test('В баланс попадают только успешные пополнения без комиссий',()=>{
  const bills=['waiting','expired','processing','failed','cancelled'].map(status=>({status,amount:90000}))
  assert.equal(valueOfBalance(bills),245000)
  for(const id of Object.keys(methods))bills.push({...price(100045,id),status:'success'})
  assert.equal(valueOfBalance(bills),745225)
  assert.equal(valueOfBalance(bills),745225)
})


test('Живые разряды сохраняют копейки, каретку и границы выделения',()=>{
  const edited=groupedAmount('100033')
  assert.equal(edited.text,'100\u00a0033')
  assert.equal(edited.start,7)
  assert.equal(edited.end,7)
  assert.equal(groupedAmount('100033.70').text,'100\u00a0033,70')
  assert.equal(groupedAmount('1000,').text,'1\u00a0000,')
  assert.equal(groupedAmount(',4').text,'0,4')
  assert.equal(groupedAmount('1 234 000,50 ₽').text,'1\u00a0234\u00a0000,50')
  const selection=groupedAmount('100033',2,5)
  assert.equal(selection.start,2)
  assert.equal(selection.end,6)
  assert.equal(groupedAmount('100\u00a0033',4).start,4)
})
test('Удаление рядом с пробелом захватывает цифру в нужную сторону',()=>{
  const txt='100\u00a0033'
  assert.deepEqual(Array.from(deletionRange(txt,4,'deleteContentBackward')),[2,4])
  assert.deepEqual(Array.from(deletionRange(txt,3,'deleteContentForward')),[3,5])
  assert.equal(deletionRange(txt,3,'deleteContentBackward'),null)
  assert.equal(deletionRange(txt,4,'deleteContentForward'),null)
})
test('Пополнения доступны для покупок, только завершённый вывод уменьшает оба остатка',()=>{
  const bills=[{...price(100000,'sbp'),status:'success'}]
  assert.equal(withdrawable(bills),245000)
  assert.equal(valueOfBalance(bills),345000)
  for(const status of ['cancelled','failed','waiting'])bills.push({kind:'withdraw',status,amount:90000})
  bills.push({kind:'withdraw',status:'success',amount:45067})
  assert.equal(withdrawable(bills),199933)
  assert.equal(valueOfBalance(bills),299933)
  bills.push({kind:'withdraw',status:'success',amount:199933})
  assert.equal(withdrawable(bills),0)
  assert.equal(valueOfBalance(bills),100000)
})


test('Пять платёжных знаков имеют единую векторную сетку без растра',()=>{
  for(const [id,m] of Object.entries(methods)){
    assert.equal(m.ext,'svg')
    const svg=fs.readFileSync(path.join(__dirname,`assets/${id}.svg`),'utf8')
    assert.match(svg,/viewBox="0 0 24 24"/)
    assert.doesNotMatch(svg,/<image|base64|data:image/i)
    assert.match(svg,/<path/)
  }
})
test('Начальная история согласуется с чеками и остатками, в том числе в полночь',()=>{
  for(const hour of [0,14]){
    const now=new Date(2026,11,17,hour,3).getTime()
    const bills=openingLedger(now)
    assert.equal(bills.length,9)
    assert.equal(new Set(bills.map(b=>new Date(b.created).toDateString())).size,5)
    assert.equal(new Set(bills.map(b=>b.status)).size,4)
    assert.equal(new Set(bills.map(b=>b.id)).size,bills.length)
    assert.equal(valueOfBalance(bills),745000)
    assert.equal(withdrawable(bills),200000)
    for(const [i,b] of bills.entries()){
      if(b.status==='success')assert.equal(b.after,valueOfBalance(bills.slice(i)))
      assert.ok(b.created<(i?bills[i-1].created:now))
      if(b.kind==='withdraw')assert.equal(b.destination.last.length,2)
      else assert.equal(b.total,b.amount+b.fee)
    }
  }
})
test('Выбор истории за разные дни не дублирует строки и сохраняет свои платежи',()=>{
  const now=new Date(2026,11,17,14,30).getTime()
  const payment={id:'12345678',created:now-60000,status:'success',method:'sbp',...price(45600,'sbp')}
  const old=openingLedger(now).filter(b=>b.status==='success')
  const entries=datedLedger(datedLedger([payment,...old],now),now)
  assert.equal(entries.length,10)
  assert.equal(entries[0].id,payment.id)
  assert.equal(entries[0].after,790600)
  assert.equal(new Set(entries.map(b=>b.id)).size,10)
})
test('Проверка телефона СБП с кодом страны и без него',()=>{
  for(const s of ['+7 (999) 000-00-48','8 999 000 00 48','9990000048']){
    const digits=sbpDigits(s)
    assert.equal(digits,'9990000048')
    assert.equal(validPhone(digits),true)
    assert.equal(sbpDigits(formatPhone(digits)),digits)
  }
  for(const s of ['','+7 (99)','+7 123 000 00 00','+7 99900000489','+7 999000004']){
    assert.equal(validPhone(sbpDigits(s)),false)
  }
})

