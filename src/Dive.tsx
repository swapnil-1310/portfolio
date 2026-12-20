import { memo, useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Page, type Jump } from './Chapter'
import { chapters, ui } from './chapters'
import { Icon } from './Media'
import { clamp, smooth } from './motion'
import './dive.css'

const labels = ui.deep
type Origin = { x:number; y:number; scale:number; roll:number }
export type Dive = { paused:boolean; exit?:'return'|'recover'; origin?:Origin }
type Common = { wrecks:number[]; jump:Jump }
type Controls = Common & {
  available:boolean
  dive:Dive|null
  change:(value:Dive|null)=>void
  depth:number
  simple?:boolean
}

// Only this camera trip is timed. Scrolling drives every ordinary dunk.
export function useDive(){
  const [dive, change] = useState<Dive|null>(null)
  const [depth, setDepth] = useState(0)
  const travel = useRef(0)
  const open = dive !== null
  const exit = dive?.exit
  useLayoutEffect(()=>{
    if(!open) return
    let last = performance.now()
    let id = requestAnimationFrame(step)
    function step(now:number){
      const elapsed = Math.min(90, Math.max(0, now-last))
      last = now
      travel.current = clamp(travel.current + elapsed / (exit ? -1150 : 1350))
      setDepth(smooth(travel.current))
      if(exit && travel.current === 0) change(null)
      else if(exit || travel.current < 1) id = requestAnimationFrame(step)
    }
    return ()=>cancelAnimationFrame(id)
  },[open,exit])
  return {dive,change,depth}
}

const Wreck = memo(function Wreck({index, jump, recover}:{
  index:number; jump:Jump; recover:(index:number, origin:Origin)=>void
}){
  const preview = useRef<HTMLDivElement>(null)
  const chapter = chapters[index]
  useLayoutEffect(()=>{
    const art = preview.current!
    const panel = art.parentElement!
    const page = art.firstElementChild as HTMLElement
    function fit(){
      const scale = Math.min(panel.clientWidth * .88 / page.offsetWidth, panel.clientHeight * .84 / page.offsetHeight)
      art.style.setProperty('--fit',String(scale))
    }
    const observer = new ResizeObserver(fit)
    observer.observe(panel)
    observer.observe(page)
    fit()
    return ()=>observer.disconnect()
  },[])
  function lift(){
    const art = preview.current!
    const bounds = art.getBoundingClientRect()
    const panel = art.parentElement!
    const pose = new DOMMatrixReadOnly(getComputedStyle(panel).transform)
    recover(index, {
      x:bounds.left + bounds.width/2 - innerWidth/2,
      y:bounds.top + bounds.height/2 - innerHeight/2,
      scale:Number(getComputedStyle(art).getPropertyValue('--fit'))*Math.hypot(pose.a,pose.b),
      roll:Math.atan2(pose.b,pose.a)*180/Math.PI
    })
  }
  return <div className="wreck" data-id={chapter.id}>
    <div className="relic">
      <div className="wreck-preview" ref={preview} inert aria-hidden>
        <Page index={index} jump={jump}/>
      </div>
      <button className="recover" aria-label={labels.recover+' '+chapter.title} onClick={lift}>
        <span>{labels.recover}<Icon name="up"/></span>
      </button>
    </div>
  </div>
})

export function DiveControls({available,dive,depth,change,jump,wrecks,simple}:Controls){
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const selected = useRef(false)
  const open = dive !== null
  const recovering = dive?.exit === 'recover'
  useLayoutEffect(()=>{
    if(!open) return
    const node = dialog.current!
    const opener = trigger.current!
    const start = scrollY
    selected.current = false
    node.showModal()
    return ()=>{
      node.close()
      if(!selected.current) window.scrollTo(0,start)
      opener.focus({preventScroll:true})
    }
  },[open])
  function back(){
    if(dive && !dive.exit) change(simple ? null : {...dive,exit:'return'})
  }
  const recover = useCallback((index:number, origin?:Origin)=>{
    if(!dive || dive.exit) return
    selected.current = true
    change(simple ? null : {...dive,exit:'recover',origin})
    jump(index)
  },[change,dive,jump,simple])
  const arrival = clamp((depth-.52)/.48)
  const style = {
    '--arrival':arrival,
    '--descent':(1-arrival)*38+'dvh'
  } as CSSProperties
  return <>
    <button ref={trigger} className={simple?'simple-dive':'pearl'} aria-haspopup="dialog"
      hidden={!available && !dive} onClick={()=>change({paused:false})}>
      {!simple && <span className="beacon" aria-hidden><i/></span>}
      <span>{labels.dive}</span>
    </button>
    <dialog className="dive" ref={dialog} aria-label={labels.name} data-leaving={dive?.exit}
      onCancel={event=>{event.preventDefault();back()}} style={style}>
      {dive && <>
        <div className="deep-head">
          <span><Icon name="waves"/>{labels.name}</span>
          <button className="surface" onClick={back}>{labels.close}<Icon name="up"/></button>
          {!simple && <button className="pause" onClick={()=>change({...dive,paused:!dive.paused})}
            aria-label={dive.paused?labels.play:labels.pause}>
            {dive.paused?<Icon name="play"/>:<i/>}
          </button>}
        </div>
        <div className="seabed" inert={depth<1 || recovering} data-count={wrecks.length}>
          {!wrecks.length && <p className="empty-sea">{labels.empty}</p>}
          {wrecks.map(index=>simple ?
            <button className="recover" key={index} onClick={()=>recover(index)}>
              {chapters[index].title}<Icon name="up"/>
            </button> :
            <Wreck key={index} index={index} jump={jump} recover={recover}/>)}
        </div>
      </>}
    </dialog>
  </>
}

export function SimpleDive(props:Common){
  const [dive,change] = useState<Dive|null>(null)
  return <DiveControls {...props} simple available dive={dive} change={change} depth={1}/>
}
