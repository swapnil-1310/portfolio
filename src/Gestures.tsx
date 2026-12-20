import type { CSSProperties, ReactNode } from 'react'
import { number } from './chapters'
import { range, smooth } from './motion'
import { Cursor } from './Assembly'
import './gestures.css'

type Tool = 'scanner'|'pulse'|'resize'|'seal'|'plane'
type Props = { progress: number; children: ReactNode }
const ease = (p: number, a: number, b: number) => smooth(range(p,a,b))

// Every effect samples the same chapter clock. At rest the overlays are removed.
function Instrument({tool,progress,children,style}: Props & {tool:Tool; style?:CSSProperties}) {
  if (progress >= 1) return null
  return <div aria-hidden className={'instrument '+tool} data-tool={tool} style={{
    opacity:ease(progress,.06,.2)*(1-ease(progress,.82,.98)), ...style
  }}>
    {children}
    {tool!=='pulse' && tool!=='resize' && <span className="tool-hand">
      <Cursor tool={1} progress={progress} start={.12} end={.84}/>
    </span>}
  </div>
}

export function reveal(progress:number, start:number, duration=.24):CSSProperties | undefined {
  const t = ease(progress,start,start+duration)
  if(t===1) return
  return {clipPath:`inset(-8px ${100*(1-t)}% -8px -8px)`, transform:`translateX(${(1-t)*12}px)`}
}

export function Draft({progress,entries}: {progress:number; entries:string[]}) {
  const y = range(progress,.12,.78)
  return <div className="piece timeline">
    <div className="contents" style={{'--draw':y} as CSSProperties}>
      <i className="axis" style={{transform:`scaleY(${y})`}}/>
      <ol>{entries.map((entry,i)=>{
        const hit = (i+.5)/entries.length
        const start = .12 + hit*.66
        const t = ease(progress,start,start+.16)
        const snap = (1-t)*22 - 2*Math.sin(t*Math.PI)
        return <li key={i}>
          <i className="knot" style={{transform:`scale(${t+.35*Math.sin(t*Math.PI)})`}}/>
          <span style={{
            position:'relative',transform:`translateX(${snap}%)`,opacity:ease(progress,start-.035,start+.03)
          }}>
            <small>{number(i+1)}</small>{entry}
            {progress<start+.18 && <Cursor tool={1} progress={progress} start={start} end={start+.145}/>}
          </span>
        </li>
      })}</ol>
      <span className="draft-tip" style={{top:y*100+'%'}}>
        <Cursor tool={2} progress={progress} start={.12} end={.78}/>
      </span>
    </div>
  </div>
}

export function Scanner({progress}: {progress:number}) {
  const x = ease(progress,.12,.86)
  return <Instrument tool="scanner" progress={progress} style={{left:x*100+'%'}}>
    <i/><svg viewBox="0 0 36 36"><path d="M18 2 31 7V17Q30 28 18 34Q6 28 5 17V7Z"/><path d="m12 17 4 4 8-9"/></svg>
  </Instrument>
}

export function Pulse({progress}: {progress:number}) {
  return <Instrument tool="pulse" progress={progress}>
    <svg viewBox="0 0 200 80">
      <path pathLength="1" strokeDasharray="1" strokeDashoffset={1-ease(progress,.24,.8)}
        d="M0 41H39L49 31 60 41H77L90 67 106 7 120 53 130 41H153L159 35 167 41H200"/>
    </svg>
  </Instrument>
}

export function Resize({progress}: {progress:number}) {
  return <Instrument tool="resize" progress={progress}>
    <svg viewBox="0 0 30 30"><rect x="2" y="2" width="26" height="26" rx="4"/><path d="M8 8 22 22M8 16V8H16M14 22H22V14"/></svg>
  </Instrument>
}

export function Stamp({progress}: {progress:number}) {
  const step = range(progress,.08,.92)*4
  const row = Math.min(3, Math.floor(step))
  const phase = step-row
  const travel = row===3 ? 0 : ease(phase,.54,1)
  const pressure = ease(phase,.04,.32)*(1-ease(phase,.4,.72))
  return <Instrument tool="seal" progress={progress} style={{
      top:(row+.5+travel)*25+'%',
      transform:`translateY(-50%) scale(${1.08-.32*pressure}) rotate(${-8-9*Math.sin(step*Math.PI)}deg)`
    }}>
      <svg viewBox="0 0 60 60">
        <circle cx="30" cy="30" r="27" strokeDasharray="2 2"/><circle cx="30" cy="30" r="22"/>
        <path fill="currentColor" d="M30 15 34 25 45 26 37 33 39 44 30 38 21 44 23 33 15 26 26 25Z"/>
      </svg>
    </Instrument>
}

export function Flight({progress}: {progress:number}) {
  const t = ease(progress,.1,.89)
  const turn = t*Math.PI*3
  if(progress===1) return null
  return <>
    <svg className="flight-path" aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none"
      style={{clipPath:`inset(${Math.max(0,t*100-36)}% 0 ${100-t*100}% 0)`, opacity:1-ease(progress,.8,.97)}}>
      <path d="M85 0C85 14 97 19 97 33.33S85 53 85 66.67 97 86 97 100" vectorEffect="non-scaling-stroke"/>
    </svg>
    <Instrument tool="plane" progress={progress} style={{
      top:`${t*100}%`, right:`${9+6*Math.cos(turn)}%`
    }}>
      <svg viewBox="0 0 40 40" style={{transform:`rotate(${135-39*Math.sin(turn)}deg)`}}>
        <path d="M2 16 37 3 24 38 17 23Z M17 23 37 3M17 23 15 33 21 30"/>
      </svg>
    </Instrument>
  </>
}

// Only the incoming pieces receive transforms. The finished frames use normal layout.
export function visualStyle(kind:'scan'|'phone'|'film'|'browser', p:number, i=0):CSSProperties | undefined {
  if(p===1) return
  switch(kind) {
    case 'scan':
      return {clipPath:`inset(-5px calc(${(1-ease(p,.12,.86))*100}% - 3px) -5px -5px)`}
    case 'phone': {
      const t = ease(p,.04,.56)
      return {transform:`perspective(850px) rotateY(${(1-t)*88}deg) rotateZ(${(1-t)*-19}deg) scaleY(${.45+.55*t})`,
        opacity:ease(p,.02,.14),'--screen':ease(p,.79,.97)} as CSSProperties
    }
    case 'film':
      return {transformOrigin:'left center',transform:`perspective(1100px) rotateY(${(1-ease(p,.38,.88))*90}deg)`,opacity:ease(p,.38,.55)}
    case 'browser': {
      const t = ease(p,.24+i*.09,.76+i*.1)
      const offset=(i===0?1:-1)*(1-t)
      return {opacity:ease(p,.04+i*.09,.23+i*.09),
        transform:`translate(calc(${offset} * var(--spread-x)),calc(${offset} * var(--spread-y))) rotate(${offset*-6}deg) scale(${.74+t*.26})`}
    }
  }
}
