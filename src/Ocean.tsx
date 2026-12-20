import {useEffect, useMemo, useRef} from 'react'
import {useFrame, useThree} from '@react-three/fiber'
import {AdditiveBlending, DoubleSide, Group, ShaderMaterial, Vector3, Vector4} from 'three'
import {range, smooth, rest, type Frame} from './motion'
import type {Dive} from './Dive'
import {medusaGeometry} from './medusa'
import oceanFragment from './ocean.frag?raw'
import medusaVertex from './medusa.vert?raw'
import medusaFragment from './medusa.frag?raw'
import terrainVertex from './seafloor.vert?raw'
import terrainFragment from './seafloor.frag?raw'
import {mantaGeometry} from './manta'
import mantaVertex from './manta.vert?raw'
import mantaFragment from './manta.frag?raw'

// The archive uses its own quiet lighting. Each crossing below belongs to
// the chapter we're leaving, even as the next chapter enters the frame.
const routes = [
  {light:[.2,.84,1], heading:1, span:.39, path:'cross'},
  {light:[.56,.45,1], heading:-1, span:.24, path:'ascend'},
  {light:[.1,1,.82], heading:-1, span:.61, path:'cross'},
  {light:[.26,.77,1], heading:1, span:.34, path:'approach'},
  {light:[1,.62,.26], heading:1, span:.48, path:'cross'},
  {light:[.65,.38,1], heading:-1, span:.32, path:'approach'},
  {light:[.33,.93,1], heading:1, span:.22, path:'cross'},
  {light:[.95,.65,.48], heading:-1, span:.43, path:'ascend'},
].map(route=>({...route,light:new Vector3(...route.light)}))
const archiveLight = new Vector3(.36,.79,1)

function makeSea(){
  const uniforms={
    time:{value:0}, aspect:{value:1}, height:{value:1}, clarity:{value:0}, waterLevel:{value:rest},
    variant:{value:0}, bank:{value:0}, tint:{value:new Vector3(.36,.79,1)},
    pose:{value:Array.from({length:5},()=>new Vector4())},
    journey:{value:0}, formation:{value:Array.from({length:3},()=>new Vector4())}
  }
  const base={uniforms,transparent:true,depthTest:false,depthWrite:false}
  const ocean=new ShaderMaterial({...base,fragmentShader:oceanFragment,vertexShader:`
    varying vec2 screen;
    void main(){
      screen=vec2(uv.x,1.-uv.y);
      gl_Position=vec4(position.xy,0.,1.);
    }`})
  const medusa=new ShaderMaterial({...base,vertexShader:medusaVertex,fragmentShader:medusaFragment,
    side:DoubleSide,blending:AdditiveBlending,premultipliedAlpha:true,forceSinglePass:true})
  const floor=new ShaderMaterial({...base, vertexShader:terrainVertex, fragmentShader:terrainFragment,
    side:DoubleSide,forceSinglePass:true})
  const rays=new ShaderMaterial({...base, vertexShader:mantaVertex, fragmentShader:mantaFragment,
    side:DoubleSide,forceSinglePass:true})
  return {uniforms,ocean,medusa,floor,rays}
}

