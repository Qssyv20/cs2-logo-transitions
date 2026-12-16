#version 330
out vec4 frag;
uniform bool demo;
uniform float clock,land,hold;
uniform vec2 resolution;
uniform vec3 accent;
uniform int style;
uniform sampler2D logo0,logo1,reel,type1;
const float pi=3.14159265;
float sat(float v){return clamp(v,0.,1.);}
float S(float a,float b,float x){float q=sat((x-a)/(b-a));return q*q*(3.-2.*q);}
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec3 colorOver(vec3 c,vec4 l,float a){return mix(c,l.rgb,a*l.a);}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float stars(vec2 p,float density,float sz){
 vec2 a=p*density;float h=hash(floor(a));vec2 q=fract(a)-.5;
 return step(.943,h)*pow(h,28.)*exp(-dot(q,q)*sz);
}

// Signed distance field (negative inside) and background particles

float crest(vec2 v){
 vec2 z=vec2(.5)+v*vec2(1,-1);
 return texture(logo0,z).r+length(max(vec2(0.),abs(v)-.5));
}
float dust(vec2 pos,float density,float seed,float time){
 vec2 z=density*(pos+vec2(sin(time*.92+seed)*.047,time*.044));
 vec2 id=floor(z),f=fract(z)-.5;float r=hash(id);
 f+=vec2(.27*sin(22.*r+time),.33*cos(30.*r+time*.8));
 return step(.84,r)*exp(-dot(f,f)*(250.+600.*r))*(.5+.5*sin(time*2.+197.*r));
}
void main(){
 float t=clock;
 vec2 uv=gl_FragCoord.xy/resolution;
 vec2 p=(uv-.5)*vec2(1.777778,-1.);
 vec3 c=vec3(.008,.013,.028)+.13*accent*exp(-4.*length(p));
 float at=t-land, live=at-hold;
 float enter=S(-.168,.153,at);
 if(enter>0.){
  float lock=S(-.135,min(.365,hold*.42),at);
  float leave=S(-.018,.44,live);
  float wobble=(1.-lock)*(1.-lock);
  float clock2=(at+.04)/hold;
  vec2 pos=p-vec2(0.,.06);
  float a=atan(pos.y,pos.x);
  float r=length(pos);
  float blade=p.x+.5*p.y;
  float motif=blade;
  float strike=exp(-abs(live-.054)*21.);
  float yaw=.89*wobble+.185*cos(clock2*2.9);
  float drive=.045*exp(-abs(at-.242)*13.)-.035*S(-.19,-.04,live)+.23*S(-.043,.25,live);
  vec2 uvLogo=pos/(.523+.043*lock+.018*min(clock2,1.)+drive);
  uvLogo.x/=max(.45,cos(yaw)+uvLogo.x*.32*sin(yaw));
  uvLogo.y*=1.-.23*uvLogo.x*sin(yaw);
  vec2 m=uvLogo;
  if(style==0){ // PARIVISION
    float chip=sign(m.x+.48*m.y);
    m-=chip*vec2(.63,.27)*wobble;
    motif=abs(blade);
  }else if(style==1){ // Vitality
    float wing=S(.035,.20,abs(m.x))*S(-.20,.08,m.y);
    m.x*=1.+wing*wobble*3.6;
    m.y+=wobble*(.31-.76*abs(m.x));
    motif=abs(p.x)-.64*p.y;
  }else if(style==2){ // NAVI
    float slash=m.y-.39*m.x;
    m-=vec2(.95,.37)*wobble*(step(.015,slash)*1.92-1.);
    motif=p.x+.39*p.y;
  }else if(style==3){ // Spirit
    m=rot(-1.31*wobble)*m*(1.+wobble*.48);
    motif=r+.066*sin(3.*a+5.*r-at*2.4);
  }else if(style==4){ // Legacy
    float petal=floor((a+pi)*6./(2.*pi));
    m=rot(wobble*.72)*m-wobble*.50*vec2(cos((petal+.5)*pi/3.-pi),sin((petal+.5)*pi/3.-pi));
    motif=r+.04*cos(6.*a+at);
  }else if(style==5){ // Falcons
    float feather=step(.17,m.y+.48*m.x)+step(-.17,m.y+.48*m.x)-1.;
    m+=vec2(.73,-.28)*feather*wobble;
    motif=p.y+.48*p.x;
  }else if(style==6){ // MOUZ
    m.x-=sign(m.x)*.58*wobble;
    m.y+=.2*wobble;
    motif=abs(p.x)+.74*p.y;
  }else{ // FURIA
    float cut=m.x+.51*m.y;
    m.y-=(step(.11,cut)+step(-.14,cut)-1.)*.85*wobble;
    motif=p.x-.5*p.y;
  }
  // Bevel normals from central differences of the signed distance.
  float sd=crest(m);
  vec2 e=vec2(.0024,0.);
  vec2 slope=vec2(crest(m+e)-crest(m-e),crest(m+e.yx)-crest(m-e.yx))/.0048;
  float bevel=S(.016,.0006,abs(sd));
  vec3 pigment=texture(logo1,.5+m*vec2(1.,-1.)).rgb;
  vec3 key=mix(accent,vec3(1.),.68);
  float grain=hash(floor(gl_FragCoord.xy))-.5;
  float phase=clamp(clock2,0.,1.);
  float soft=m.x*.8+.45*m.y+.52-.98*phase;
  float glint=exp(-abs(soft)*19.);
  float light=dot(slope,vec2(-.68,.74));
  float rim=clamp(.53+.47*light,0.,1.);
  float facing=smoothstep(-.32,.33,m.y+.29*m.x);
  float chrome=.68+.36*facing+.19*exp(-abs(m.y+.28*m.x+.085)*16.);
  float mill=hash(floor(vec2(m.x*11.,(m.y+.21*m.x)*1230.)))-.5;
  vec3 fill=pigment*(chrome+.034*mill)+key*(glint*.33+.06*facing);
  float reflection=pow(max(0.,cos(5.7*light+2.6*phase+.43)),6.);
  vec3 facets=pigment*(.24+.83*rim)+key*(reflection*.61+.15*rim);
  fill=mix(fill,facets,bevel);
  vec2 depth=vec2(-.011-.022*yaw,-.022);
  float side=sd;
  for(int i=1;i<=5;i++)side=min(side,crest(m-depth*float(i)/5.));
  float back=crest(rot(-.09+.075*phase)*(pos+vec2(.042-.074*phase,.036))/(1.67+.12*phase+.48*leave));
  float diagonal=p.x*.61+p.y+.35-.43*phase;
  float falloff=exp(-r*2.7);
  vec3 panel=vec3(.009,.017,.034)+accent*(.158*falloff+.033*exp(-abs(diagonal)*5.));
  panel+=accent*(.035+.077*exp(-abs(diagonal)*7.))*S(.0,-.046,back);
  panel+=accent*(.066+.23*glint)*exp(-abs(back)*330.);
  panel+=accent*.030*pow(fract(5.5*motif-.13*at),12.);
  panel+=accent*(dust(p,10.,1.,t)*.48+dust(p,17.,12.,t*.7)*.26);
  panel*=1.-.51*exp(-abs(side)*20.);
  panel+=accent*(.115+.27*strike)*exp(-abs(sd)*13.);
  panel+=.013*grain;
  vec3 wall=accent*(.14+.32*reflection)+.20*key*exp(-abs(side)*220.);
  vec3 mark=mix(panel,wall,S(.002,-.002,side));
  mark=mix(mark,fill,S(.0018,-.0018,sd));
  mark+=key*exp(-abs(sd)*324.)*(.27+.39*reflection+glint*.87);
  mark+=accent*(.44*glint+.06)*exp(-abs(sd)*58.);
  mark+=key*strike*.18*exp(-abs(sd)*22.);

  float gate=S(-.17,.17,enter*1.45-.56-clamp(motif,-.7,.7)*.52);
  c=mix(c,mark,gate);
  float textOn=S(.048,min(.295,hold*.45),at)*(1.-S(-.095,.095,live));
  c=colorOver(c,texture(type1,uv+vec2(0.,-.021*(1.-textOn))),textOn);
if(live>=-.0001){
   float duration=(style==3||style==4||style==7)?.60:(style==2?.47:.54);
   float u=sat(live/duration); u=mix(u,S(.055,.925,u),.48);
   float q=S(.09,.98,u);
   float power=sin(pi*u);
   vec2 z=pos;
   float edge=1.,etched=0.,flares=0.;
   vec3 movie=texture(reel,.5+(uv-.5)/(1.+.055*(1.-S(.10,.86,u)))).rgb;
   // Self-contained procedural demo. No copyrighted broadcast footage needed.
   if(demo){
    vec2 sky=p+vec2(0.,.86);
    float h=length(sky)-.79;
    vec2 sun=p-vec2(-.44+.28*live,-.04);
    vec3 light=mix(accent,vec3(1.),.25);
    movie=vec3(.007,.018,.05)+.44*stars(p+vec2(.024*live,0.),44.,110.);
    movie+=light*(.38*exp(-abs(h)*13.)+.68*exp(-abs(h)*128.));
    movie+=light*(.32*exp(-length(sun)*4.)+.72*exp(-length(sun)*31.));
    movie+=vec3(1.)*S(.076,.073,length(sun));
    if(h<0.){
      vec2 grid=vec2(atan(sky.x,sky.y)*8.+live*.8,log(.05-h)*4.4);
      vec2 dist=abs(fract(grid)-.5)/max(fwidth(grid),vec2(.001));
      movie=mix(vec3(.008,.022,.055),light,.53*exp(h*21.)+.22*S(1.4,.0,min(dist.x,dist.y)));
    }
   }
   float core=sd-.004;
   float start=S(-.006,.080,live);
   if(style==0){
    // The two opposing elbows travel along their own axes.
    vec2 v=rot(.43)*z;
    vec2 ends=abs(v);
    float arm=min(ends.x,ends.y),span=max(ends.x,ends.y);
    float elbow=max(arm-.032-.90*q*q,span-.115-1.17*S(.12,.69,u));
    edge=elbow;
    etched=exp(-abs(elbow-.035)*325.)+.42*exp(-abs(elbow-.052)*300.);
    flares=exp(-length(vec2(arm,span-.12-1.08*S(.12,.69,u)))*34.);
   }else if(style==1){
    // Honeycomb, nearest staggered hexagon in odd and even rows.
    vec2 spacing=vec2(1.,1.73205);
    vec2 h=z/.085;
    vec2 e1=mod(h+.5*spacing,spacing)-.5*spacing,e2=mod(h,spacing)-.5*spacing;
    vec2 v=dot(e1,e1)<dot(e2,e2)?e1:e2;
    vec2 cell=(h-v)*.085;
    vec2 k=abs(v);
    float hex=max(k.x,dot(k,vec2(.5,.866025)));
    float arrival=.10+.56*length(cell*vec2(.92,1.1))+.115*hash(floor(3.*cell/.085+.01));
    float phase=S(arrival,arrival+.19,u);
    edge=(hex-.68*phase+.078)*.084;
    etched=exp(-abs(hex-.461)*45.)*S(.0,.32,phase)*(1.-S(.45,1.,phase));
    flares=phase*(1.-phase)*.66;
   }else if(style==2){
    // Slanted NAVI stripes, separated by the emblem's black key lines.
    core+=.12*(1.-S(.16,.55,pigment.r));
    float diag=z.y-.39*z.x;
    float bandNo=floor(diag/.157+.5);
    float odd=mod(bandNo,2.);
    float lane=abs(fract(diag/.157+.5)-.5);
    float phase=S(.085+abs(bandNo)*.069,.645+abs(bandNo)*.055,u);
    edge=z.x*mix(1.,-1.,odd)+1.01-2.04*phase;
    edge=max(edge,(lane-.462-.12*S(.65,.95,u))*.18);
    etched=exp(-abs(edge-.026)*225.)*.8;
    flares=step(.455,lane)*S(.15,.47,u)*(1.-S(.52,.92,u))*.33;
   }else if(style==3){
    // A curved dragon-tail wave wraps around a growing open centre.
    float theta=a+4.85*r-6.7*u;
    float fin=pow(.5+.5*cos(theta*2.),2.6);
    edge=r-.035-1.15*pow(q,1.58)-fin*.53*power;
    float whirl=r-.12-.81*q-.20*sin(theta*2.);
    etched=exp(-abs(whirl)*174.)*.60+exp(-abs(edge-.043)*235.)*.7;
    flares=pow(max(0.,cos(theta*2.)),12.)*exp(-abs(edge)*12.)*.8;
   }else if(style==4){
    // Six shutters turn outwards from the petals of the knot.
    float theta=a+1.23*q-1.05*r;
    float petal=mod(theta+pi/6.,pi/3.)-pi/6.;
    vec2 leaf=r*vec2(cos(petal),sin(petal));
    float stem=.51*q+.012;
    edge=length((leaf-vec2(stem,0.))*vec2(.80,1.80))-.028-.54*q-.65*q*q*q;
    etched=exp(-abs(edge-.029)*330.)+exp(-abs(edge-.052)*350.)*.4;
    flares=exp(-abs(petal)*42.)*exp(-abs(edge)*17.);
   }else if(style==5){
    // A fan of curved feathers sweeps from lower left to upper right.
    float x=z.x+.50*z.y;
    float y=z.y-.22*z.x+.32*z.x*z.x;
    float j=floor(y/.145+.5);
    float feather=fract(y/.145+.5);
    float phase=S(.08+.037*(j+4.),.695+.035*(j+4.),u);
    edge=x+1.48-3.*phase-.24*sin(feather*pi)*power;
    etched=exp(-abs(edge-.04)*195.)*.8;
    flares=exp(-abs(feather-.06)*54.)*exp(-abs(edge)*3.);
   }else if(style==6){
    // A red chevron opens vertically, then the two halves split.
    float mLine=abs(abs(z.x)-.19)*1.06-.17+z.y;
    float jaw=abs(mLine)-.014-1.35*q*q;
    float gap=abs(z.x)-.025-.39*q;
    edge=min(max(jaw,abs(z.x)-.22-q),max(gap,abs(z.y)-.71*q));
    etched=exp(-abs(edge-.035)*328.)+.46*exp(-abs(edge-.07)*220.);
    flares=exp(-abs(z.x)*14.-abs(edge)*11.);
   }else{
    // Three separate claw cuts, each with a pointed travelling tip.
    for(int h=-1;h<=1;h++){
     float k=float(h);
     float reach=S(.07+.074*(k+1.),.52+.083*(k+1.),u);
     float across=z.x-.63*z.y+.18*z.y*z.y-k*.30;
     float tip=z.y-.71+1.53*reach;
     float width=.066*reach+.12*S(.38,.69,u)+1.02*S(.62,.97,u);
     float claw=max(abs(across)-width*S(-.02,.50,tip),-tip);
     edge=min(edge,claw);
     flares+=exp(-length(vec2(across,tip))*39.)*1.8;
    }
    etched=exp(-abs(edge-.023)*278.)*.65;
   }
   float mask=min(core,edge);
   float alpha=S(.0035,-.0035,mask)*start;
   float lineGlow=exp(-abs(mask)*148.)+.16*exp(-abs(mask)*22.);
   c=mix(c,movie,alpha);
   c+=accent*(lineGlow*.60+etched*.38+flares*.86)*power;
   c+=vec3(1.,.96,.86)*.46*exp(-abs(mask)*365.)*power;
   c+=key*.21*exp(-abs(mask)*39.)*power; c=mix(c,movie,S(.91,1.,u));
  }
 }
 frag=vec4(c,1.);
}
