import { chapters } from './chapters'

export const last = chapters.length - 1
export const clamp = (v: number) => Math.min(1, Math.max(0, v))
export const range = (x: number, a: number, b: number) => clamp((x-a)/(b-a))
export const smooth = (v: number) => v*v*(3-2*v)
export const rest = 0.825
// Each integer is the resting composition for that chapter. The camera moves
// across the seam under water, before the next composition becomes visible.
export const stride = 7.5
export const descent = .24
export const submerged = .56
const handoff = .65
const surfaced = .82
const depth = .93

export function frameAt(position: number, bottom = .75) {
  const leg = Math.min(last-1, Math.floor(position))
  const phase = position-leg
  const arriving = phase >= handoff
  const index = arriving ? leg+1 : leg
  const drift = position-index
  const dunk = range(phase, descent, submerged)
  const rise = smooth(dunk) - smooth(range(phase, .615, surfaced))
  const level = rest - depth * rise
  // Invert smoothstep to find when this chapter's lowest edge hits the surface.
  const contact = .5 - Math.sin(Math.asin(1-2*clamp((rest-bottom)/depth))/3)
  const fall = arriving ? 0 : range(dunk, contact, 1)
  const sink = smooth(fall)
  const pulse = arriving ? 0 : range(dunk,contact,contact+.3)
  const empty = phase >= submerged && !arriving

  // Keep the submerged environment on a single continuous timeline. The
  // surface chapter can switch under cover without resetting the ocean.
  const immersion = smooth(range(phase,.32,.54)) * (1-smooth(range(phase,.65,.84)))
  const passage = range(phase,.305,.855)
  // Roll the horizon in opposite directions on entry and exit. Level out
  // while completely submerged, so the next set stays behind the water.
  const roll = Math.sin(2*Math.PI*smooth(range(phase,.315,surfaced)))
  const bank = (leg%2 ? -.077 : .077)*roll*smooth(range(level,-.035,.21))
  return {index, level, sink, fall, pulse, drift, bottom, empty, position, immersion, passage, leg, bank}
}
export type Frame = ReturnType<typeof frameAt>

// The lens moves past the text, with the foreground travelling faster than
// the background. Dial the camera back to centre for the interactive dive.
export function cameraPose({index,drift}:Frame, dive:number) {
  const side = index%2 ? -1 : 1
  const arrival = smooth(range(-drift,0,.35))
  const departure = smooth(range(drift,0,.4))
  const pan = (arrival - departure) * side * (1-dive)
  const scale = 1 + (.095*departure - .32*arrival)*(1-dive)
  const x = pan*(1.9+arrival*12)
  const y = -arrival*6*(1-dive)
  return {
    transform: `perspective(145dvh) translate3d(${x}vw,${y}dvh,0) rotateY(${pan*7}deg) rotateZ(${pan*1.55}deg) scale(${scale})`,
    '--parallax': `${pan*1.25}vw`
  }
}

export function sinkingCard({index, sink, fall, bottom, level}:Frame) {
  if (!sink) return
  if (index === 0) {
    // The lower right corner catches first. The frame then pulls the copy down.
    const catchEdge = smooth(range(fall, 0, .21))
    const drag = smooth(range(fall, .18, 1))
    const weight = smooth(range(fall, .1, .76))
    return {
      transform: `translateY(${drag * 110}%) rotate(${drag * 4}deg)`,
      '--frame-drop': `${weight * 16}dvh`,
      '--frame-roll': `${catchEdge * 8 - weight * 4}deg`,
    }
  }
  if(index === 1){
    // Hold the timeline's lower right tip at the water while its left edge
    // tips in. Both the folded corner and release are reversible.
    const float = 1-smooth(range(fall,.2,.5))
    const bend = smooth(range(fall,0,.21)) * (1-smooth(range(fall,.24,.57)))
    const slip = smooth(range(fall,.21,1))
    return {
      transform:`translateY(${slip*109}%) rotate(${slip*-7}deg)`,
      '--lift':`${(level-bottom)*float*100}dvh`,
      '--curl':`min(${bend*10}dvh,${bend*14}vw)`,
      '--pitch-paper':`${bend*24}deg`,
      '--roll-paper':`${-bend*9+slip*6}deg`,
    }
  }
  return {transform:`translateY(${108*sink}%) rotate(${(index%2?-1:1)*6*sink}deg)`}
}
