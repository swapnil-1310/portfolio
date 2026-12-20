precision highp float;
uniform float time;
uniform vec2 size;
varying vec2 point;
varying float depth;

float hash(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p) {
  vec2 s=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(s),hash(s+vec2(1,0)),u.x),
             mix(hash(s+vec2(0,1)),hash(s+vec2(1,1)),u.x),u.y);
}
void main() {
  float x=point.x, d=depth, t=time*.35;
  float a=noise(vec2(x*.009,t));
  float b=noise(vec2(x*.041,-t*.8));
  float line=abs(d);
  float sheen=exp(-line*.085)*(.24+.76*a);
  float rim=1.-smoothstep(.15,1.35,line);
  vec3 ice=vec3(.42,.92,1.);
  vec3 color=ice*(.36*sheen+rim*(.4+.67*b));
  if (d<0.) {
    gl_FragColor=vec4(mix(vec3(.10,.65,.77),color,rim),min(1.,.16*sheen+rim));
    return;
  }
  // Grazing reflections break into narrow, irregular bands near the meniscus.
  float h=d+1.8*b;
  float ripple=noise(vec2(x*.021+t,h*.42+.8*a));
  float detail=noise(vec2(x*.13-t,h*.9+ripple*3.));
  float bands=sin(h*(.86+a*.6)+b*5.+ripple*5.)*.5+.5;
  float fleck=pow(clamp(.52*bands+.32*detail+.35*ripple,0.,1.),4.);
  float decay=exp(-d/(5.+12.*a));
  float shaft=noise(vec2((x+d*.38)*.014,t*.37));
  shaft=pow(shaft,3.)+.18*noise(vec2((x+d*.38)*.08,t));
  float glow=exp(-d/65.)*(.16+.55*a+.29*b+.28*shaft);
  color+=vec3(.012,.042,.061)+vec3(.008,.26,.34)*glow;
  color+=vec3(.08,.44,.52)*shaft*exp(-d/40.)*.43;
  color+=vec3(.38,.95,1.)*fleck*decay*(.66+.63*a);
  color*=1.-.47*bands*decay*(1.-rim);
  color+=vec3(.58,.95,1.)*pow(b,4.)*rim;
  // Sparse, stationary points of light in the water column.
  vec2 p=point/17.;
  float dust=hash(floor(p));
  color+=smoothstep(.96,1.,dust)*(.5+.5*a)*(1.-smoothstep(.006,.074,length(fract(p)-.5)))*ice*.63;
  color+=(hash(floor(point))-.5)*.023;
  gl_FragColor=vec4(color, min(1.,.43+.42*(1.-exp(-d/200.))+decay*.45+rim));
}
