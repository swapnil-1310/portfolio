import { lazy, Suspense, useCallback, useLayoutEffect, useRef, useState, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { Page, WorkButton, type Jump } from './Chapter'
import { useAssembly } from './Assembly'
import { Icon } from './Media'
import { DiveControls, SimpleDive, useDive } from './Dive'
import { chapters, number, ui } from './chapters'
import { cameraPose, clamp, frameAt, last, range, rest, sinkingCard, smooth, stride, submerged, type Frame } from './motion'
import { listenForSwipes, scrollCamera } from './scrollCamera'
import './style.css'

const preference = matchMedia('(prefers-reduced-motion: reduce)')
const phoneScreen = matchMedia('(max-width: 700px), (pointer: coarse) and (max-height: 700px)')
const Water = lazy(()=>import('./Water'))
const initial = Math.max(0,chapters.findIndex(c=>c.id===location.hash.slice(1)))
document.title = ui.brand.join(' / ').toUpperCase() + ' — ' + chapters[0].title
function supported() {
  try {
    const ctx = document.createElement('canvas').getContext('webgl2')
    ctx?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!ctx
  } catch { return false }
}

function Stage({frame:scrollFrame,jump,fail,measure,wrecks,phone,crossing}:{wrecks:number[]; frame:Frame; jump:Jump; fail:()=>void; measure:(bottom:number)=>void; phone:boolean; crossing:boolean}) {
  const dry=useRef<HTMLDivElement>(null),wet=useRef<HTMLDivElement>(null)
  const {dive,change,depth} = useDive()
  const {index,sink,empty} = scrollFrame
  const recovering = dive?.exit === 'recover'
  const arriving = scrollFrame.drift < 0
  const build = useAssembly(index,!empty && (arriving || scrollFrame.level===rest),recovering,scrollFrame.drift,phone)
  // The camera crosses the very same mesh and clipping edge as the cards.
  const travel = smooth(range(depth,0,.82))
  const frame = dive ? {...scrollFrame,level:rest - travel*(rest+.06)} : scrollFrame
  const {level} = frame
  const inactive = !!dive || sink>0
  useLayoutEffect(()=>{
    if(inactive) dry.current?.querySelectorAll('video').forEach(video=>video.pause())
  },[inactive])
  const origin = dive?.origin
  const pose = cameraPose(scrollFrame,travel)
  const fall = sinkingCard(scrollFrame)
  let style: React.CSSProperties = {...pose,...fall,transform:(fall?.transform ?? '')+' '+pose.transform}
  if(origin){
    const t = smooth(range(depth,.08,1))
    const scale = 1 - (1-origin.scale)*t
    const offset = .045*innerHeight*scale*t + Math.sin(t*Math.PI)*innerHeight*.15
    style = {
      transformOrigin:'center',
      transform:`translate(${origin.x*t}px,${origin.y*t+offset}px) scale(${scale}) rotate(${origin.roll*t}deg)`
    }
  } else if(dive){
    style = {...pose,transform:`translateY(${-105*travel}%) scale(${1+.14*travel}) ${pose.transform}`}
  }
  const page=useMemo(()=><Page key={index} index={index} progress={phone?1:build} placing={phone && build<1} jump={jump}/>,[index,build,jump,phone])
  useLayoutEffect(()=>{
    const chapter=dry.current?.querySelector<HTMLElement>('.chapter')
    if(!chapter) return
    function update() {
      // Layout offsets stay independent of the cursor and sinking transforms.
      const parts=chapter!.querySelectorAll<HTMLElement>('.piece:not(.visual)>.contents,.media,.row,h2,.facts,.tag')
      let bottom=0
      for(const part of parts) {
        let y=part.offsetHeight
        for(let el:HTMLElement|null=part;el;el=el.offsetParent as HTMLElement|null) y+=el.offsetTop
        bottom=Math.max(y,bottom)
      }
      measure(Math.min(.8,bottom/dry.current!.clientHeight))
    }
    const observer=new ResizeObserver(update)
    observer.observe(chapter)
    update()
    return ()=>observer.disconnect()
  },[index,empty,measure])
  const emerging = arriving && scrollFrame.level<rest
  return <div className="stage" data-index={index} data-build={build} data-level={level} data-sink={sink}
    data-position={scrollFrame.position} data-crossing={crossing || undefined} data-recovering={recovering || undefined}>
    <div className="layer" ref={dry} inert={crossing || sink>0 || emerging || build<1 || !!dive}>
      {!empty && <div className="card" style={style}>{page}</div>}
    </div>
    <div className="layer wet" ref={wet} aria-hidden inert>
      {level<.79 && !empty && !emerging && (!dive || recovering) && <div className="card" style={style}>{page}</div>}
    </div>
    <Suspense fallback={null}>
      <Water frame={frame} build={phone?1:build} dry={dry} wet={wet} fail={fail} dive={dive} depth={depth} compact={phone}/>
      <DiveControls available={!crossing && build===1 && level===rest && !empty} wrecks={wrecks} jump={jump}
        dive={dive} change={change} depth={depth}/>
    </Suspense>
  </div>
}
function App(){
  const [webgl,setWebgl]=useState(supported)
  const [skip,setSkip]=useState(preference.matches)
  const [phone,setPhone]=useState(phoneScreen.matches)
  const stacked=skip||!webgl
  const [position,setPosition]=useState(initial)
  const camera = useMemo(()=>scrollCamera(initial,setPosition),[])
  const [wrecks,setWrecks] = useState<number[]>([])
  const previous = useRef(initial)
  const [bottom,measure]=useState(.75)
  const frame=useMemo(()=>frameAt(position,bottom),[position,bottom])
  const current=frame.index
  const target=useRef(initial)
  const main=useRef<HTMLElement>(null)
  const fail=useCallback(()=>setWebgl(false),[])
  const jump=useCallback((i:number)=>{
    // Explicit navigation skips the water, even when it crosses several chapters.
    previous.current = i
    if(stacked) document.getElementById(chapters[i].id)?.scrollIntoView()
    else window.scrollTo(0,Math.ceil(i*(document.documentElement.scrollHeight-innerHeight)/last))
    camera.cut(i)
  },[stacked,camera])

  useLayoutEffect(()=>{
    const reduce=()=>setSkip(preference.matches)
    const resize=()=>setPhone(phoneScreen.matches)
    preference.addEventListener('change',reduce)
    phoneScreen.addEventListener('change',resize)
    return ()=>{
      preference.removeEventListener('change',reduce)
      phoneScreen.removeEventListener('change',resize)
    }
  },[])

  useLayoutEffect(()=>{
    if(target.current || scrollY || stacked) jump(target.current)
    let distance=0
    function archive(index:number){
      setWrecks(found=>found.includes(index) ? found : [index,...found])
    }
    const stopSwipes = phone && !stacked ? listenForSwipes(direction=>{
      if(camera.crossing || document.querySelector('dialog[open]')) return
      const from=target.current
      const to=from+direction
      if(to<0 || to>last) return
      camera.cross(to,()=>{
        if(direction>0) archive(from)
        jump(to)
      })
    }) : undefined
    function sync(event?:Event) {
      if(!stacked && event?.type!=='scroll') distance=document.documentElement.scrollHeight-innerHeight
      if(camera.crossing || document.querySelector('dialog[open]')) return
      // Rotation changes the scroll distance represented by each chapter.
      if(phone && !stacked && event?.type==='resize') return jump(target.current)
      const from = previous.current
      const outgoing = stacked ? from : frameAt(from).index
      const threshold = outgoing + submerged
      let next:number
      let crossed:boolean
      if(stacked) {
        const items = Array.from(main.current!.children)
        const top = items.findIndex(node=>node.getBoundingClientRect().bottom>0)
        next = top < 0 ? last : top
        crossed = next > from
        const visible = items.findIndex(node=>node.getBoundingClientRect().bottom>innerHeight*.5)
        setPosition(visible<0?last:visible)
      } else {
        const progress = clamp(scrollY/distance)
        next = progress*last
        crossed = from < threshold && next >= threshold
        if(event?.type==='scroll') camera.follow(next)
        else camera.cut(next)
      }
      if(event?.type==='scroll' && crossed && outgoing<last){
        archive(outgoing)
      }
      previous.current = next
    }
    window.addEventListener('scroll',sync,{passive:true})
    window.addEventListener('resize',sync)
    sync()
    return ()=>{
      camera.cancel()
      stopSwipes?.()
      window.removeEventListener('scroll',sync)
      window.removeEventListener('resize',sync)
    }
  },[stacked,jump,camera,phone])

  useLayoutEffect(()=>{target.current=current},[current])

  const navButtons=useMemo(()=>chapters.map((c,i)=>
    <button key={c.id} onClick={()=>jump(i)} title={c.title} aria-label={c.title}
      aria-current={current===i?'step':undefined}/>
  ),[jump,current])

  return <div className={stacked?'static':phone?'animated paged':'animated'}>
    <div className="grid" aria-hidden style={stacked ? undefined : {
      transform:`translate3d(${Math.sin(position*Math.PI)*3}vw,${-4*position}vh,0)`
    }}/>
    <header>
      <button className="brand" onClick={()=>jump(0)}><Icon name="waves"/>{ui.brand[0]}<b>/</b>{ui.brand[1]}</button>
      <div className="tools">
        {webgl && <button className="toggle" onClick={()=>setSkip(!skip)}><Icon name="skip"/>{skip?ui.resumeEffects:ui.skip}</button>}
        <WorkButton jump={jump}/>
      </div>
    </header>
    <main ref={main} style={{height:stacked?undefined:`calc(${100*stride*last}svh + 100dvh)`}}>
      {stacked ? chapters.map((c,i)=><div className="sheet" id={c.id} key={c.id}><Page index={i} jump={jump}/></div>) :
        <Stage wrecks={wrecks} frame={frame} jump={jump} fail={fail} measure={measure} phone={phone} crossing={camera.crossing}/>}
    </main>
    <footer>
      <div className="count" aria-label={ui.current} aria-live="polite">{number(current+1)} <b>/</b> <span>{number(last+1)}</span></div>
      <nav aria-label={ui.nav} style={stacked ? undefined : {
        '--playhead': (position+.5)*100/chapters.length+'%'
      } as React.CSSProperties}>
        {navButtons}
      </nav>
      {stacked && <SimpleDive wrecks={wrecks} jump={jump}/>}
      <button className="scroll" onClick={()=>jump(current===last?0:current+1)}>
        {current===last?ui.back:phone?'Swipe up':ui.scroll}<Icon name={current===last?'up':'down'}/>
      </button>
    </footer>
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
