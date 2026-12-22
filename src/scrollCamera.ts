const swipeDurationMs = 1400

// Follow native scroll with a critically damped spring. Keep a single frame
// request alive across wheel ticks. A large seek cuts straight to its target.
export function scrollCamera(initial:number, publish:(position:number)=>void) {
  let position = initial
  let target = initial
  let velocity = 0
  let request = 0
  let previousTime = 0
  let lastInput = 0
  let crossing = false

  function cancel(){
    cancelAnimationFrame(request)
    request = 0
    crossing = false
  }

  function cut(value:number){
    cancel()
    velocity = 0
    position = target = value
    publish(position)
  }

  function tick(now:number){
    if(document.querySelector('dialog[open]')) return cut(position)
    const dt = Math.max(0, now-previousTime)/1000
    previousTime = now
    const offset = position-target
    const frequency = 28
    const decay = Math.exp(-frequency*dt)
    const slope = velocity + frequency*offset
    const next = (offset + slope*dt)*decay
    if(next*offset<=0 || Math.abs(next)<.00006 || now-lastInput>=270) return cut(target)
    velocity = (velocity - frequency*slope*dt)*decay
    position = target+next
    publish(position)
    request = requestAnimationFrame(tick)
  }

  function follow(value:number){
    if(Math.abs(value-position)>.48) return cut(value)
    if(velocity*(value-position)<0) velocity = 0
    target = value
    lastInput = performance.now()
    if(!request){
      previousTime = lastInput-12
      request = requestAnimationFrame(tick)
    }
  }
  // Run a whole crossing on the same path as desktop. Commit native scroll
  // only on arrival so browser momentum cannot carry us past the destination.
  function cross(to:number, arrive:()=>void){
    const from = position
    cancel()
    crossing = true
    let previous = performance.now()
    let elapsed = 0
    function step(now:number){
      // A slow first shader draw must not skip the entire waterline.
      elapsed += Math.min(75,Math.max(0,now-previous))
      previous = now
      const t = elapsed/swipeDurationMs
      if(t>=1) return arrive()
      // Keep most of the time for the water between the two resting poses.
      const phase = t + .1*Math.sin(2*Math.PI*t)
      position = from + (to-from)*phase
      publish(position)
      request = requestAnimationFrame(step)
    }
    request = requestAnimationFrame(step)
  }
  return {follow,cut,cancel,cross,get crossing(){return crossing}}
}

export function listenForSwipes(move:(direction:number)=>void) {
  let start:Touch|undefined
  let consumed=false
  function begin(event:TouchEvent){
    consumed=false
    start = event.touches.length===1 && !document.querySelector('dialog[open]') &&
      (window.visualViewport?.scale ?? 1)<=1 ? event.touches[0] : undefined
  }
  function track(event:TouchEvent){
    if(!start || event.touches.length!==1) return
    const dx=event.touches[0].clientX-start.clientX
    const dy=start.clientY-event.touches[0].clientY
    // Consume the vertical drag before the browser starts a fling, which
    // would otherwise use the next tap to stop its momentum.
    if(event.cancelable && (consumed || Math.abs(dy)>Math.abs(dx))) event.preventDefault()
    if(consumed) return
    if(Math.max(Math.abs(dx),Math.abs(dy))<36) return
    if(Math.abs(dy)<=Math.abs(dx)*1.2) {
      start=undefined
      return
    }
    consumed=true
    move(Math.sign(dy))
  }
  window.addEventListener('touchstart',begin,{passive:true})
  window.addEventListener('touchmove',track,{passive:false})
  return ()=>{
    window.removeEventListener('touchstart',begin)
    window.removeEventListener('touchmove',track)
  }
}
