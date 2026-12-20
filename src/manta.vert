uniform float aspect, journey, time;
uniform vec4 formation[3];
varying vec3 point, local;
varying vec2 screen;
varying float strength;

mat2 spin(float angle){
  float c=cos(angle), s=sin(angle);
  return mat2(c,s,-s,c);
}

void main(){
  // Paint the distant rays before the opaque foreground wings overlap them.
  int id=2-gl_InstanceID;
  vec4 pose=formation[id];
  float u=position.x, v=position.y;
  float t=journey*1.62 + time*.82 + float(id)*2.13;
  float wing=abs(u);
  vec3 p;
  if(position.z==0.){
    float head=1.-smoothstep(.12,.265,wing);
    float front=.39-.49*wing-.07*wing*wing+.058*head;
    float back=-.17-.30*pow(1.-wing,2.6)+.053*sin(wing*5.)*(1.-wing);
    float chord=mix(front,back,v);
    // Travelling bend from the shoulders out to the flexible wing tips.
    float beat=t-2.65*wing-.82*v*(1.-wing);
    float sweep=.16*sin(beat)*wing*wing;
    float lift=.52*pow(wing,1.48)*sin(beat);
    float camber=(.042+.095*exp(-wing*wing*27.))*sin(3.14159*v)*(1.-wing);
    p=vec3(u*(1.-.17*wing*sin(beat)*sin(beat)),chord+sweep,lift+camber);
  }else if(position.z==1.){
    float whip=t*.77-4.8*v;
    float width=.006+.026*exp(-18.*v);
    p=vec3(u*width*(1.-v*.75)+.24*v*sin(whip),-.436-v*1.26,.1*v*cos(whip));
  }else{
    float side=position.z==2. ? -1. : 1.;
    float width=.041*(1.-v*.88);
    float root=.52*pow(.124,1.48)*sin(t-2.65*.124);
    float curl=.04*sin(v*4.+.3*t)+u*width;
    p=vec3(side*(.124+.048*sin(3.8*v)+u*width),.335+.29*v,mix(root,curl,v));
  }
  p.yz=spin(.32+.28*sin(t*.48))*p.yz;
  p.xz=spin(.24+.46*sin(t*.37+float(id)))*p.xz;
  p.xy=spin(pose.w)*p.xy;
  float lens=1.-p.z*.27;
  point=p;
  local=position;
  screen=pose.xy + p.xy*vec2(1./aspect,-1.)*pose.z/lens;
  strength=id==0 ? 1. : .47;
  gl_Position=vec4((screen*vec2(2.,-2.)+vec2(-1.,1.))*lens,0.,lens);
}
