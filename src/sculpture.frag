uniform int chapter;
uniform float assembly, submerge, travel, waterLevel, bank, aspect;
uniform vec2 pointerPos;
uniform vec3 tap;
varying vec3 surface, facing;
varying vec2 coord, screen;

// Screen-space derivatives keep the engraved lines legible at grazing angles.
float engraving(float x){
  float w=max(.001,fwidth(x));
  float d=abs(fract(x+.5)-.5);
  return (1.-smoothstep(.03,.065+w*.58,d))*(1.-smoothstep(.35,1.1,w));
}
void main(){
  vec3 n=normalize(facing);
  vec3 ray=normalize(vec3(surface.xy*.26,-1.));
  vec3 reflected=reflect(ray,n);
  float edge=pow(max(0.,1.-abs(dot(ray,n))),2.);
  float light=reflected.y+.33*reflected.x+.24*sin(5.*coord.x+travel);
  float hot=pow(max(0.,1.-abs(light-.32)),11.);
  float band=pow(max(0.,1.-abs(light+.39)),5.);
  float v=coord.y;
  float seam=pow(abs(2.*v-1.),12.);
  float wire=engraving(v*(aspect<1.?44.:84.));
  float grid=engraving(coord.x*112.);
  vec3 blue=vec3(.075,.26,1.);
  vec3 ice=vec3(.33,.96,1.);
  vec3 violet=vec3(.61,.34,1.);
  if(chapter==1 || chapter==6) blue=vec3(.24,.13,.93);
  if(chapter==3) blue=vec3(.01,.49,.48);
  if(chapter==5) ice=vec3(.73,.67,1.);
  if(chapter==7) ice=vec3(1.,.66,.29);
  vec3 hue=mix(blue,ice,.5+.5*sin(5.*v+coord.x*8.+travel*4.));
  vec3 col=hue*(.055+.65*hot+.27*band+.46*edge+.28*seam);
  col+=ice*wire*(.18+.37*edge+.31*hot+.15*seam);
  col+=violet*(.32*band+grid*(chapter==3?.17:.035));
  col+=vec3(.68,.87,1.)*(pow(hot,4.)*.66+.25*edge*wire);
  float focus=length((screen-pointerPos)*vec2(aspect,1.));
  col+=ice*exp(-focus*focus*8.)*(wire+.1)*.56;
  // One sweep of light travels through the surface during assembly.
  float sweep=abs(screen.x+.28*screen.y+1.55-assembly*3.5);
  col+=ice*exp(-sweep*11.)*(.32+wire);
  float center=length((screen-vec2(-.48,.08))*vec2(1.62,1.18));
  float quiet=smoothstep(.44,.85,center);
  if(chapter==1 || chapter>=7) quiet*=smoothstep(.39,.78,length(screen-vec2(.44,.1)));
  if(aspect<1.) quiet=smoothstep(chapter==0?.31:.54,1.05,abs(screen.x));
  float mask=mix(.09,.81,quiet)*(1.-smoothstep(.58,.9,screen.y));
  mask=mix(mask,.86, .7*(1.-smoothstep(.18,.62,assembly)));
  if(tap.z<1.) {
    float ring=length((screen-tap.xy)*vec2(aspect,1.))-tap.z*3.;
    float shine=exp(-abs(ring)*13.)*(1.-tap.z);
    col+=ice*shine*(1.1+wire);
    mask=mix(mask,.86,shine);
  }
  mask*=smoothstep(0.,.24,assembly)*(1.-smoothstep(.18,.74,submerge));
  mask*=smoothstep(-.03,.18,screen.y-(1.-waterLevel*2.-bank*screen.x));
  gl_FragColor=vec4(col*mask,mask);
}
