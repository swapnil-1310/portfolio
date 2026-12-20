uniform float time, aspect, waterLevel, bank, clarity, journey;
uniform vec3 tint;
uniform vec4 pose[5];
varying vec2 screen;

float hash(vec2 p){
  vec3 a=fract(p.xyx*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 x){
  vec2 i=floor(x),f=fract(x);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
    mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float motes(vec2 p,float scale,float t){
  vec2 grid=p*scale;
  grid.y+=t;
  grid.x+=.35*sin(grid.y*.56+t*.26);
  vec2 cell=floor(grid);
  float h=hash(cell);
  vec2 d=fract(grid)-.2-.6*vec2(hash(cell+2.),hash(cell+3.));
  float r=dot(d,d);
  return smoothstep(.84,.984,h)*(.34*exp(-270.*r)+.75*exp(-2200.*r));
}
void main(){
  vec2 uv=screen;
  vec2 metric=vec2(aspect,1.);
  float surfaceY=waterLevel+bank*(uv.x-.5);
  if(uv.y<surfaceY) discard;
  float depth=uv.y-max(0.,surfaceY);
  float t=time*.18+journey*.32;
  vec2 p=vec2((uv.x-.5)*aspect,depth);
  // Look up through a foreshortened moving surface into a shaft of sunlight.
  float sun=p.x-.12-.29*sin(journey*.71);
  float direction=sun/(depth+.29);
  float beams=noise(vec2(direction*8.,t));
  beams+=.45*noise(vec2(direction*28.+.34,t*.7));
  beams+=.17*noise(vec2(direction*91.,t*.45));
  float shaft=pow(beams*.66,3.)*exp(-abs(direction)*1.27-depth*2.);
  vec2 water=vec2(6.*sun,1.)/(depth+.045);
  float swell=noise(water+vec2(t,0.));
  float caustic=noise(water*2.6+swell*2.1-t);
  float roof=exp(-depth*13.)*(swell*.42+pow(caustic,5.)*2.);
  vec3 col=mix(vec3(.006,.015,.047),vec3(.005,.094,.17),1.-smoothstep(.0,.9,depth));
  col+=vec3(.02,.31,.51)*exp(-length(vec2(sun*.93,depth*1.52))*3.6);
  col+=vec3(.24,.8,1.)*(shaft*1.65+roof*.67)*exp(-abs(sun)*.9);
  col+=vec3(.6,.94,1.)*exp(-abs(sun)*6.-depth*14.)*(.55+.56*swell);
  col*=mix(vec3(1.),vec3(.22)+tint*vec3(2.,1.18,1.),smoothstep(.0,1.,journey));
  // Soft scattered light in the water around each bell.
  for(int i=0;i<5;i++){
    vec4 fish=pose[i];
    if(fish.z<.001) continue;
    vec2 offset=(uv-fish.xy)*metric/fish.z-vec2(.35*sin(fish.w),-.32);
    float d=length(offset);
    col+=(.17*tint+vec3(.015,.04,.15))*(exp(-1.5*d)+.36*exp(-5.*abs(d-.94)));
    col+=vec3(.53,.12,.36)*exp(-2.85*d)*.73;
  }
  col+=vec3(.34,.77,1.)*(motes(p,16.,t*1.2)+.55*motes(p,34.,t*1.55));
  col*=1.-.34*smoothstep(.36,.72,length(uv-.5));
  col+=(hash(floor(gl_FragCoord.xy))-.5)*.024;
  float alpha=clarity*smoothstep(.021,.06,uv.y-surfaceY);
  gl_FragColor=vec4(col,alpha);
}
