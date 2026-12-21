import { type CSSProperties, type ReactNode } from 'react'
import { Cursor, IntroPiece, ChapterTitle, PhoneCursors, placementTime } from './Assembly'
import { Draft, Flight, Pulse, Resize, Scanner, Stamp, reveal, visualStyle } from './Gestures'
import { range, smooth } from './motion'
import { Icon, Media } from './Media'
import { type Chapter, type LinkSlot, number, ui, workIndex, chapters, resume } from './chapters'

function Link({slot,children}:{slot:LinkSlot;children?:ReactNode}) {
  const inner = <>{children}{slot.label}{slot.href && <Icon name={slot.download?'down':'arrow'}/>}</>
  return slot.href ? <a href={slot.href} download={slot.download}>{inner}</a> : <span>{inner}</span>
}
export type Jump = (index:number)=>void

function Snap({children,progress,start,duration}:{
  children:ReactNode; progress:number; start:number; duration:number
}){
  const phase = range(progress,start,start+duration)
  const drag = 1-smooth(range(phase,0,.82))
  const settle = Math.sin(Math.PI*range(phase,.76,1))
  return <span className="snap-label" style={phase===1 ? undefined : {
    opacity:smooth(range(phase,0,.2)),
    transform:`translateX(${-32*drag+settle*3}px)`
  }}>
    {children}
    {phase<1 && <Cursor tool={2} progress={progress} start={start} end={start+duration*.8}/>}
  </span>
}
export function WorkButton({jump,primary=false}:{jump:Jump;primary?:boolean}) {
  return <a className={primary?'btn primary':'shortcut'} href={'#'+chapters[workIndex].id}
    onClick={e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();jump(workIndex)}}}>
      {ui.work}<Icon name={primary?'work':'arrow'}/>
    </a>
}
export function Page({index,progress=1,jump,placing=false}:{index:number;progress?:number;jump:Jump;placing?:boolean}) {
  const c: Chapter = chapters[index]
  const intro = c.id==='intro'
  const head = <>
    <div className="eyebrow" style={{visibility:progress<.1?'hidden':undefined}}>
      <span style={!intro && progress<.5 ? {
        transform:`scale(${1+5*(1-smooth(range(progress,.1,.5)))})`,
        opacity:smooth(range(progress,.10,.32))
      }:undefined}>{number(index+1)}</span><i/>{c.label}
    </div>
    <ChapterTitle title={c.title} progress={progress} index={index}/>
  </>
  const parts = {progress}
  function body() {
    switch(c.id) {
      case 'intro': return <>
        <div className="copy">{head}
          <IntroPiece {...parts} layout>
            <p className="tag">{c.tagline}</p>
            <div className="actions">
              <WorkButton jump={jump} primary/>
              <a className="btn" href={resume.href} download>{resume.label}<Icon name="file"/></a>
            </div>
          </IntroPiece>
        </div>
        <IntroPiece {...parts}><Media shape="portrait" slot={c.portrait} progress={progress}/></IntroPiece>
      </>
      case 'qualification': return <>
        <div className="copy">{head}
          <p className="tag" style={reveal(progress,.34,.34)}>{c.degree}</p>
        </div>
        <Draft {...parts} entries={c.timeline}/>
      </>
      case 'fraudshield':
      case 'frame':
      case 'trailmedic': return <>
        <div className="copy">{head}
          {c.facts.length>0 && <div className="facts">{c.facts.map((fact,i)=>
            <p key={i}><Snap progress={progress} start={.25+i*.17} duration={.17}>{fact}</Snap></p>)}
            {c.id==='fraudshield' && <div style={reveal(progress,.68)}><Link slot={c.repo}/></div>}
          </div>}
        </div>
        <div className="piece visual"><div className="contents">
          {c.id==='trailmedic' ?
            <div className="device" style={visualStyle('phone',progress)}>
              <Media shape="phone" slot={c.phone}><Pulse {...parts}/></Media>
              <span className="grip"><Cursor tool={1} progress={progress} start={.07} end={.54}/></span>
            </div> : c.id==='frame' ?
            <div className="monitor" style={visualStyle('film',progress)}>
              <Media slot={c.demo}/>
              <span className="grip"><Cursor tool={1} progress={progress} start={.38} end={.86}/></span>
            </div> :
            <div className="monitor">
              <div style={visualStyle('scan',progress)}><Media slot={c.demo}/></div>
              <Scanner {...parts}/>
            </div>}
        </div></div>
      </>
      case 'histora':
      case 'websites': return <>
        <div className="copy">{head}</div>
        {c.id==='histora' ? <>
          <div className="piece"><div className="contents">
            <Media shape="model" slot={c.model} progress={progress}>
              <div className="stand" style={{transform:`scaleX(${smooth(range(progress,0,.26))})`}}/>
            </Media>
            <p style={reveal(progress,.62)}>{c.role}</p>
          </div></div>
          <div className="piece"><div className="contents" style={visualStyle('film',progress)}>
            <Media slot={c.gameplay}/>
            <span className="grip"><Cursor tool={2} progress={progress} start={.38} end={.86}/></span>
          </div></div>
        </> : c.sites.map(({preview,live},i)=>
          <div key={i} className="piece"><div className="contents" style={visualStyle('browser',progress,i)}>
            <Media shape="browser" slot={preview}>{i===1 && <Resize {...parts}/>}</Media>
            <span className="grip"><Cursor tool={i===0?1:2} progress={progress}
              start={.24+i*.09} end={.76+i*.1}/></span>
            <div style={reveal(progress,.61+i*.1)}><Link slot={live}/></div>
          </div></div>)}
      </>
      case 'achievements':
      case 'contact': return <>
        <div className="copy">{head}</div>
        <div className="list">
          {c.id==='achievements' ? <>
            {c.entries.map((entry,i)=>
              <div className="row" key={i} style={{visibility:progress<.13+i*.21?'hidden':undefined}}>
                <Snap progress={progress} start={.1+i*.21} duration={.21}><small>2026</small>{entry}</Snap>
              </div>)}
            <Stamp {...parts}/>
          </> : <>
              {c.links.map((link,i)=>
                <div className="row" key={i}>
                  <Snap progress={progress} start={.12+i*.2} duration={.2}>
                    <Link slot={link}><Icon name={(['code','network','file'] as const)[i]}/></Link>
                  </Snap>
                </div>)}
              <Flight {...parts}/>
            </>}
        </div>
      </>
    }
  }
  return <section aria-label={c.title} className={'chapter '+c.id} data-building={progress<1 || undefined}
    data-placing={placing || undefined} style={placing?{'--placement':placementTime(index)+'ms'} as CSSProperties:undefined}>
    {body()}
    {placing && <PhoneCursors/>}
  </section>
}