type Props = {frame:Frame; dive:Dive|null; depth:number}
export function Ocean({frame,dive,depth}:Props){
  const group = useRef<Group>(null)
  const {uniforms:u,ocean,medusa,floor,rays} = useMemo(makeSea,[])
  const compact = useMemo(()=>window.innerWidth<740,[])
  const geometry = useMemo(()=>medusaGeometry(compact),[compact])
  const wings = useMemo(mantaGeometry,[])
  const {gl,camera,scene} = useThree()
  useEffect(()=>{
    // Prepare hidden materials before the first trip through the waterline.
    void gl.compileAsync(group.current!,camera,scene)
  },[gl,camera,scene])
  useEffect(()=>()=>{
    geometry.dispose()
    ocean.dispose()
    medusa.dispose()
    floor.dispose()
    wings.dispose()
    rays.dispose()
  },[geometry,ocean,medusa,floor,wings,rays])

  useFrame(({size},delta)=>{
    const aspect = size.width/size.height
    const mobile = aspect < 1 && size.width <= 700
    const clarity = dive ? smooth(range(depth,.12,.93)) : frame.immersion
    group.current!.visible = clarity>0
    if(!clarity) return
    u.aspect.value = aspect
    u.height.value = size.height
    u.waterLevel.value = frame.level
    u.bank.value = frame.bank
    u.clarity.value = clarity
    const route = routes[frame.leg % routes.length]
    u.tint.value.copy(dive ? archiveLight : route.light)
    u.journey.value = dive ? 0 : frame.position*9
    u.variant.value = dive ? 0 : frame.leg
    if(!dive?.paused) u.time.value += Math.min(.09,delta)*.48
    const t = u.time.value
    const pose = u.pose.value
    const travel = dive ? 1-depth : 1-clarity
    const scale = Math.min(mobile ? .105 : .175, aspect*.2)
    const x = (mobile ? .68 : .8) + .06*Math.sin(.47*t)
    const y = (mobile ? .233 : .41) + .046*Math.sin(.71*t)
    // Nearby lights pass the camera first. Farther bells drift more slowly.
    pose[0].set(x,y+travel*.86,scale,-.32+.22*Math.sin(.51*t))
    pose[1].set(.09+.055*Math.sin(t*.31),.22+travel*.4+.04*Math.cos(t*.68),scale*.34,.43)
    pose[2].set(.92+.04*Math.cos(t*.44),.77+travel*.58+.06*Math.sin(t*.93),scale*.4,.35)
    pose[3].set(.27+.04*Math.cos(t*.29),.83+travel*.37+.036*Math.cos(t*.85),scale*.28,-.45)
    pose[4].set(.43+.08*Math.sin(t*.17),.17+travel*.26+.035*Math.sin(t*.86),compact ? 0 : scale*.17,.27)
    if(!dive){
      const direction = route.heading
      const progress = frame.passage-.51
      const cross = direction * progress
      const size = Math.min(route.span,aspect*.71)
      const [lead, left, right] = u.formation.value
      if(route.path==='cross'){
        const angle = -direction*(1.04+.38*progress+.21*Math.sin(frame.leg*1.4))
        const center = .48+cross*1.94
        const height = .52-progress*.64+.075*Math.sin(frame.leg*2.4+progress*4)
        lead.set(center,height,size*(1+progress*.52),angle)
        left.set(center-direction*.29,height-.17,.32*size,angle+.13)
        right.set(center-direction*.37,height+.05,.21*size,angle-.22)
      } else {
        // A V formation comes from the vanishing point or leads the
        // camera up to the light. Spread the wings as they get closer.
        const approach = route.path==='approach'
        const z = approach ? progress : -progress
        const spread = Math.exp(z*2.35)
        const x = .5 + cross*.64
        const y = .23 + spread*.32 + z*.42
        const angle = (approach ? Math.PI : 0) + direction*(.35+z*.6)
        lead.set(x,y,size*spread,angle)
        left.set(x-.24*spread,y-.14,size*.39*spread,angle+.22)
        right.set(x+.25*spread,y-.19,size*.31*spread,angle-.18)
      }
      // Nearby jellyfish pass the lens faster than the distant lights.
      pose.forEach((bell,i)=>{
        const near = i===0 || i===2
        if(direction<0) bell.x=1-bell.x
        bell.x -= cross*(near ? 1.12 : .34)
        bell.y += progress*(near ? .72 : .24)
        bell.z *= (near ? .77 : .91)*(1+progress)
      })
    } else if(!dive.paused){
      const stage = gl.domElement.closest<HTMLElement>('.stage')
      stage?.style.setProperty('--light-x', (x*100+Math.sin(t*.7)*14).toFixed(1)+'%')
      stage?.style.setProperty('--light-y', (y*80-17).toFixed(1)+'%')
    }
  })
  return <group ref={group} visible={false}>
    <mesh frustumCulled={false} material={ocean} renderOrder={1}>
      <planeGeometry args={[2,2]}/>
    </mesh>
    <mesh frustumCulled={false} visible={!dive} material={floor} renderOrder={2}>
      <planeGeometry args={[2,2,compact ? 88 : 158,124]}/>
    </mesh>
    <mesh frustumCulled={false} geometry={geometry} material={medusa} renderOrder={3}/>
    <mesh frustumCulled={false} visible={!dive} geometry={wings} material={rays} renderOrder={4}/>
  </group>
}
