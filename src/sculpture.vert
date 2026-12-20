uniform vec2 pointerPos;
uniform vec3 tap;
uniform float aspect, assembly, travel, submerge;
uniform int chapter;
varying vec3 surface, facing;
varying vec2 coord, screen;
const float PI=3.14159265;
mat2 turn(float a) {
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
float peak(float x) { return exp(-x*x); }
vec3 shape(vec2 st){
  float a=st.x*2.*PI;
  float u=st.x*2.-1., v=st.y*2.-1.;
  float h=1.-smoothstep(.02,.94,assembly);
  float spin=travel*4.4+pointerPos.x*.41-h*2.7;
  float pitch=pointerPos.y*.32+sin(spin)*.23;
  float wide=max(1.,aspect*.76);
  vec3 p;
  if(chapter==0){
    // A continuous pleated ribbon flowing behind the portrait.
    float x=u*1.55;
    float twist=x*4.1+spin+1.22;
    float width=.38+.17*cos(5.*x-spin);
    float fold=.12*sin(v*3.7+x*6.+spin);
    float y=.52*sin(3.9*x-.33+spin*.48)+.12*cos(8.*x+.3+pitch);
    p=vec3((x+.17*v*cos(twist+.6))*aspect,y+width*v*sin(twist)+fold,.46*cos(x*4.+spin)+width*v*cos(twist));
    p.y+=.04+pitch*.45;
    if(aspect<1.) p.xy=turn(.45)*p.xy*vec2(1.36,.73);
  }else if(chapter==1){
    // Rolled drafting sheet with a sweeping spiral edge.
    float b=a*1.75+spin;
    float r=.24+1.55*st.x+.19*v;
    p=vec3(r*cos(b),r*sin(b),v*.41+.28*sin(b*2.));
    p.xz=turn(.67+pitch)*p.xz;
    p.x+=.6;
  }else if(chapter==2){
    // Nested facets rotate around an open, hexagonal iris.
    float r=(.52+st.y*1.64)/cos(mod(a,PI/3.)-PI/6.);
    p=vec3(r*cos(a),r*sin(a),.35*cos(12.*v+spin));
    p.xy=turn(.16+spin*.42+v*.45)*p.xy;
    p.yz=turn(.36+pitch)*p.yz;
    p.x+=.35;
  }else if(chapter==3){
    // A ridgeline assembled from stacked topographic sections.
    float x=u*1.75;
    float ridge=.6*peak((x-.48-.21*sin(v*3.+spin))*4.)+.5*peak((x+.9)*3.);
    ridge+=.15*sin(8.*x+spin+v*3.)+.056*cos(23.*x-5.*v)+.027*cos(57.*x+3.*v);
    p=vec3(x*aspect, ridge-.39+v*.51+.15*sin(v*4.+spin),-.52*v);
    p.yz=turn(pitch)*p.yz;
  }else if(chapter==4){
    // A twisted, hollow square extrusion.
    vec2 square=vec2(cos(a),sin(a));
    square/=max(abs(square.x),abs(square.y));
    p=vec3(turn(spin+v*1.1)*square*(1.+.16*v),v*1.08);
    p.xz=turn(.54+pitch)*p.xz;
    p.yz=turn(-.48+spin*.3)*p.yz;
  }else if(chapter==5){
    // A stack of wide film frames converging behind the project preview.
    vec2 rect=vec2(cos(a),sin(a));
    rect/=max(abs(rect.x),abs(rect.y));
    vec2 plane=turn(.15*spin+.24*v)*rect*vec2(1.6,.9)*(1.+.46*v);
    p=vec3(plane,v*.81);
    p.xz=turn(-.43+pitch)*p.xz;
    p.yz=turn(.25)*p.yz;
  }else if(chapter==6){
    // An accordion of rounded viewport outlines.
    vec2 d=vec2(cos(a),sin(a));
    d/=pow(pow(abs(d.x),8.)+pow(abs(d.y),8.),.125);
    p=vec3(d*vec2(.92,.7)+vec2(v*.84,.37*sin(v*3.+spin)),v*.68);
    p.xy=turn(v*.27+pitch)*p.xy;
    p.xz=turn(spin*.4)*p.xz;
  }else if(chapter==7){
    float r=(1.+.48*v)*(.96+.21*cos(12.*a+v*3.));
    p=vec3(r*cos(a),r*sin(a),.32*sin(12.*a+3.*v));
    p.xy=turn(spin*.45+.35*v)*p.xy;
    p.xz=turn(.35+pitch)*p.xz;
    p.x-=.65;
  }else{
    // A trefoil, with the ribbon turning as it passes through each loop.
    float b=a*3.+spin;
    float r=.98+(.48+.21*v)*cos(b);
    p=vec3(r*cos(2.*a),r*sin(2.*a),(.57+.25*v)*sin(b));
    p.xy=turn(-.56+spin*.26)*p.xy;
    p.yz=turn(.58+pitch)*p.yz;
  }
  if(chapter!=0 && chapter!=3) p.x*=wide;
  p.xz=turn(.18*pointerPos.x+h*.45)*p.xz;
  p.yz=turn(.16*pointerPos.y+h*.55)*p.yz;
  p.xy*=1.+h*.7+.48*travel;
  p.xy=turn(-travel*.37)*p.xy;
  p.y+=.09;
  // Pull the lower folds toward the water before the entire form goes under.
  p.y-=submerge*(1.65+.34*cos(p.x*4.+spin));
  return p;
}
void main(){
  coord=uv;
  vec3 p=shape(uv);
  surface=p;
  vec2 eps=vec2(.0004,0.);
  facing=normalize(cross(shape(uv+eps)-p,shape(uv+eps.yx)-p));
  float lens=1.-.18*p.z;
  vec2 q=p.xy/vec2(aspect,1.);
  if(tap.z<1.){
    vec2 dir=q/lens-tap.xy;
    float distanceToWave=length(dir*vec2(aspect,1.))-tap.z*3.;
    float bend=.17*sin(distanceToWave*19.)*peak(distanceToWave*3.8)*(1.-tap.z);
    q+=dir*bend/(.22+length(dir));
  }
  screen=q/lens;
  gl_Position=vec4(q,-p.z*.28,lens);
}
