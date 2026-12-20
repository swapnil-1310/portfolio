uniform float waterLevel, bank, clarity, journey, time;
uniform vec3 tint;
varying vec2 screen;
varying vec3 world;

void main(){
  float distanceToEye = world.z-journey;
  float depth = screen.y-waterLevel-bank*(screen.x-.5);
  if(depth<=.02) discard;
  vec3 normal = normalize(cross(dFdx(world),dFdy(world)));
  float light = abs(dot(normal,normalize(vec3(.26,1.,.4))));
  float bands = sin(world.x*5.+1.7*sin(world.z*2.+time*.22));
  float caustic = pow(.5+.5*cos(world.z*8.+bands*2.3+time*.35),6.);
  // Contours follow actual elevation and thin into the haze.
  float elevation = world.y*33.;
  float width = max(.002,fwidth(elevation));
  float contour = 1.-smoothstep(.0,width*1.15+.025,abs(fract(elevation+.5)-.5));
  contour *= 1.-smoothstep(.18,.75,width);
  vec3 stone = vec3(.003,.014,.051) + tint*(.025+.065*caustic)*light;
  stone += mix(tint,vec3(.16,.93,1.),.52)*contour*(.045+.28*light*light);
  float fog = smoothstep(1.,11.,distanceToEye);
  stone = mix(stone,tint*vec3(.03,.17,.23),fog);
  float alpha = smoothstep(.02,.135,depth)*clarity*(1.-smoothstep(7.,15.,distanceToEye));
  gl_FragColor = vec4(stone,alpha);
}
