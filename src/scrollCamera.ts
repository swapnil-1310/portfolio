// Follow native scroll with a critically damped spring. Keep a single frame
// request alive across wheel ticks. A large seek cuts straight to its target.
export function scrollCamera(initial:number, publish:(position:number)=>void) {
  let position = initial
  let target = initial
  let velocity = 0
  let request = 0
  let previousTime = 0
  let lastInput = 0

  function cancel(){
    cancelAnimationFrame(request)
    request = 0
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
  return {follow,cut,cancel}
}
