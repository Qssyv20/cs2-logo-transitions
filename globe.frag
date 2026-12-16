#version 330
out vec4 frag;
uniform float clock;
uniform sampler2D day,night,cloud,caption;
uniform vec2 resolution,origin,destination;
uniform float travel,hasTitle;
uniform int count;
uniform vec3 locations[64];
const float pi=3.14159265;
const vec3 hot=vec3(1.,.41,.075),gold=vec3(1.,.75,.35);
float sat(float v){return clamp(v,0.,1.);}
float S(float a,float b,float x){float q=sat((x-a)/(b-a));return q*q*(3.-2.*q);}
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec3 sphere(vec2 ll){ll=radians(ll);return vec3(cos(ll.y)*sin(ll.x),sin(ll.y),cos(ll.x)*cos(ll.y));}
vec3 colorOver(vec3 c,vec4 l,float a){return mix(c,l.rgb,a*l.a);}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float line(float v,float w){return 1.-smoothstep(w,w+.001,abs(v));}
float stars(vec2 p,float density,float sz){
 vec2 a=p*density;float h=hash(floor(a));vec2 q=fract(a)-.5;
 return step(.943,h)*pow(h,28.)*exp(-dot(q,q)*sz);
}
float ring(vec2 p,float r,float w){return line(length(p)-r,w);}


