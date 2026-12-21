import { lazy, memo, Suspense, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {flushSync} from 'react-dom'
import {ui, type MediaSlot} from './chapters'
import {Cursor} from './Assembly'
import {range, smooth} from './motion'

const Blueprint = lazy(()=>import('./Blueprint'))

// A generic study in contour lines, drawn between two profile curves.
// The envelope opens up at the shoulders and dissolves into the grid.
const profile = [
  [38,188,188],[41,162,216],[47,140,234],[56,124,251],[68,111,266],
  [84,100,279],[96,96,286],[111,91,291],[124,90,294],[139,86,296],
  [148,86,295],[159,90,294],[169,86,292],[183,77,289],[196,67,285],
  [201,66,282],[205,71,279],[208,81,277],[212,84,274],[219,81,269],
  [224,77,266],[227,78,264],[230,89,261],[234,82,258],[238,81,256],
  [244,89,253],[249,91,251],[259,87,248],[266,89,247],[273,96,247],
  [276,110,247],[277,122,247],[280,139,247],[286,146,247],[302,145,249],
  [316,139,255],[327,128,267],[343,95,301],[359,54,340],[374,25,370],
  [390,4,396],[420,-30,440],[460,-55,480]
]
function edge(y: number, i: number) {
  const k = profile.findIndex(p => p[0] >= y)
  const a = profile[k-1], b = profile[k]
  const prev = profile[Math.max(0,k-2)], next = profile[Math.min(k+1,profile.length-1)]
  const length = b[0]-a[0], t = (y-a[0])/length
  return a[i]+(b[i]-a[i])*t*t*(3-2*t)+length*t*(1-t)*(
    (1-t)*(b[i]-prev[i])/(b[0]-prev[0])-t*(next[i]-a[i])/(next[0]-a[0]))
}
const bump = (x:number) => Math.exp(-x*x)
function etch(y: number) {
  const left = edge(y,1), right = edge(y,2)
  let d = ''
  for(let j=0;j<=100;j++) {
    const u = j/100, x = left+(right-left)*u
    const lift = (1-Math.exp(-(y-38)/29))*Math.sin(Math.PI*u)**.65
    const z = y + lift*(
      15*Math.sin(y*.025+u*4)+6*Math.cos(u*8-y*.036)
      +15*bump((x-119)/37)*bump((y-159)/21)
      -13*bump((x-139)/53)*bump((y-192)/25)
      -24*bump((x-215)/23)*bump((y-186)/44)
      -38*bump((x-193)/59)*bump((y-264)/45)
      +19*Math.sin(x*.034)*bump((y-355)/54))
    d += (j?'L':'M')+x.toFixed(1)+' '+z.toFixed(1)
  }
  return d
}
const Portrait = memo(function Portrait() {
  const ink = useId()
  const lines = Array.from({length:155},(_,i) => etch(39+i*2.6)).join('')
  return <svg className="portrait-art" viewBox="0 0 380 454" preserveAspectRatio="xMidYMax meet" aria-hidden>
    <defs>
      <linearGradient id={ink} x1="0" x2="0.95" y1="0" y2=".35">
        {['#58caff','#f6ffff','#92e2ff','#e3fdff','#86bafe','#4758fa','#45bcfb','#dffeff'].map((color,i)=>
          <stop key={color} offset={i/7} stopColor={color}/>)}
      </linearGradient>
    </defs>
    <circle cx="192" cy="184" r="152" stroke="#c3efff" strokeOpacity=".36" strokeWidth=".8" fill="none"/>
    <circle cx="192" cy="184" r="161" stroke="#a3cbff" strokeOpacity=".65" strokeDasharray="1 8" fill="none"/>
    <path d={lines} stroke={`url(#${ink})`} strokeWidth="1.25" fill="none"/>
  </svg>
})

function Halo() {
  return <svg aria-hidden className="halo" viewBox="0 0 380 454" fill="none">
    <g transform="rotate(-26 190 190)">
      <ellipse cx="190" cy="190" rx="234" ry="53" stroke="#86bfff" strokeOpacity=".24"/>
      <path d="M-44 190a234 53 0 0 0 468 0" stroke="#d2ffff" strokeWidth="1.15"/>
      <circle cx="406" cy="170" r="4" fill="#8affff"/>
      <path className="flare" fill="white" d="M16 197Q18 223 39 225Q18 227 16 253Q14 227 -7 225Q14 223 16 197"/>
    </g>
  </svg>
}
export function Icon({name}: {name:'arrow'|'up'|'down'|'work'|'file'|'waves'|'play'|'skip'|'fullscreen'|'image'|'mail'|'code'|'network'}) {
  const paths = {
    waves:'M1 6 Q4 3 8 6 T16 6 T24 6 M1 12 Q4 9 8 12 T16 12 T24 12 M1 18 Q4 15 8 18 T16 18 T24 18',
    arrow:'M5 19 19 5 M6 5H19V18',up:'M12 21V3M5 10l7-7 7 7',down:'M12 3v18m-7-7 7 7 7-7',
    work:'M4 5 19 20 M5 20H19V6',file:'M5 2H14L19 7V22H5Z M14 2V8H19 M9 12H15M9 16H14',
    skip:'M2 5 11 12 2 19Z M13 5 22 12 13 19Z',play:'M7 3 21 12 7 21Z',
    image:'M2 4H22V20H2ZM2 17 8 11 13 16 17 12 22 17M15 8h.5v.5H15Z',
    fullscreen:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',
    mail:'M2 5H22V19H2ZM2 5 12 13 22 5',code:'M7 7 2 12 7 17M17 7 22 12 17 17M14 4 10 20',
    network:'M5 8V20M5 4v.5 M10 20V8M10 13C10 6 20 6 20 13V20'
  }
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden><path d={paths[name]}/></svg>
}

function MediaViewer({slot}:{slot:MediaSlot}){
  const dialog = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const player = useRef<HTMLVideoElement>(null)
  const [open,setOpen] = useState(false)
  const [expanded,setExpanded] = useState(false)
  const video = slot.kind==='video'

  useLayoutEffect(()=>{
    if(!open) return
    const element = dialog.current!
    const start = window.scrollY
    element.showModal()
    return ()=>{
      element.close()
      window.scrollTo(0,start)
      trigger.current?.focus({preventScroll:true})
    }
  },[open])

  function show(){
    // Mount the player during the click so playback can start with sound.
    flushSync(()=>setOpen(true))
    if(player.current){
      player.current.muted = false
      player.current.volume = 1
      void player.current.play().catch(()=>player.current?.focus())
    }
  }
  function close(){
    const fullscreenElement = document.fullscreenElement
    if(fullscreenElement && dialog.current?.contains(fullscreenElement)){
      void document.exitFullscreen().catch(()=>{})
    }
    player.current?.pause()
    setExpanded(false)
    setOpen(false)
  }
  async function fullscreen(){
    const media = player.current as (HTMLVideoElement & {webkitEnterFullscreen?:()=>void}) | null
    try {
      if(document.fullscreenElement) await document.exitFullscreen()
      else if(document.fullscreenEnabled) await panel.current!.requestFullscreen()
      else if(media?.webkitEnterFullscreen) media.webkitEnterFullscreen()
      else setExpanded(value=>!value)
    } catch {
      setExpanded(value=>!value)
    }
  }
  const preview = slot.poster ?? (video ? undefined : slot.src)
  const action = video ? ui.playVideo : ui.openImage
  return <>
    {preview && <img src={preview} decoding="async" alt={video?'':slot.label}/>}
    <button ref={trigger} className={'media-trigger '+(video?'video-start':'image-open')}
      aria-haspopup="dialog" aria-label={action+' '+slot.label} onClick={show}>
      <span><Icon name={video?'play':'fullscreen'}/></span>
    </button>
    <dialog ref={dialog} className="media-viewer" data-expanded={expanded || undefined}
      aria-label={slot.label} onCancel={event=>{event.preventDefault();close()}}
      onClick={event=>{if(event.target===event.currentTarget)close()}}>
      {open && <div ref={panel} className="media-player">
        <div className="media-toolbar">
          <button type="button" aria-pressed={expanded} onClick={fullscreen}>{ui.fullscreen}<Icon name="fullscreen"/></button>
          <button type="button" onClick={close}>{ui.close}</button>
        </div>
        {video ? <video ref={player} controls playsInline src={slot.src} poster={slot.poster} aria-label={slot.label}/> :
          <img src={slot.src} alt={slot.label}/>}
      </div>}
    </dialog>
  </>
}

export function Media({slot, shape='screen', children, progress=1}:{slot:MediaSlot; shape?:'portrait'|'phone'|'model'|'screen'|'browser'; children?:ReactNode; progress?:number}) {
  const label = smooth(range(progress,.74,.86))
  return <div className={'media '+shape}>
    {shape==='browser' && <div className="bar"><i/><i/><i/></div>}
    <div className="viewport">
      {slot.src ? <MediaViewer key={slot.src} slot={slot}/> :
        <>
          {shape==='portrait' ? <Portrait/> : shape==='model' ?
            <Suspense fallback={null}><Blueprint progress={progress}/></Suspense> :
            <span className="symbol"><Icon name={slot.kind==='video'?'play':'image'}/></span>}
          <span className="caption" style={shape!=='portrait'|| label===1 ? undefined : {
            transform:`translate(${(1-label)*14}%,${(label-1)*130}%)`,
            visibility:progress<.62?'hidden':undefined
          }}>
            {slot.label}
            {shape==='portrait' && <Cursor tool={2} progress={progress} start={.74} wait={.11} end={.86}/>}
          </span>
        </>}
    </div>
    {shape==='portrait' && !slot.src && <Halo/>}
    {shape!=='phone' && shape!=='browser' && <div className="corners" aria-hidden><i/><i/><i/><i/></div>}
    {children}
  </div>
}
