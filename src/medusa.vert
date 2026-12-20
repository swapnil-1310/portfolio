uniform float time, aspect, variant, height;
uniform vec4 pose[5];
varying vec3 point, local;
varying vec2 screen;
varying float strength;
const float TAU = 6.283185307;
mat2 rotate2(float a){
  return mat2(cos(a),sin(a),-sin(a),cos(a));
}
float rand(float n){return fract(sin(n*425.23)*4789.3);}
void main(){
  int id=gl_InstanceID;
  vec4 animal=pose[id];
  float u=position.x,v=position.y;
  float part=floor(position.z), s=fract(position.z);
  float t=time*(1.86+float(id)*.14)+float(id)*3.7;
  float pulse=sin(t+.65*sin(t));
  float bellWidth=1.+.10*pulse;
  float a=TAU*(part==0.?u:s);
  float lobes=8.+mod(variant,3.)*4.;
  float ripple=sin(lobes*a+t*.3)+.35*sin(32.*a-.8*t);
  float r=rand(s+1.3);
  vec3 p;
  if(part==0.){
    // Contract the rim first and let the wave travel to the crown.
    float b=v*(1.82+.11*sin(.9*variant));
    float rad=sin(b)*bellWidth*(1.+.027*ripple*v*v);
    float y=(cos(b)*.81+.24)*(1.-pulse*.09)+.049*ripple*pow(v,5.);
    p=vec3(rad*cos(a),y,rad*sin(a));
    p.xz*=1.+.02*sin(t+5.*v);
  }else if(part==3.){
    float angle=u*TAU;
    float d=v*3.14;
    p=vec3(.26*sin(d)*cos(angle),.42+.23*cos(d),.145*sin(d)*sin(angle));
    p.xz=rotate2(a+t*.13)*(p.xz+vec2(.31,0.))*bellWidth;
  }else{
    float depth=v*(part==1.?1.45+r*.9:1.8+2.05*r);
    float lag=t-3.*depth;
    float rad=part==1.?.29:.968;
    float phase=a+depth*(part==1.?1.6:.48)+.22*sin(lag*.66+a);
    float spread=rad*mix(bellWidth, .65+.34*sin(a*3.+depth*2.+t*.53),smoothstep(0.,1.2,depth));
    p=vec3(cos(phase)*spread,(part==1.?.33:.04)-depth,sin(phase)*spread);
    if(part==2.){
      // Filaments start at the scalloped edge, even while the bell contracts.
      p.xz=mix(vec2(cos(a),sin(a))*sin(1.82+.11*sin(.9*variant))*bellWidth*(1.+.027*ripple),
        p.xz,smoothstep(0.,.9,depth));
      p.y+=(.81*cos(1.82+.11*sin(.9*variant))+.20+.049*ripple)*(1.-smoothstep(0.,.46,depth));
    }else{
      float w=(u-.5)*(.32+.1*sin(7.*v+t+a))*pow(1.-v,.36);
      float pleat=sin(60.*v+6.*u+t+a)*w*.79;
      p.xz+=rotate2(phase+v*9.-t*.32)*vec2(w,pleat);
      p.y+=.45*pleat;
    }
    p.x+=depth*(.24*sin(1.68*depth-.63*t)+.09*sin(a+lag));
    p.z+=depth*.14*sin(1.36*depth-t*.5+a);
  }
  p.yz=rotate2(-.30+.12*sin(.35*t)+.05*variant)*p.yz;
  p.xy=rotate2(animal.w)*p.xy;
  local=position;
  point=p;
  strength=id==0?1.:.33+.21*sin(float(id)*4.);
  float perspective=1.-.072*p.z;
  screen=animal.xy+p.xy*vec2(1./aspect,-1.)*animal.z/perspective;
  if(part==2.){
    // Keep a soft edge even when a thread is narrower than a pixel.
    float weight=height*animal.z*(.003+.008*r*r)*(1.-.78*v);
    screen.x+=(u-.5)*(2.7+weight)/(height*aspect);
    strength*=min(.9,weight*.44+.12);
  }
  gl_Position=vec4((2.*screen.x-1.)*perspective,(1.-2.*screen.y)*perspective,0.,perspective);
}
