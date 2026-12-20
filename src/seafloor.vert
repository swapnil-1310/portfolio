uniform float aspect, journey;
varying vec2 screen;
varying vec3 world;

float terrain(vec2 p){
  float channel = p.x + .72*sin(.67*p.y) + .28*cos(.88*p.y);
  float banks = smoothstep(.45,3.8,abs(channel));
  float swell = .24*sin(p.x*1.8-p.y*1.2) + .19*cos(p.x*1.1+p.y*2.2);
  float ridges = .08*sin(p.x*4.6+.8*cos(p.y*5.2)+2.6*p.y);
  ridges += .033*sin(p.x*8.2+p.y*7.6+1.4*sin(p.y*2.));
  return -.61 + banks*.86 + (swell+ridges)*(.4+1.65*banks);
}

void main(){
  // Space the terrain samples more closely near the lens.
  float distanceToEye = .27 * exp(uv.y*4.14);
  float x = position.x*distanceToEye*aspect;
  float z = distanceToEye+journey;
  float cameraX = -.54*sin(.67*journey);
  float floorY = terrain(vec2(x+cameraX,z));
  world = vec3(x+cameraX,floorY,z);
  float horizon = .17 + .035*sin(journey*.71);
  vec2 projected = vec2(position.x,horizon+floorY/distanceToEye);
  screen = projected*vec2(.5,-.5)+.5;
  gl_Position = vec4(projected*distanceToEye,0.,distanceToEye);
}
