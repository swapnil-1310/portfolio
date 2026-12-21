import {useEffect, useMemo, useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {DoubleSide, Vector2, type Vector3, type Mesh, type ShaderMaterial} from 'three'
import type {SceneProps} from './Water'
import vertexShader from './sculpture.vert?raw'
import fragmentShader from './sculpture.frag?raw'

// A single tessellated surface, reshaped in the vertex shader for each chapter.
export function Sculpture({motion,compact,tap}:SceneProps & {tap:Vector3}) {
  const target = useMemo(()=>new Vector2(),[])
  const mesh = useRef<Mesh>(null)
  const shader = useRef<ShaderMaterial>(null)
  const initial = useMemo(()=>({
    pointerPos:{value:new Vector2()}, tap:{value:tap}, aspect:{value:1}, chapter:{value:0},
    assembly:{value:0}, submerge:{value:0}, travel:{value:0}, waterLevel:{value:1}, bank:{value:0}
  }),[tap])
  useEffect(()=>{
    function steer(event:PointerEvent) {
      if (event.pointerType==='mouse') target.set(2*event.clientX/innerWidth-1,1-2*event.clientY/innerHeight)
    }
    function center(){target.set(0,0)}
    window.addEventListener('pointermove',steer,{passive:true})
    document.addEventListener('pointerleave',center)
    return ()=>{
      window.removeEventListener('pointermove',steer)
      document.removeEventListener('pointerleave',center)
    }
  },[target])
  useFrame(({size},dt)=>{
    const {frame,build}=motion.current
    const uniforms=shader.current!.uniforms
    if(uniforms.chapter.value!==frame.index) tap.z=1
    mesh.current!.visible=!frame.empty && frame.sink<.74 && frame.level>-.03
    const pointer:Vector2 = uniforms.pointerPos.value
    pointer.lerp(target,1-Math.exp(-dt*6))
    tap.z=Math.min(1,tap.z+dt*.82)
    uniforms.tap.value.copy(tap)
    uniforms.aspect.value=size.width/size.height
    uniforms.chapter.value=frame.index
    uniforms.assembly.value=frame.index===0 ? build : 1
    uniforms.travel.value=frame.drift
    uniforms.submerge.value=frame.sink
    uniforms.waterLevel.value=frame.level
    uniforms.bank.value=frame.bank
  })
  return <mesh ref={mesh} frustumCulled={false}>
    <planeGeometry args={[2,2,compact ? 144 : 288,compact ? 36 : 72]}/>
    <shaderMaterial ref={shader} uniforms={initial} vertexShader={vertexShader} fragmentShader={fragmentShader}
      side={DoubleSide}/>
  </mesh>
}
