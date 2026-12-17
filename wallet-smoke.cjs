
// Optional browser regression checks. Run with the local demo server on port 4792.
const assert=require('node:assert/strict')
const {test}=require('node:test')
const {chromium}=require('playwright-core')
const base='http://127.0.0.1:4792/'

test('Кошелёк на телефоне',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.setDefaultTimeout(4000)
  const tap=action=>page.locator(`[data-do="${action}"]`).tap()
  const finishMotion=async()=>page.evaluate(async()=>{
    const finished=document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity)
    await Promise.allSettled(finished.map(a=>a.finished))
    await document.fonts.ready
  })

  await t.test('После ввода первое касание открывает сеть, назад возвращает поиск',async()=>{
    await page.goto(base+'#deposit')
    await page.locator('[data-type=crypto]').tap()
    await tap('coin')
    await finishMotion()
    const field=page.locator('.picker-search input')
    assert.equal((await field.boundingBox()).height,46)
    // Keyboard events followed by touch events are essential for this regression.
    await field.pressSequentially('usd')
    await tap('select:USDT')
    await page.locator('[data-do="net:BSC"]').waitFor()
    await finishMotion()
    const networks=page.locator('.netlist .choice')
    assert.equal(await networks.count(),8)
    const positions=()=>networks.evaluateAll(rows=>rows.map(row=>row.getBoundingClientRect().toJSON()))
    const before=await positions()
    await tap('net:BSC')
    assert.deepEqual(await positions(),before)
    assert.equal(await page.locator('.netlist [aria-pressed=true]').getAttribute('value'),'BSC')
    assert.equal(await page.locator('dialog .primary').textContent(),'Выбрать BSC')
    await tap('coin:back')
    assert.equal(await field.inputValue(),'usd')
    await page.locator('.clear-query').tap()
    assert.equal(await field.inputValue(),'')
    await page.locator('dialog .dlg-header [data-do="close"]').tap()
    await page.locator('dialog').waitFor({state:'hidden'})
    assert.match(await page.locator('.coin-select b').textContent(),/TRON/)
  })

  await t.test('Криптоперевод и xRocket используют одно место в чеке',async()=>{
    for(const id of ['sbp','lolz','crypto','rocket','bot']){
      await page.locator(`[data-type="${id}"]`).tap()
      await finishMotion()
      const gap=await page.locator('.sum-body').evaluate(body=>
        body.querySelector('.receipt-values').getBoundingClientRect().top-
        body.getBoundingClientRect().top-parseFloat(getComputedStyle(body).paddingTop))
      const hasCoin=id==='crypto'||id==='rocket'
      assert.equal(gap,hasCoin?52:0,id)
      assert.equal(await page.locator('.summary .coin-select').isVisible(),hasCoin)
      assert.equal(await page.locator('.options .coin-select').count(),0)
    }
  })

  await t.test('Примеры и пустая история переключаются без потери своего счёта',async()=>{
    const history=async mode=>{
      await tap('settings')
      await tap('history:'+mode)
      await finishMotion()
    }
    await history('empty')
    assert(await page.locator('.history-art').isVisible())
    await page.locator('.wallet-actions [data-do="deposit"]').tap()
    await page.locator('#submit').tap()
    await page.locator('.operation.waiting').waitFor()
    const receipt=page.url()
    await history('days')
    assert.equal(await page.locator('.day').count(),5)
    assert.equal(await page.locator('.entry').count(),9)
    await history('empty')
    await page.reload()
    assert.equal(await page.locator('.entry').count(),0)
    await history('own')
    await page.locator('.entry').tap()
    await page.locator('.operation.waiting').waitFor()
    assert.equal(page.url(),receipt)
    await history('days')
  })

  await t.test('Ошибка телефона не меняет положение формы',async()=>{
    await page.goto(base+'#wallet')
    await tap('withdraw')
    await finishMotion()
    const positions=()=>page.locator('#withdraw-amount,#payout-phone,#payout-bank,#withdraw-form button[type=submit]').evaluateAll(nodes=>
      nodes.map(n=>n.getBoundingClientRect().toJSON()))
    const before=await positions()
    await page.locator('#payout-phone').pressSequentially('123')
    await page.locator('#withdraw-amount').tap()
    assert(await page.locator('#phone-error').isVisible())
    assert.deepEqual(await positions(),before)
  })
  assert.deepEqual(errors,[])
})


