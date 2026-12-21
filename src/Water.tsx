import { memo, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { PlaneGeometry, Vector2, Vector3, type Group, type ShaderMaterial } from 'three'
import fragmentShader from './water.frag?raw'
import { type Frame } from './motion'
import { Sculpture } from './Sculpture'
import { Ocean } from './Ocean'
import {type Dive} from './Dive'

const vertexShader = `
  varying vec2 point;
  varying float depth;
  uniform vec2 size;
  void main() {
    gl_Position = vec4(position.xy,0.,1.);
    point = (position.xy*vec2(.5,-.5)+.5)*size;
    depth = point.y-position.z;
  }`
type Props = {frame: Frame; build: number; dry:RefObject<HTMLDivElement|null>; wet:RefObject<HTMLDivElement|null>; dive:Dive|null; depth:number}
export type SceneProps = {motion:RefObject<Props>; compact:boolean}

function Surface({motion,compact,tap,scenery}:SceneProps & {tap:Vector3;scenery:RefObject<Group|null>}) {
  const shader=useRef<ShaderMaterial>(null)
  const initial=useMemo(()=>({time:{value:0},size:{value:new Vector2()}}),[])
  const segments = compact ? 64 : 256
  const geometry=useMemo(()=>new PlaneGeometry(2,2,segments,1),[segments])
  const prev=useRef(-1)
  const previousFrame=useRef<Frame>(null)
  const pausedScene=useRef<Dive|null>(null)
  useFrame(({clock,size,gl,scene,camera})=>{
    const {frame,build,dry,wet,dive,depth}=motion.current
    scenery.current!.visible=depth<1
    const uniforms=shader.current!.uniforms
    const t=clock.elapsedTime, w=size.width, h=size.height
    const mobile=w<700
    const sameSize=uniforms.size.value.y===h && uniforms.size.value.x===w
    // The ocean covers the stage. Skip wave calculations and avoid drawing
    // identical frames while paused, except on resize or chapter selection.
    if(!scenery.current!.visible){
      if(dive?.paused && pausedScene.current===dive && sameSize) return
      if(compact && !dive?.paused && pausedScene.current===null && sameSize && t-prev.current<1/30-.001) return
      prev.current=t
      pausedScene.current=dive?.paused ? dive : null
      uniforms.size.value.set(w,h)
      gl.render(scene,camera)
      return
    }
    pausedScene.current=null
    // Lower the idle wave refresh rate. Always sample new scroll positions immediately.
    const idle=build===1 && tap.z>=1 && !dive
    if (frame===previousFrame.current && t-prev.current<1/(idle ? (compact ? 20 : 30) : 60)-.001 && sameSize) return
    previousFrame.current=frame
    prev.current=t
    const current=t+frame.position*5
    uniforms.time.value=current
    shader.current!.visible=frame.level>-.061 || frame.immersion<1
    uniforms.size.value.set(w,h)
    const pos=geometry.attributes.position
    const edge=[]
    const touching=frame.level<.79 && !frame.empty
    const amplitude=Math.min(1,h/780,w/680)
    for(let i=0;i<=segments;i++) {
      const u=i/segments,x=u*w,s=frame.pulse
      const radius=Math.abs(u-(mobile?.5:.66))-s*.44
      const ripple=Math.sin(Math.PI*s)*Math.cos(radius*90)*Math.exp(-radius*radius*145)*8
      const front=Math.abs(u-.5-tap.x*.5)*w/h-tap.z*.91
      const wake=tap.z<1 ? 15*(1-tap.z)**2*Math.sin(front*55)*Math.exp(-front*front*95) : 0
      const y=h*(frame.level+frame.bank*(u-.5))+amplitude*(
        5.6*Math.sin(x*.009+current*.67)+3.1*Math.sin(x*.023-current*.92)+
        1.45*Math.sin(x*.044+current*1.3)+.65*Math.sin(x*.092-current)+ripple+wake)
      // The GPU and both DOM clips share these vertices, including the ripple.
      pos.setXYZ(i,2*u-1,1-2*(y-48)/h,y)
      pos.setXYZ(i+segments+1,2*u-1,-1,y)
      if(touching) edge.push((100*u)+'% '+y.toFixed(2)+'px')
    }
    pos.needsUpdate=true
    const line=edge.join(',')
    if(dry.current) dry.current.style.clipPath=touching?'polygon(0 0,'+line+',100% 0)':'none'
    if(touching && wet.current?.firstElementChild) wet.current.style.clipPath='polygon(0 100%,'+line+',100% 100%)'
    const beacon=dry.current?.parentElement?.querySelector<HTMLElement>('.pearl')
    if(beacon && !beacon.hidden && !dive) beacon.style.setProperty('--wave', (pos.getZ(segments/2)-h*frame.level)+'px')
    gl.render(scene,camera)
  },1)
  return <mesh geometry={geometry} frustumCulled={false}>
    <shaderMaterial ref={shader} uniforms={initial} vertexShader={vertexShader} fragmentShader={fragmentShader}
      transparent depthWrite={false} depthTest={false}/>
  </mesh>
}
export default function Water({fail,...props}:Props & {fail:()=>void}) {
  // Scroll and the builders only change uniforms. Let the draw loop read
  // the latest committed pose without reconciling another React tree.
  const motion=useRef(props)
  useLayoutEffect(()=>{motion.current=props})
  return <Scene motion={motion} fail={fail}/>
}

const Scene=memo(function Scene({motion,fail}:Pick<SceneProps,'motion'> & {fail:()=>void}) {
  const compact=useMemo(()=>matchMedia('(max-width: 700px), (pointer: coarse) and (max-height: 700px)').matches,[])
  const container=useRef<HTMLDivElement>(null)
  const scenery=useRef<Group>(null)
  const tap=useMemo(()=>new Vector3(0,0,1),[])
  useLayoutEffect(()=>{
    function sendPulse(e:MouseEvent) {
      if(!e.detail || (e.target instanceof Element && e.target.closest('button,a,dialog,video'))) return
      tap.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,0)
    }
    window.addEventListener('click',sendPulse)
    return ()=>window.removeEventListener('click',sendPulse)
  },[tap])
  useLayoutEffect(()=>{
    const node=container.current!
    node.addEventListener('webglcontextlost',fail,true)
    return ()=>node.removeEventListener('webglcontextlost',fail,true)
  },[fail])
  return <div ref={container} className="water" aria-hidden>
    {!compact && <Refraction/>}
    <Canvas orthographic dpr={compact ? 1 : [1,1.35]} gl={{antialias:false,alpha:true,powerPreference:'low-power'}}>
      <group ref={scenery}>
        <Sculpture motion={motion} compact={compact} tap={tap}/>
        <Surface motion={motion} compact={compact} tap={tap} scenery={scenery}/>
      </group>
      <Ocean motion={motion} compact={compact}/>
    </Canvas>
  </div>
})

function Refraction() {
  return <svg aria-hidden width="0" height="0" style={{position:'absolute'}}>
    <defs>
      <filter id="refraction" colorInterpolationFilters="sRGB" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency=".009 .07" numOctaves="1" seed="7" result="field"/>
        <feDisplacementMap in="SourceGraphic" in2="field" scale="28" xChannelSelector="R" yChannelSelector="B"/>
        <feColorMatrix values=".34 0 0 0 0  0 .91 0 0 .035  0 0 1 0 .04  0 0 0 1 0"/>
      </filter>
    </defs>
  </svg>
}
