import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({preview:{host:'127.0.0.1',port:4181}})
const url = server.resolvedUrls.local[0]
const tools = [null,'scanner','pulse','blueprint',null,'resize','seal','plane']

const last = tools.length

async function touchControls(page) {
  const client=await page.context().newCDPSession(page)
  return async (dy,dx=0)=>{
    const send=(type,points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points})
    const y=dy>0?200:650
    await send('touchStart',[{x:160,y}])
    for(let step=1;step<=4;step++){
      await send('touchMove',[{x:160+dx*step/4,y:y+dy*step/4}])
    }
    await send('touchEnd',[])
  }
}

async function verify(viewport) {
  const mobile = viewport.width < 700
  const browser = await chromium.launch({ channel:'chrome', args:['--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport, isMobile:mobile, hasTouch:mobile, deviceScaleFactor:mobile?2:1 })
    const swipe=mobile ? await touchControls(page) : null
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()) })
    await page.addInitScript(()=>{
      window.introTools = new Set()
      new MutationObserver(()=>{
        for(const label of document.querySelectorAll('.intro .cursor span')) window.introTools.add(label.textContent)
      }).observe(document,{childList:true,subtree:true})
    })
    await page.goto(url)
    await page.waitForSelector('.stage[data-build="1"] canvas')
    assert.deepEqual(await page.evaluate(()=>[...window.introTools].sort()),['Layout','Place','Type'])

    const sample = () => page.evaluate(() => {
      const stage = document.querySelector('.stage')
      const {build,sink,index,level} = stage.dataset
      const dry = stage.querySelector('.layer')
      const cursors = [...dry.querySelectorAll('.cursor')].filter(el=>{
        const r = el.getBoundingClientRect()
        return r.left>0 && r.right<innerWidth && r.top>0 && r.bottom<innerHeight
      }).map(el=>el.innerText.trim()).sort()
      const pieces = dry.querySelectorAll('h1,h2,.media,.row,.tag,.actions>.btn,.eyebrow,.facts,.timeline,.caption')
      const fits = [...pieces].every(el=>{
        const r=el.getBoundingClientRect()
        return r.left>=0 && r.right<=innerWidth && r.top>innerHeight*.08 && r.bottom<innerHeight*.81
      })
      return {
        index:+index, build:+build, sink:+sink, level:+level, y:scrollY,
        interactive:!dry.inert, clipped:dry.style.clipPath.startsWith('polygon'),
        wet:!!stage.querySelector('.wet section'), count:dry.querySelectorAll('section').length,
        tools:[...dry.querySelectorAll('[data-tool]')].map(el=>el.dataset.tool),
        cursors, fits, canvases:document.querySelectorAll('canvas').length
      }
    })
    const seek = async progress => {
      await page.evaluate(p => scrollTo(0, Math.ceil((document.documentElement.scrollHeight-innerHeight)*p)), progress/last)
      // Rendering can take longer than a fixed delay on software WebGL.
      await page.waitForFunction(n=>{
        const target=scrollY/(document.documentElement.scrollHeight-innerHeight)*n
        return +document.querySelector('.stage').dataset.position===target
      },last,{timeout:5000})
      return sample()
    }
    const intro = await sample()
    assert(intro.interactive && intro.canvases===1 && intro.fits && intro.sink===0)
    if(mobile){
      assert.equal(await page.locator('.stage canvas').evaluate(el=>el.width),viewport.width)
      assert.equal(await page.locator('#refraction').count(),0)
      const portrait=page.locator('.portrait')
      assert.match(await portrait.locator('img').getAttribute('src'),/preview\.webp$/)
      await portrait.locator('.image-open').tap()
      await page.locator('.media-viewer[open] img').evaluate(el=>el.decode())
      assert.match(await page.locator('.media-viewer[open] img').getAttribute('src'),/portrait\.png$/)
      await swipe(-120)
      assert.equal(await page.locator('[data-crossing]').count(),0)
      await page.keyboard.press('Escape')
      await swipe(120)
      await swipe(-18)
      await swipe(-10,100)
      assert.equal(await page.locator('[data-crossing]').count(),0)
    }
    await page.waitForTimeout(60_200)
    assert.deepEqual(await sample(),intro)
    console.log(viewport.width,'idle intro passed')
    const checkResume = async () => {
      const link = page.getByRole('link',{name:'Résumé',exact:true})
      const pending = page.waitForEvent('download')
      if(mobile) await link.tap()
      else await link.click()
      const file = await pending
      assert.equal(file.suggestedFilename(),'Swapnil_Phadke_SDE_Resume.pdf')
      assert.equal(await file.failure(),null)
    }
    await checkResume()
    // The camera should already be travelling during the readable intro.
    // Check that one input produces intermediate poses and comes to rest.
    const poses = await page.evaluate(async n=>{
      const stage = document.querySelector('.stage')
      const card = stage.querySelector('.card')
      const target = Math.ceil((document.documentElement.scrollHeight-innerHeight)*.14/n)
      const positions = []
      const start = card.style.transform
      scrollTo(0,target)
      const deadline = performance.now()+3000
      while(performance.now()<deadline){
        await new Promise(requestAnimationFrame)
        const position = +stage.dataset.position
        if(position>=.14) break
        if(position>0) positions.push(position)
      }
      return {positions,changed:start!==card.style.transform}
    },last)
    assert(poses.changed && poses.positions.length>0)
    assert(poses.positions.every((p,i)=>i===0 || p>=poses.positions[i-1]))
    assert.equal((await sample()).level,intro.level)
    assert.deepEqual(await seek(0),intro)
    // Check actual scroll distance too, so a shorter chapter cannot rush the hold.
    await page.evaluate(() => scrollTo(0, innerHeight * 1.7))
    await page.waitForTimeout(700)
    assert.equal((await sample()).level,intro.level)
    const beforeDive = await sample()
    const pearl = page.getByRole('button',{name:/^Dive$/i})
    if(mobile) await pearl.tap()
    else await pearl.press('Enter')
    const deep = page.locator('dialog.dive[open]')
    await deep.waitFor()
    const readyBelow = () => deep.locator('.seabed:not([inert])').waitFor()
    const closed = async () => {
      await deep.waitFor({state:'detached'})
      assert(await pearl.evaluate(el=>document.activeElement===el))
    }
    await readyBelow()
    assert.equal((await sample()).canvases,1)
    assert.equal(await deep.locator('.recover').count(),0)
    assert.match(await deep.innerText(),/Scroll through a chapter/)
    await deep.getByRole('button',{name:'Pause motion'}).click()
    await page.mouse.wheel(0,750)
    await page.waitForTimeout(200)
    assert.equal((await sample()).y,beforeDive.y)
    await deep.getByRole('button',{name:'Resume motion'}).click()
    await page.keyboard.press('Escape')
    await closed()
    assert.deepEqual(await sample(),beforeDive)
    console.log(viewport.width,'empty dive, scroll lock and escape passed')
    const partial = await seek(.375)
    const filter=await page.locator('.wet .chapter').evaluate(el=>getComputedStyle(el).filter)
    if(mobile) assert.equal(filter,'none')
    else assert.match(filter,/refraction/)
    assert.equal(await pearl.count(),0)
    assert(partial.sink>0 && partial.sink<1 && partial.clipped && partial.wet && !partial.interactive)
    await page.waitForTimeout(650)
    assert.deepEqual(await sample(),partial)
    const portraitPose = () => page.locator('.layer:not(.wet) .visual').evaluate(el=>[
      getComputedStyle(el).transform, el.closest('.card').style.transform
    ].join(' '))
    const catchPose = await portraitPose()
    await seek(.45)
    assert.notEqual(await portraitPose(),catchPose)
    await seek(.375)
    assert.equal(await portraitPose(),catchPose)
    assert.deepEqual(await seek(0),intro)
    await pearl.click()
    await readyBelow()
    assert.equal(await deep.locator('.recover').count(),0)
    await deep.locator('.surface').click()
    await closed()

    for(let i=0;i<last;i++){
      if(mobile){
        const started=await page.evaluate(()=>performance.now())
        await swipe(i%2 ? -480 : -70)
        if(i===0) await swipe(-130) // momentum or a second gesture cannot skip a chapter
        await page.waitForFunction(()=>Number(document.querySelector('.stage[data-crossing]')?.dataset.level)<0,undefined,{timeout:2500})
        // Placement starts as the chapter emerges and can finish before
        // Playwright gets back to the page after the longer crossing.
        await page.waitForFunction(index=>{
          const stage=document.querySelector('.stage')
          return +stage.dataset.index===index && +stage.dataset.build<1 &&
            stage.querySelectorAll('[data-placing] > .cursor').length===3
        },i+1,{timeout:2500})
        await page.waitForFunction(()=>!document.querySelector('.stage').hasAttribute('data-crossing'),undefined,{timeout:2500})
        assert(await page.evaluate(()=>performance.now())-started>=1350)
        assert.equal(await page.evaluate(()=>scrollY),Math.ceil(await page.evaluate(p=>(document.documentElement.scrollHeight-innerHeight)*p,(i+1)/last)))
      }else{
        const empty = await seek(i+.6)
        assert(!empty.count && !empty.wet && !empty.cursors.length && !empty.tools.length)
        await seek(i+.83)
        await page.waitForFunction(() => {
          const progress = Number(document.querySelector('.stage').dataset.build)
          return progress >= .46 && progress < .85
        }, undefined, {timeout:5000})
      }
      const building = await sample()
      assert.equal(building.index,i+1)
      assert.equal(building.level,intro.level)
      if(!mobile) assert(building.build<1)
      assert(building.count===1 && !building.wet && building.sink===0)
      assert.deepEqual([...new Set(building.tools)],!mobile && tools[i]?[tools[i]]:[])
      if(i===3) assert(await page.locator('.layer:not(.wet) .blueprint svg').count())
      await page.waitForSelector('.stage[data-build="1"]',{timeout:5000})
      const ready = await sample()
      assert.equal(ready.y,building.y)
      assert(ready.count===1 && ready.interactive && ready.fits && ready.index===i+1 &&
        ready.build===1 && !ready.cursors.length && !ready.tools.length, JSON.stringify(ready))
      if(ready.index===last) await checkResume()
      const cards = page.locator('.layer:not(.wet) .media')
      for(const card of await cards.all()){
        const ratio = await card.evaluate(el=>el.offsetWidth/el.offsetHeight)
        const portrait = mobile || await card.evaluate(el=>el.classList.contains('phone'))
        assert(Math.abs(ratio-(portrait?9/16:16/9))<.015)
      }
      const videos = cards.locator('.video-start')
      assert.equal(await videos.count(),({4:1,5:1,6:2})[ready.index]??0)
      for(const start of await videos.all()){
        if(mobile) await start.tap()
        else await start.click()
        await page.waitForFunction(()=>document.querySelector('dialog[open] video')?.currentTime>.25)
        assert(await page.locator('dialog[open] video').evaluate(v=>!v.muted && v.volume===1))
        await page.keyboard.press('Escape')
        assert.equal(await page.locator('.media-viewer[open]').count(),0)
      }
      if(i===0){
        await pearl.click()
        await readyBelow()
        const card = deep.getByRole('button',{name:'Recover Swapnil Phadke'})
        assert.equal(await deep.locator('.recover').count(),1)
        assert.equal(await deep.locator('.wreck .intro .portrait').count(),1)
        await deep.getByRole('button',{name:'Back to Surface'}).click()
        await closed()
        assert.deepEqual(await sample(),ready)
        await pearl.click()
        await readyBelow()
        if(mobile) await card.tap()
        else await card.press('Enter')
        await closed()
        assert.deepEqual(await sample(),intro)
        await seek(.83)
        await page.waitForSelector('.stage[data-index="1"][data-build="1"]')
        const paper = page.locator('.layer:not(.wet) .timeline')
        await seek(1.365)
        const curled = await paper.evaluate(el=>getComputedStyle(el).transform)
        await seek(1.41)
        assert.notEqual(await paper.evaluate(el=>getComputedStyle(el).transform),curled)
        await seek(1.365)
        assert.equal(await paper.evaluate(el=>getComputedStyle(el).transform),curled)
        console.log(viewport.width,'recovery, focus and reversible frame and paper passed')
      }
      assert.equal((await seek(i+1)).build,1)
    }
    assert.equal((await seek(last+1)).level,intro.level)
    if(mobile) {
      await swipe(-130)
      assert.equal(await page.locator('[data-crossing]').count(),0)
      await swipe(130)
      await page.waitForSelector('.stage[data-index="7"]:not([data-crossing])',{timeout:2500})
      assert((await sample()).interactive)
      await page.setViewportSize({width:viewport.height,height:viewport.width})
      await page.waitForFunction(()=>scrollY===Math.ceil((document.documentElement.scrollHeight-innerHeight)*7/8),undefined,{timeout:2500})
      assert.equal((await sample()).index,7)
      await page.setViewportSize(viewport)
      await page.waitForFunction(()=>scrollY===Math.ceil((document.documentElement.scrollHeight-innerHeight)*7/8),undefined,{timeout:2500})
      assert.equal((await sample()).index,7)
      await swipe(-100)
      await page.waitForSelector('.stage[data-index="8"]:not([data-crossing])',{timeout:2500})
      console.log('Single-swipe navigation and boundaries passed')
    }
    await pearl.click()
    await readyBelow()
    assert.deepEqual(await deep.locator('.wreck').evaluateAll(els=>els.map(el=>el.dataset.id)),
      ['achievements','websites','frame','histora','trailmedic','fraudshield','qualification','intro'])
    assert(await deep.locator('.wreck .blueprint polygon').count()>20)
    if(mobile){
      await swipe(-200)
      await page.waitForFunction(()=>document.querySelector('.seabed').scrollTop>0)
      assert.equal(await page.locator('.stage[data-crossing]').count(),0)
    }
    await deep.getByRole('button',{name:'Recover TrailMedic'}).click()
    await closed()
    await page.waitForSelector('.stage[data-index="3"][data-build="1"]')
    assert.equal((await sample()).y,Math.ceil(await page.evaluate(n=>(document.documentElement.scrollHeight-innerHeight)*3/n,last)))
    assert.equal((await seek(1)).index,1)
    assert.equal((await seek(5.375)).index,5)
    await page.waitForTimeout(1900)
    assert.equal((await sample()).index,5)
    assert.equal((await sample()).build,1)
    await page.locator('.shortcut').click()
    assert.equal((await sample()).index,2)
    await page.locator('.toggle').click()
    assert.equal(await page.locator('.sheet').count(),last+1)
    assert.equal(await page.locator('.sheet .cursor,.sheet [data-tool]').count(),0)
    assert.equal(await page.locator('.pearl').count(),0)
    await page.locator('.simple-dive').click()
    await readyBelow()
    assert.equal(await deep.locator('.recover').count(),last)
    await page.keyboard.press('Escape')
    await deep.waitFor({state:'detached'})
    assert.equal(await page.locator('canvas').count(),0)
    assert.match(await page.locator('.count').innerText(),/^03/)
    for(let i=0;i<=last;i++){
      const button = page.locator('nav button').nth(i)
      await button.click()
      await page.waitForTimeout(100)
      assert.equal(await button.getAttribute('aria-current'),'step')
    }
    await page.locator('.toggle').click()
    await page.waitForSelector('.stage canvas')
    assert.equal((await sample()).index,last)
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.reload()
    await page.waitForSelector('.sheet')
    assert.equal(await page.locator('.sheet').count(),last+1)
    assert.equal(await page.locator('canvas').count(),0)
    await page.locator('.brand').click()
    await page.locator('.simple-dive').click()
    await readyBelow()
    assert.equal(await deep.locator('.recover').count(),0)
    await page.keyboard.press('Escape')
    await page.evaluate(()=>scrollTo(0,innerHeight*1.2))
    await page.waitForTimeout(250)
    await page.locator('.simple-dive').click()
    await readyBelow()
    await deep.getByRole('button',{name:'Swapnil Phadke'}).click()
    await deep.waitFor({state:'detached'})
    assert((await page.evaluate(()=>scrollY))<20)
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null})
    await page.reload()
    await page.waitForSelector('.sheet')
    assert.equal(await page.locator('.sheet').count(),last+1)
    assert.equal(await page.locator('canvas').count(),0)
    assert.deepEqual(errors,[])
    console.log(viewport.width,'transitions, navigation, layout and fallback checks passed')
  } finally {
    await browser.close()
  }
}
try {
  const results=await Promise.allSettled([
    verify({width:1366,height:768}),verify({width:390,height:844})
  ])
  for(const result of results) if(result.status==='rejected') throw result.reason
} finally {
  await server.close()
}