test('Переходы, сохранённые операции и фоновое обновление',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.setDefaultTimeout(5000)
  page.on('pageerror',err=>errors.push(err.message))
  const act=key=>page.locator(`[data-do="${key}"]`).first().click()
  const key='izi-topup-local-v1'

  await t.test('При открытии ссылки видна шапка. Двойная отправка создаёт один счёт',async()=>{
    await page.goto(base+'#deposit')
    await page.evaluate(()=>document.fonts.ready)
    assert.equal(await page.evaluate(()=>scrollY),0)
    await page.locator('[data-type=lolz]').click()
    await page.locator('#submit').evaluate(btn=>{btn.click();btn.click()})
    await page.locator('.operation.waiting').waitFor()
    const rows=await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)).bills,key)
    assert.equal(rows.filter(b=>b.status==='waiting').length,1)
  })
  await t.test('Истечение счёта не закрывает вывод и не стирает введённую сумму',async()=>{
    await page.locator('a.back').click()
    await page.evaluate(k=>{
      const wallet=JSON.parse(sessionStorage.getItem(k))
      wallet.bills[0].until=Date.now()+1400
      sessionStorage.setItem(k,JSON.stringify(wallet))
    },key)
    await page.reload()
    await act('withdraw')
    await page.fill('#withdraw-amount','11,51')
    await page.locator('.entry').first().locator('.entry-state').getByText('Срок истёк').waitFor({state:'attached'})
    assert.equal(await page.locator('#withdraw-amount').inputValue(),'11,51')
    await page.keyboard.press('Escape')
  })
  await t.test('Возврат к вводу во время проверки сохраняет фокус, дробную часть и одну операцию',async()=>{
    await act('deposit')
    await page.locator('#submit').click()
    await page.locator('[data-do="pay"]').evaluate(btn=>{btn.click();btn.click()})
    await page.locator('.back').click()
    await act('deposit')
    await page.fill('#amount','777,6')
    await page.waitForSelector('.pending.credited')
    assert.deepEqual(await page.evaluate(()=>[document.activeElement.id,document.querySelector('#amount').value]),['amount','777,6'])
    await page.locator('.pending').click()
    await page.waitForSelector('.operation.success .done-ink')
    assert.equal(await page.locator('.credit-particles').count(),0)
    const ledger=await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),key)
    assert.equal(ledger.bills.length,11)
    assert.equal(ledger.bills[0].after,845000)
  })
  await t.test('Большая история разбита на страницы, фильтр начинает с первой',async()=>{
    await page.evaluate(k=>{
      const wallet=JSON.parse(sessionStorage.getItem(k))
      const sample=wallet.bills[1]
      wallet.bills=Array.from({length:105},(_,i)=>({...sample,id:String(12000000+i)}))
      sessionStorage.setItem(k,JSON.stringify(wallet))
    },key)
    await page.reload()
    assert.equal(await page.locator('h1').innerText(),'Операция не найдена')
    await act('wallet')
    assert.equal(await page.locator('.entry').count(),50)
    await act('ledger:1')
    assert.equal(await page.locator('.entry').first().getAttribute('href'),'#pay/12000050')
    await act('ledger:2')
    assert.equal(await page.locator('.entry').count(),5)
    await act('filter:in')
    assert.equal(await page.locator('.entry').first().getAttribute('href'),'#pay/12000000')
  })
  await t.test('Некорректная сессия не оставляет пустой экран',async()=>{
    await page.evaluate(k=>sessionStorage.setItem(k,'{"draft":{},"bills":[{}]}'),key)
    await page.reload()
    assert.equal(await page.locator('.entry').count(),9)
    assert.match(await page.locator('#toast').textContent(),/загрузить/)
  })
  assert.deepEqual(errors,[])
})

