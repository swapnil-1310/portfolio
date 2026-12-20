uniform float time, variant, clarity, waterLevel, bank;
uniform vec3 tint;
varying vec3 point, local;
varying vec2 screen;
varying float strength;
const float TAU=6.283185307;
float ridge(float phase, float width){
  float aa=fwidth(phase);
  return (1.-smoothstep(width,width+aa,abs(fract(phase+.5)-.5)))*(1.-smoothstep(.45,1.,aa));
}
float hash(vec2 p) {
  vec3 q=fract(p.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  float visible=smoothstep(.025,.14,screen.y-waterLevel-bank*(screen.x-.5));
  float u=local.x,v=local.y, part=floor(local.z+.001);
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  float rim=pow(1.-abs(n.z),2.2);
  vec3 cyan=vec3(.18,.87,1.);
  vec3 purple=vec3(.28,.14,1.);
  vec3 gold=vec3(1.,.44,.19);
  vec3 col;
  if(part==0.){
    float phase=TAU*u;
    float rib=u*(8.+mod(variant,3.)*4.)+.043*sin(16.*v+phase*8.);
    float vein=ridge(rib,.011)+.36*ridge(rib*2.+.14*sin(12.*v),.008);
    float lace=ridge(v*42.+sin(phase*16.)*.85+.22*sin(phase*44.),.036);
    float fresnel=pow(rim,2.);
    float border=exp(-abs(v-.991)*99.);
    float hem=smoothstep(.69,1.,v);
    float flash=exp(-17.*abs(v-fract(.25*time+u*.18)*1.6));
    // Spots in the tissue, finer and closer together along the hem.
    vec2 grid=vec2(u*149.,v*28.);
    float seed=hash(floor(grid));
    float fleck=(1.-smoothstep(.04,.22,length(fract(grid)-.5)))*smoothstep(.77,.96,seed);
    float scallop=pow(.5+.5*cos(rib*TAU),3.);
    col=mix(purple,tint,v)*(.045+.15*rim+.055*scallop);
    col+=mix(tint,cyan,.45)*(.68*rim+.55*fresnel+.43*border);
    col+=mix(tint,vec3(.9,1.,1.),.5)*vein*(.24+.5*flash)*smoothstep(.04,.28,v);
    col+=(.55*tint+.32*purple)*(lace*.37+scallop*.22+flash*.3)*hem;
    col+=mix(cyan,gold,.65)*fleck*(.28+.66*v)+vec3(.8,.97,1.)*border*.62;
    col+=purple*.18*exp(-abs(v-.76)*15.);
  }else if(part==3.){
    col=mix(tint,vec3(1.,.32,.53),.74)*(.085+.42*rim);
    col+=gold*.28*ridge(u*16.+v*.55,.04)*rim;
  }else if(part==1.){
    float frill=pow(abs(u*2.-1.),3.);
    col=mix(tint,purple,.4+.37*sin(v*8.+local.z*7.+time))*(.08+.34*rim+.37*frill);
    col+=vec3(.68,.92,1.)*frill*.17;
    col*=(.3+.6*smoothstep(0.,.38,v))*(1.-smoothstep(.28,.99,v));
  }else{
    float flow=.5+.5*sin(v*18.+local.z*62.+time*1.7);
    col=mix(tint,cyan,flow)*(.38+.3*flow)*(1.-smoothstep(.13,.98,v));
    col+=vec3(.72,.92,1.)*pow(flow,13.)*.63*(1.-v);
    col*=exp(-22.*(u-.5)*(u-.5));
  }
  float light=.85*visible*clarity*strength;
  gl_FragColor=vec4(col*light,0.);
}
