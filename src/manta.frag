uniform float clarity, waterLevel, bank, time;
uniform vec3 tint;
varying vec3 point, local;
varying vec2 screen;
varying float strength;

float hash(vec2 p){
  vec3 q=fract(p.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  float x=abs(local.x), v=local.y;
  float depth=screen.y-waterLevel-bank*(screen.x-.5);
  if(depth<.02) discard;
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  float rim=pow(1.-abs(n.z),2.);
  float spec=pow(max(0.,dot(n,normalize(vec3(.26,.57,.78)))),12.);
  vec3 ice=mix(vec3(.22,1.,1.),tint,.45);
  vec3 indigo=vec3(.04,.073,.32);
  vec3 color;
  if(local.z<.5){
    float edge=min(v,1.-v);
    float boundary=exp(-edge*53.);
    float channel=v+.048*sin(16.*x+v*6.+time*.51);
    float phase=channel*134.+x*8.;
    float fiber=pow(.5+.5*cos(phase),5.)*(1.-smoothstep(.8,3.,fwidth(phase)));
    float mantle=exp(-x*x*42.);
    float shoulder=exp(-abs(v-.24-.08*sin(9.*x))*22.)*smoothstep(.06,.22,x);
    float spine=exp(-x*52.)*sin(v*3.14159);
    vec2 grid=vec2(x*63.,v*31.);
    float dots=smoothstep(.85,.98,hash(floor(grid)))*
      (1.-smoothstep(.025,.29,length(fract(grid)-.5)));
    float light=spec+.13*sin(channel*17.+x*4.);
    color=mix(indigo,tint,.24*light+.12)*(.55+.46*(1.-mantle));
    color+=ice*(.5*rim+.24*light+.13*spine+.47*shoulder+.33*fiber*(1.-mantle));
    color+=mix(ice,vec3(.9,.98,1.),.48)*(boundary+.7*dots+.34*exp(-v*10.));
    color+=vec3(.95,.74,.44)*exp(-length(vec2(x-.142,v*.74-.045))*103.)*3.;
    color+=vec3(.24,.12,.54)*smoothstep(.51,1.,v);
  }else if(local.z<1.5){
    color=mix(tint,ice,.5)*(.76-.42*x);
  }else{
    color=indigo+ice*(.31+.65*pow(x,3.)+.26*v);
  }
  float alpha=clarity*strength*smoothstep(.02,.14,depth);
  if(local.z>.5 && local.z<1.5) alpha*=1.-smoothstep(.55,1.,v);
  gl_FragColor=vec4(color,alpha);
}
