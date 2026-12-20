import { memo } from 'react'
import { Vector3 } from 'three'
import { Cursor } from './Assembly'
import { range, smooth } from './motion'

// Project the same solid into the live, refracted and archived DOM cards.
// The orthographic view also works in the static layout without a GL context.
type Point = [number,number]
const right = new Vector3(.86,0,-.51).normalize()
const eye = new Vector3(.51,.42,.86).normalize()
const up = eye.clone().cross(right)
const light = new Vector3(-.4,.86,.42).normalize()

function project(point:Vector3){
  const x = 220 + 30 * point.dot(right)
  const y = 175 - 30 * point.dot(up)
  return x.toFixed(2)+','+y.toFixed(2)
}

function buildArch(){
  const faces:{vertices:Vector3[]; fill:string}[] = []
  function face(vertices:Vector3[]){
    const [a,b,c] = vertices
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    if(normal.dot(eye)<=0) return
    const value = Math.round(40 + 38*normal.dot(light))
    faces.push({vertices,fill:`hsl(196 62% ${value}%)`})
  }
  function extrude(outline:Point[],z:number,depth:number){
    const front = outline.map(([x,y])=>new Vector3(x,y,z+depth/2))
    const back = outline.map(([x,y])=>new Vector3(x,y,z-depth/2))
    for(let i=0;i<front.length;i++){
      const j = (i+1)%front.length
      face([front[i],back[i],back[j],front[j]])
    }
    face(front)
  }
  function block(x:number,y:number,z:number,width:number,height:number,depth:number){
    const left = x-width/2, right = x+width/2
    extrude([[left,y],[right,y],[right,y+height],[left,y+height]],z,depth)
  }

  // Plinth, steps, two piers and a ring of individual wedge-shaped stones.
  block(0,0,0,5.8,.2,3.5)
  for(let i=0;i<3;i++) block(0,.2+i*.18,0,5.3-i*.34,.18,3.15-i*.54)
  for(const side of [-1,1]){
    const x = 1.72*side
    block(x,.74,0,1.12,.24,1.54)
    block(x,.98,0,.91,.15,1.26)
    block(x,1.13,0,.7,2.02,.97)
    block(x,3.15,0,.95,.2,1.28)
    block(x,3.35,0,1.06,.16,1.46)
  }
  function arc(radius:number,angle:number):Point{
    return [radius*Math.cos(angle),3.51+radius*Math.sin(angle)]
  }
  for(let i=10;i>=0;i--){
    const a=i*Math.PI/11, b=(i+1)*Math.PI/11
    const crown = i===5
    const radius = crown ? 2.24 : 2.08
    extrude([arc(radius,a),arc(radius,b),arc(1.36,b),arc(1.36,a)],0,crown ? 1.26 : 1)
  }
  return faces
}

const arch = buildArch()
const guides = Array.from({length:17},(_,i)=>{
  const k = (i-8)/2
  const line = (x:number,z:number)=>project(new Vector3(x,0,z))
  return `M${line(k,-4)}L${line(k,4)}M${line(-4,k)}L${line(4,k)}`
}).join('')

export default memo(function Blueprint({progress}:{progress:number}){
  const drag = 1-smooth(range(progress,.12,.38))
  const rise = smooth(range(progress,.42,.88))
  const below = 5.75*(1-rise)
  return <div className="blueprint" aria-hidden data-tool={progress<1?'blueprint':undefined}
    style={{transform:`translate(${-25*drag}%,${-14*drag}%) rotate(${-8*drag}deg)`,opacity:smooth(range(progress,.04,.12))}}>
    <svg viewBox="0 0 440 248" strokeLinejoin="round">
      <path d="M178 111 384 159 262 239 56 191Z" stroke="#81faff" strokeWidth="2" fill="#065b77"/>
      <path d={guides} stroke="#52f3ff" strokeWidth=".7" opacity=".84"/>
      <g fill="none" stroke="#a4ffff" strokeDasharray="4 4">
        <path d="M158 127 323 191 281 223 117 158Z"/>
        <path d="M124 138 337 221M138 211 290 112"/>
      </g>
      {arch.map(({vertices,fill},i)=>{
        if(vertices.every(v=>v.y<=below)) return null
        const points = vertices.map(v=>project(new Vector3(v.x,Math.max(0,v.y-below),v.z)))
        return <polygon key={i} points={points.join(' ')} fill={fill} stroke="#b3fbff" strokeWidth=".95"/>
      })}
    </svg>
    <span className="model-grip" style={{bottom:30+rise*61+'%'}}>
      <Cursor tool={1} start={.12} end={.89} progress={progress}/>
    </span>
  </div>
})