void main(){
 float t=clock,loc=travel*2.85,ender=count>0?1.:0.;
 vec2 uv=gl_FragCoord.xy/resolution;
 vec2 p=(uv-.5)*vec2(resolution.x/resolution.y,-1.);
 vec3 U=sphere(origin),V=sphere(destination);
 bool b=count==0 && length(cross(U,V))>.00001;
 float sweep=S(0.,.69,travel);
 float arc=atan(length(cross(U,V)),dot(U,V));
 vec3 fwd=U;
 if(b) fwd=normalize(U*sin((1.-sweep)*arc)+V*sin(sweep*arc));
 vec2 look=degrees(vec2(atan(fwd.x,fwd.z),asin(clamp(fwd.y,-1.,1.))));
 float d=3.02-1.45*S(.30,1.,travel);
 float roll=-.15*sin(sweep*pi);
 vec2 center=vec2(.335,-.012)*hasTitle;
 if(count>0){
   t=travel*4.32;
   center=vec2(0.,-.01);
   float drive=S(-.18,3.25,t);
   look=vec2(104.-153.*drive,1.3+39.*S(.0,1.65,t)-17.*S(1.36,2.42,t));
   d=mix(1.67,3.52,1.-pow(1.-sat(t/3.8),3.));
   roll=-.105*sin(pi*drive);
 }
 float focal=1.28,radius=focal/sqrt(d*d-1.);
 vec2 q=rot(-roll)*(p-center);
 vec3 Z=sphere(look),X=normalize(cross(vec3(0.,1.,0.),Z)),Y=cross(Z,X);
 vec3 ro=d*Z,rd=normalize(X*q.x+Y*q.y-focal*Z);
 float h=dot(ro,rd);float delta=h*h-(d*d-1.);
 float r=length(q),edge=r-radius;
 vec2 sky=rot(.05*t)*p+vec2(.015*t,0.);
 vec3 bg=vec3(.009,.018,.033)+vec3(.017,.027,.049)*exp(-3.*length(sky-vec2(.18,.26)));
 bg+=vec3(.68,.82,1.)*(stars(sky,68.,170.)*.42+stars(sky+.3,39.,95.)*.57+stars(sky-.15,124.,85.)*.21);
 vec2 sunDir=normalize(vec2(-.80,.585));
 float light=max(0.,dot(normalize(q),sunDir));
 vec2 sun=radius*sunDir;vec2 ds=q-sun;
 float halo=exp(-abs(edge)*15./max(radius,.65));
 bg+=halo*(vec3(.046,.148,.24)+pow(light,7.)*hot*.45);
 bg+=(vec3(.2,.54,.89)+hot*pow(light,11.))*exp(-abs(edge)*109.)*.56;
 vec3 c=bg;
 if(delta>0.){
  vec3 n=normalize(ro+rd*(-h-sqrt(delta)));
  vec2 ll=vec2(atan(n.x,n.z),asin(n.y));vec2 st=vec2(.5+ll.x/(pi*2.),.5-ll.y/pi);
  vec3 a=texture(day,st).rgb;vec3 e=texture(night,st).rgb;
  float clouds=texture(cloud,st+vec2(.00036*t,0.)).r;
  float shadow=texture(cloud,st+vec2(.00036*t-.0017,-.0016)).r;
  float f=clamp(dot(n,-rd),0.,1.);
  vec3 sunV=normalize(-.92*X+.57*Y-.055*Z);
  float m=dot(n,sunV);
  float daylight=smoothstep(-.23,.40,m);
  float ocean=smoothstep(.012,.14,a.b-a.r);
  float luma=dot(a,vec3(.31,.57,.12));
  vec3 land=mix(vec3(.062,.092,.115),vec3(.52,.58,.56),luma*1.46);
  vec3 sea=vec3(.019,.070,.117)+vec3(.12,.21,.27)*luma;
  vec3 surface=mix(land,sea,ocean)*(.31+daylight*.95);
  vec3 mist=vec3(.58,.72,.85)*(.105+daylight*.83);
  surface=mix(surface*(1.-.36*shadow),mist,clouds*.82);
  float lamps=max(0.,e.r-.04);
  surface+=vec3(1.27,.72,.29)*pow(lamps,.80)*(1.-.93*daylight)*(1.-.47*clouds);
  surface+=vec3(.87,.34,.10)*smoothstep(.005,.8,textureLod(night,st,4.).r)*.54*(1.-daylight);
  surface+=vec3(1.,.47,.2)*exp(-abs(m-.24)*6.)*(.10+clouds*.13);
  surface+=pow(1.-f,3.)*(vec3(.105,.28,.44)+hot*light*light*.61);
  surface+=pow(1.-f,8.)*(vec3(.27,.52,.70)+hot*pow(light,4.));
  vec2 grid=ll*(18./pi);
  vec2 dist=abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.0001));
  surface+=vec3(.31,.49,.50)*(.15*S(.5,.86,f))*(1.-smoothstep(.0,.85,min(dist.x,dist.y)));
  if(b){
   vec3 ax=normalize(cross(U,V)),forward=cross(ax,U);
   float theta=atan(dot(n,forward),dot(n,U));float total=atan(length(cross(U,V)),dot(U,V));float tt=theta/total;
   float along=abs(dot(n,ax));
   float k=step(.0,tt)*S(sweep+.0001,sweep,tt)*S(.09,.28,f);
   float pxw=clamp(length(fwidth(n)),.0004,.02);
   surface+=k*(hot*exp(-along/pxw*.44)*.87+gold*(1.-smoothstep(.16,1.,along/pxw))*.73);
   surface+=gold*0.85*exp(-length(n-U)*165.)+gold*0.5*exp(-length(n-V)*210.)*sweep;
  }
  c=mix(bg,surface,S(.0008,-.001,edge));
 }
 c+=hot*exp(-length(ds)*9.)*.75+gold*exp(-length(ds)*38.)*.81;
 c+=hot*exp(-abs(ds.y)*275.)*exp(-abs(ds.x)*4.)*.36;

 float pinOn=S(1.51,1.89,loc)*S(3.80,3.40,loc)*(1.-ender);
 vec3 dest=b?V:U;
 pinOn*=S(1./d,1./d+.14,dot(dest,Z));
 vec2 pt=center+rot(roll)*(vec2(dot(dest,X),dot(dest,Y))*focal/(d-dot(dest,Z)));
 vec2 pin=p-pt;
 if(!b) pinOn=1.-ender;
 float rr=length(pin)*1.65;
 float pulse=fract(1.19*(loc-1.83));
 float halo2=ring(pin,.019,.0009)+ring(pin,.038+.061*pulse,.0007)*pow(1.-pulse,1.4);
 pin*=1.65;float tick=(line(pin.x,.00062)+line(pin.y,.00062))*S(.028,.031,rr)*S(.044,.041,rr);
 c+=pinOn*(hot*(halo2+tick+.63*exp(-rr*44.))+gold*2.*S(.007,.004,rr));
 c+=pinOn*vec3(.92,.43,.15)*ring(pin,.067,.00065)*step(.82,cos(atan(pin.y,pin.x)*6.+loc));
 c=mix(c,vec3(.004,.012,.024),S(.24,-.37,p.x)*.93*hasTitle*(1.-ender));

 c=mix(c,vec3(.045,.014,.005),pinOn*S(.012,.008,rr));
 c+=pinOn*vec3(1.,.62,.23)*S(.006,.003,rr);
 for(int i=0;i<count;i++){
  vec3 point=locations[i];float front=dot(point,Z);
  if(front>1./d){
    vec2 target=center+rot(roll)*vec2(dot(point,X),dot(point,Y))*focal/(d-front);
    vec2 offset=p-target;
    float age=t-.065-2.266*float(i)/float(count);
    float onset=S(-.03,.108,age)*S(1./d,1./d+.06,front);
    float r0=length(offset);
    float pulse=ring(offset,.006+.047*max(age,0.),.00125)*S(.58,.0,age);
    c+=onset*(gold*1.45*S(.0046,.0016,r0)+hot*.86*exp(-r0*125.)+hot*pulse*.95);
  }
 }

 float opacity=S(.32,.68,travel)*hasTitle;
 vec2 ts=uv+vec2(.026*pow(1.-opacity,2.),0.);
 c=colorOver(c,texture(caption,ts),opacity);
 frag=vec4(c,1.);
}
