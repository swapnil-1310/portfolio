import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { clamp, descent, range, smooth } from './motion'
import { ui } from './chapters'

export const placementTime = (index:number)=>index===0 ? 1150 : 820

// Each newly entered dry chapter owns one clock. Reversing a partial dunk
// restores the finished layout without replaying the cursor sequence.
export function useAssembly(index: number, dry: boolean, recovering:boolean, drift:number, phone:boolean) {
  const previous = useRef<number | null>(null)
  const seen = useRef(new Set<number>())
  const [progress, setProgress] = useState(0)
  const offset = useRef(drift)
  useLayoutEffect(()=>{ offset.current = drift },[drift])
  useLayoutEffect(() => {
    const entering = previous.current !== index
    previous.current = index
    if (!dry || !entering || recovering || (phone && seen.current.has(index))) {
      setProgress(1)
      return
    }
    setProgress(0)
    const duration = seen.current.has(index) ? 980 : (index===0 ? 2440 : 1900)
    const entry = offset.current
    seen.current.add(index)
    // CSS moves the completed pieces and cursors together on phones.
    // React only needs to enable the controls once placement finishes.
    if(phone){
      const timer=window.setTimeout(()=>setProgress(1),placementTime(index))
      return ()=>window.clearTimeout(timer)
    }
    let previousTime = performance.now()
    let progress = 0
    let id = requestAnimationFrame(step)
    function step(now: number) {
      // Builders keep pace with a fast camera and finish by themselves when
      // the visitor pauses. Scrubbing back never untypes finished text.
      const advance = entry>=descent ? 1 : range(offset.current,entry,Math.min(entry+.29,descent))
      const elapsed = Math.max(0,now-previousTime)
      previousTime = now
      progress = Math.max(advance,clamp(progress+elapsed/duration))
      setProgress(progress)
      if (progress < 1) id = requestAnimationFrame(step)
    }
    return () => cancelAnimationFrame(id)
  }, [index, dry, recovering, phone])
  return dry && !recovering ? progress : 1
}

function Pointer({tool}:{tool:0|1|2}) {
  return <>
    <svg viewBox="0 0 22 25" width="21" height="24"><path fill="currentColor" stroke="#071219" strokeWidth="1.4" d="M1 1L20 15L10 16L5 24Z"/></svg>
    <span>{ui.cursors[tool]}</span>
  </>
}

export function PhoneCursors(){
  return <>{([0,1,2] as const).map(tool=>
    <span key={tool} className={'cursor tool'+tool} aria-hidden><Pointer tool={tool}/></span>
  )}</>
}

export function Cursor({tool, progress, start, end, wait=0, correction=false}: {
  tool:0|1|2; progress:number; start:number; end:number; wait?:number; correction?:boolean
}) {
  const arrive = start-wait
  const finish = Math.min(1,end+.14)
  if (progress >= finish || progress <= arrive-.1) return null
  const enter = 1-smooth(range(progress,arrive-.1,arrive))
  const leave = smooth(range(progress,end,finish))
  const released = correction && progress>.52 && progress<.61
  const press = progress>=start && progress<end && !released
  const action = correction && progress>.55 ? .61 : start
  const ring = range(progress,action,action+.105)
  const x = [-6,7,5][tool]*enter + [-10,12,-9][tool]*leave
  const y = [-8,-9,7][tool]*enter + [-9,-7,11][tool]*leave
  return <span className={'cursor tool'+tool} aria-hidden style={{
    transform: `translate(${x}vw,${y}dvh) scale(${(1-leave)*(press ? .85 : 1)})`,opacity:(1-enter)*(1-leave)
  }}>
    {ring>0 && ring<1 && <i style={{transform:`scale(${.3+ring})`,opacity:1-ring}}/>}
    <Pointer tool={tool}/>
  </span>
}

export function ChapterTitle({title, progress, index}: {title:string;progress:number;index:number}) {
  const intro=index===0
  if (!intro) {
    const active = Math.floor(range(progress,.08,.51)*(title.length-1))
    return <h2 aria-label={title}>
      {Array.from(title,(char,i)=>{
      const order = i/Math.max(1,title.length-1)
      const delay = .08+.43*order
      const t = range(progress,delay,delay+.14)
      const gap = (1-t)**3
      const direction=(index+i)%2 ? 1 : -1
      return <Fragment key={i}>
        {i===active && progress<.7 && <span className="type-track">
          <Cursor tool={0} progress={progress} start={.08} end={.56}/>
        </span>}
        <span aria-hidden style={t===1 ? undefined : {
        opacity:smooth(range(t,0,.39)),
        transform:`perspective(520px) translate3d(${gap*(order-.5)*3}em,${gap*direction*1.3}em,${gap*160}px) rotateX(${direction*gap*90}deg)`,
        textShadow:`${gap*.14}em 0 #56eaff, ${-gap*.14}em 0 #644bff`
        }}>{char===' '?'\u00a0':char}</span>
      </Fragment>
    })}</h2>
  }
  const count = Math.floor(range(progress,.115,.77)*title.length)
  return <h1 aria-label={title}>
    {Array.from({length:title.length+1},(_,i)=>
      <span key={i} aria-hidden className={i>title.indexOf(' ')?'surname':undefined}>
        {i===count && progress<1 && <span className="caret"><Cursor tool={0} start={.115} end={.79} progress={progress}/></span>}
        {title[i]===' ' ? <br/> :
          <span style={{visibility:i<count?'visible':'hidden'}}>{title[i]}</span>}
      </span>)}
  </h1>
}

export function IntroPiece({children, progress, layout=false}:{
  children: ReactNode; progress:number; layout?:boolean
}) {
  const start = layout ? .22 : .13
  const end = layout ? .47 : .72
  const drag = 1-smooth(range(progress,start,layout ? .48 : .52))
  const nudge = 1-smooth(range(progress,.61,.72))
  const settle = Math.sin(Math.PI*range(progress,end,end+.08))
  const x = layout ? -26*drag : 28*drag + 1.65*nudge
  const roll = layout ? 0 : -5*drag + 2.3*nudge - .35*settle
  return <div className={layout?'piece from-snap':'piece visual'} style={{
    transform: progress<end+.08 ? `translate(${x}vw,${-5*drag+settle*.4}dvh) rotate(${roll}deg)` : undefined,
    opacity:smooth(range(progress,start-.06,start+.03))
  }}>
    <div className="contents">{children}</div>
    <span className="grip">
      <Cursor tool={layout?2:1} start={start} end={end} progress={progress} correction={!layout}/>
    </span>
  </div>
}

