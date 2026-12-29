import * as T from 'three'

// Gallery brush paths from Autumn Water's bark and tree animation.
const traces=[
 [[44,430,24],[48,320,23],[44,255,22],[38,167,19],[35,85,17],[19,0,14]],
 [[110,440,44],[111,317,39],[118,236,32],[137,157,22],[139,55,16],[145,0,12]],
 [[136,150,13],[169,123,8],[214,102,4]],
 [[137,57,9],[175,30,6],[203,19,4]],
 [[135,251,11],[168,229,7],[207,219,4]],
 [[735,495,52],[733,368,44],[738,281,36],[733,225,27],[730,151,22],[717,62,16],[701,0,10]],
 [[748,277,11],[774,249,8],[823,216,7]],
 [[730,266,10],[688,243,7],[653,238,4]],
 [[729,185,12],[689,176,8],[650,128,5]],
 [[730,144,12],[773,119,8],[812,98,5]],
 [[832,444,30],[831,352,28],[833,276,23],[835,209,19],[823,146,14],[838,81,12],[873,0,9]],
 [[835,229,9],[795,191,7],[781,166,5]],
 [[837,247,8],[858,202,6],[885,177,4]],
 [[832,106,8],[855,95,6],[894,80,4]]
];
const boughs=[
 [119,89,6.29, [[55,23,63,40],[123,10,61,43],[184,24,65,46]]],
 [173,52,6.23, [[223,18,49,37],[274,17,53,39],[324,26,37,42,1]]],
 [185,48,6.06, [[226,43,46,35],[259,71,37,36,1],[288,58,43,44,1]]],
 [135,134,5.94, [[167,91,49,33],[205,97,44,33],[246,114,36,39,1],[299,101,60,28,1]]],
 [111,166,5.83, [[68,119,47,42],[23,105,42,49],[15,152,27,28,1]]],
 [139,157,5.66, [[136,88,50,33],[97,80,44,35],[57,106,39,26]]],
 [146,148,6.16, [[198,152,35,28],[237,155,51,28],[296,163,56,27,1]]],
 [146,205,5.94, [[190,174,37,27],[226,193,39,32],[262,220,57,37,1]]],
 [146,236,5.76, [[176,206,38,36],[164,162,40,24],[120,178,48,33]]],
 [103,242,5.54, [[38,190,51,32],[83,174,36,28],[108,207,51,32],[20,217,33,26]]],
 [95,247,5.21, [[63,207,43,29],[94,194,36,23],[135,202,35,24]]],
 [154,237,5.75, [[187,242,36,31],[220,258,31,33,1]]],
 [135,331,5.86, [[176,288,40,36],[210,304,32,34],[245,321,32,38]]],
 [118,319,5.42, [[45,275,41,32],[12,291,39,37],[89,256,49,31],[132,269,46,33]]],
 [110,335,5.04, [[45,311,39,29],[83,290,37,27],[131,298,48,32],[179,323,48,32]]],
 [106,354,4.78, [[87,318,45,29],[128,336,46,33],[153,364,24,27,1]]],
 [686,44,6.31, [[648,13,56,38],[606,40,47,42],[563,46,41,38,1]]],
 [704,71,6.1, [[668,87,47,32],[628,68,40,27,1],[596,78,34,30,1]]],
 [809,63,6.16, [[742,10,59,44],[801,17,54,39],[869,21,58,43]]],
 [865,117,6.23, [[817,97,52,38],[861,72,51,34],[893,144,36,41,1]]],
 [684,150,5.86, [[714,98,49,34],[667,102,40,31],[614,125,45,29],[557,152,32,31,1]]],
 [733,174,5.7, [[752,111,44,38],[710,130,37,29],[657,132,42,29]]],
 [741,213,6.07, [[796,133,50,38],[829,155,40,34],[864,194,39,33,1]]],
 [705,230,5.82, [[655,175,42,28],[605,179,37,32],[579,200,33,33,1]]],
 [718,225,5.47, [[702,178,43,32],[666,194,42,30],[625,192,39,32],[592,218,28,26,1]]],
 [745,243,5.26, [[707,202,47,31],[752,194,47,31],[787,217,38,29],[806,240,31,27,1]]],
 [751,324,5.66, [[782,284,40,31],[809,309,45,35],[854,305,38,36,1]]],
 [731,318,5.43, [[706,275,47,36],[663,293,41,34],[627,310,37,27],[607,344,33,36,1]]],
 [735,337,5.13, [[747,306,39,28],[700,304,38,34],[663,324,36,31],[641,353,34,30,1]]],
 [735,370,4.87, [[708,342,49,30],[675,355,34,31],[743,347,35,31],[784,360,34,30,1]]]
];
// Use the same painted forks and foliage clusters as the wind simulation.
// Red carries fine veins, green the highlights at the crowns of leaf sprays.
function gilding(){
 const sheet=document.createElement('canvas');
 sheet.width=1800;sheet.height=1200;
 const g=sheet.getContext('2d');
 g.scale(2,2);g.fillStyle='#000';g.fillRect(0,0,900,600);
 g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
 const roots=[
  [[240,546],[171,529],[139,500],[110,440]],
  [[141,549],[87,510],[53,479],[44,430]],
  [[431,543],[503,517],[623,503],[735,495]],
  [[623,503],[732,480],[800,469],[832,444]]
 ];
 for(const path of [...roots,...traces]){
  const [x,y]=path[0];
  g.beginPath();g.moveTo(x,y);
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[c,d]=path[i];
   g.quadraticCurveTo((a+c)*.5+4*Math.sin(a),(b+d)*.5+4*Math.cos(d),c,d);
  }
  for(const [w,a] of [[15,.07],[6,.15],[1.65,.76]]){
   g.lineWidth=w;g.strokeStyle='rgba(255,0,0,'+a+')';g.stroke();
  }
 }
 for(const [x,y,,fans] of boughs){
  for(const [cx,cy,w,h] of fans){
   g.beginPath();g.moveTo(x,y);
   g.quadraticCurveTo(x+(cx-x)*.58,cy+8,cx,cy);
   g.lineWidth=1.1;g.strokeStyle='rgba(255,0,0,.51)';g.stroke();
   g.save();g.translate(cx,cy);g.scale(w,h);
   const glow=g.createRadialGradient(0,0,.12,0,0,1.1);
   glow.addColorStop(0,'rgba(0,255,0,.84)');glow.addColorStop(1,'rgba(0,255,0,0)');
   g.fillStyle=glow;g.fillRect(-1.1,-1.1,2.2,2.2);g.restore();
  }
 }
 return new T.CanvasTexture(sheet);
}


// Composite a dissolving still and its travelling highlights over the
// rendered depth layers. Revealed pixels keep their live AR parallax.
const common=`
 varying vec2 p;
 uniform sampler2D still,grain;
 uniform float age,fade;
 void finish(vec3 oil,float reveal,vec3 light){
  float shine=max(light.r,max(light.g,light.b));
  float alpha=1.-reveal*(1.-shine);
  vec3 rgb=oil*(1.-reveal)*(1.-light)+light;
  gl_FragColor=vec4(rgb/max(.0001,alpha),alpha*fade);
 }
`
const autumn=common+`
 uniform sampler2D veins;
   float noise(vec2 q){
    vec2 a=fract(q);
    return texture2D(grain,(floor(q)+smoothstep(0.,1.,a)+.5)/256.).r;
   }
   float bell(float d){
    return exp(-d*d);
   }
   float between(float x,float a,float b,float w){
    return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));
   }
   void main(){
    vec2 q=p*vec2(900.,600.);
    float x=q.x,y=600.-q.y;
    vec3 pigment=texture2D(still,(q+vec2(56.,51.))/vec2(1012.,702.)).rgb;
    vec3 moving=pigment;
    float brush=noise(q/vec2(6.,2.))-.5;
    float tuft=noise(q/vec2(37.,18.))-.5;
    float drift=noise(q/vec2(97.,52.))-.5;
    float broken=.27*drift+.19*tuft+.062*brush;
    float leaf=smoothstep(.035,.25,pigment.r-pigment.b);
    float pearl=smoothstep(.31,.8,pigment.g);

    // Trace the two shelves separately. The lower current widens and
    // bends sharply west around the tongue of rocks in the foreground.
    float west=300.-.99*max(0.,y-497.)-3.96*max(0.,y-504.);
    float east=469.+63.*bell((y-514.)/10.)-.96*max(0.,y-533.);
    float pool=between(x,west,east,12.)*smoothstep(488.,501.,y);
    float falls=between(x,430.,545.,9.)*between(y,402.,445.,5.);
    float eddy=between(x,378.,555.,14.)*between(y,443.,459.,7.);
    float lower=between(x,343.,472.,11.)*between(y,458.,499.,6.);
    float water=max(max(falls,eddy),max(lower,pool));
    // One reflection on the lip. It spreads sideways first, then
    // pours over in separate rivulets and pools below the shelf.
    vec2 origin=vec2(x-455.,y-406.);
    float source=length(origin*vec2(.61,1.));
    float seed=bell((age-.43)/.29)*(bell(source/4.25)+.39*bell(source/13.)
      +.46*bell(origin.x/18.)*bell(origin.y/1.15));
    float ring=bell((source-46.*max(age-.42,0.))/2.5)*bell((age-.79)/.32);
    float top=.51+length(vec2(origin.x*.010,origin.y*.018));
    float bend=smoothstep(439.,464.,y);
    float channel=mix(483.,409.,bend);
    float spread=abs(x-channel);
    float middle=1.23+.70*bend+.006*spread+.16*bell((x-498.)/34.);
    float plunge=1.93+.61*clamp((y-461.)/38.,0.,1.)+.006*abs(x-409.);
    float run=mix(top,middle,smoothstep(435.,445.,y));
    run=mix(run,plunge,smoothstep(456.,465.,y));
    // The near stream divides over a submerged rock, rejoins in the
    // whitewater and fans out towards the lower left.
    float reach=max(0.,y-498.);
    float lane=x-406.+1.42*reach+.007*reach*reach;
    float bar=bell((x-346.)/38.)*bell((y-530.)/15.);
    float fork=2.54+.012*reach+.0038*abs(lane)+.24*bar;
    fork+=.13*bell((x-442.)/34.)+.31*smoothstep(548.,600.,y);
    run=mix(run,fork,smoothstep(490.,503.,y));
    float riverTime=run+broken*.7-.045*pearl;

    // The light splits at the banks. Birch trunks lead their sprays
    // of leaves, with a shorter answering movement on the far bank.
    float right=smoothstep(410.,535.,x);
    float trunk=min(min(abs(x-45.),abs(x-116.-.066*(360.-y))),
                    min(abs(x-735.),abs(x-830.)));
    float climb=clamp((538.-y)/525.,0.,1.);
    float branchTime=3.99+right*.16+1.37*climb+.0015*trunk
      +.12*sin(.026*x+.015*y)+broken*1.24-.11*leaf;
    float valley=between(x,261.,592.,51.)*(1.-smoothstep(382.,446.,y));
    float sky=between(x,258.,618.,47.)*(1.-smoothstep(244.,271.,y))
      *smoothstep(.018,.12,pigment.b-pigment.r);
    float distanceTime=5.26+.0026*(393.-y)+broken*1.3+.12*sin(x*.038);
    float cloudTime=5.72+.42*smoothstep(0.,244.,q.y-345.)+.32*(x-310.)/300.+broken;
    float landTime=mix(mix(branchTime,distanceTime,valley),cloudTime,sky);
    float landAge=age-landTime,riverAge=age-riverTime;
    float wake=mix(smoothstep(-.17,1.04,landAge),smoothstep(-.06,.62,riverAge),water);
    wake=mix(wake,1.,smoothstep(6.48,7.,age));


    // The bright strokes stay attached to the moving foam and the
    // existing leaf highlights, with no free-floating particles.
    float foam=smoothstep(.27,.84,moving.g);
    float streak=noise(vec2(x*.21+tuft,y*.037));
    float ripple=noise(vec2(.034*x,.39*y+tuft));
    float textureLight=mix(ripple,streak,max(falls,lower));
    float crest=bell((riverAge-.14)/.17)+.35*bell((riverAge-.52)/.15);
    float silver=water*crest*(.14+.68*foam)*(.28+.92*textureLight);
    float gilt=bell((landAge-.34)/.37)*(1.-water)
      *(.02+.42*leaf+.13*pearl)*smoothstep(.28,.89,noise(q/vec2(27.,14.)));
    // A travelling seam of gold branches into the birches. Broken bark
    // interrupts it. Then light catches only the raised edges of leaves.
    vec2 trace=texture2D(veins,p).rg;
    float tipTime=4.02+.17*right+1.49*climb+.0029*trunk;
    float thread=trace.r*bell((age-tipTime-.045*tuft)/.19)
      *(.26+.42*pearl+.23*brush)*(1.-water);
    vec3 under=texture2D(still,(q+vec2(56.,48.))/vec2(1012.,702.)).rgb;
    float lip=smoothstep(.036,.28,pigment.r-under.r);
    float edging=trace.g*bell((age-tipTime-.28-broken)/.28)
      *lip*(.28+.61*leaf)*(1.-sky);
    // A final warm breath of light on the cloud edges.
    float dawn=sky*bell((landAge-.38)/.51)*(.12+.14*drift);
    vec3 light=vec3(.72,.91,1.)*(silver+.31*water*ring)
      +vec3(1.,.79,.43)*(seed+thread+edging+gilt*(.45+.95*pearl)+dawn);

    finish(pigment,wake,min(light,vec3(.72))*smoothstep(0.,.16,age)*(1.-smoothstep(6.32,7.,age)));
 }
`
const evening=common+`
 float noiseAt(vec2 q){return texture2D(grain,q/256.).r-.5;}
 float band(float x,float a,float b,float r){return smoothstep(a-r,a+r,x)*(1.-smoothstep(b-r,b+r,x));}
 void main(){
 vec2 pos=vec2(p.x,1.-p.y)*vec2(1500.,1000.);
 float h=pos.y-(624.+min(pos.x*.015,17.));
 float t=age;
 vec2 uv=(pos+55.)/vec2(1610.,1110.);
 uv.y=1.-uv.y;
 vec3 oil=texture2D(still,uv).rgb;
 float brush=noiseAt(pos*vec2(.09,.38)),fleck=noiseAt(pos*.94);
 float grain=.26*brush+.09*fleck+.24*noiseAt(pos*.024);
 float run=length((pos-vec2(565,835))*vec2(.002,.007));
 float sea=.25+run+.12*sin(.029*pos.x+.072*pos.y)+grain;
 float up=clamp((800.-pos.y)/650.,0.,1.);
 float rig=2.28+2.27*up+.42*sin(pos.x*.009)+grain;
 float skyTime=4.52+1.22*up+.38*cos(.006*pos.x)+grain;
 float dark=1.-smoothstep(.28,.59,oil.g);
 float time=mix(skyTime,sea,smoothstep(-8.,12.,h));
 time=mix(time,rig,dark*band(pos.x,220.,1360.,52.)*band(pos.y,169.,794.,32.));
 float elapsed=t-time;
 float reveal=max(smoothstep(-.22,.95,elapsed),smoothstep(6.2,7.,t));
 vec3 c=oil;
 float lip=abs(oil.g-texture2D(still,uv-vec2(.0009,-.002)).g);
 float gold=smoothstep(.04,.29,lip)+.24*smoothstep(.54,.8,c.g);
 float silver=smoothstep(.5,.83,c.g)*(.72+brush*.48);
 float gleam=exp(-pow(abs(elapsed-.19)*3.9,2.))*(.92+.49*fleck);
 vec3 tint=mix(vec3(1.,.68,.29)*gold,vec3(.88,.92,1.)*silver,smoothstep(0.,25.,h));

 finish(oil,reveal,min(vec3(.85),tint*gleam)*smoothstep(0.,.36,t)*(1.-smoothstep(6.32,7.,t)));
 }
`

export async function addOpening(group,atSea,fade){
 if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
 const name=atSea?'evening':'autumn'
 const still=await new T.TextureLoader().loadAsync(new URL('../gallery/'+name+'.jpg',import.meta.url).href)
 const bytes=new Uint8Array(256*256)
 let seed=4397
 for(let i=0;i<bytes.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  bytes[i]=seed>>>24
 }
 const grain=new T.DataTexture(bytes,256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=grain.minFilter=T.LinearFilter
 grain.needsUpdate=true
 const veins=atSea?null:gilding()
 const age={value:0}
 const material=new T.ShaderMaterial({
  uniforms:{age,fade,still:{value:still},grain:{value:grain},veins:{value:veins}},
  vertexShader:`varying vec2 p;
   void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:atSea?evening:autumn,
  transparent:true,side:T.DoubleSide,forceSinglePass:true,depthTest:false,depthWrite:false
 })
 const veil=new T.Mesh(new T.PlaneGeometry(1,1),material)
 veil.name='Gallery awakening'
 veil.frustumCulled=false
 veil.renderOrder=1000
 group.add(veil)
 // Each film pauses on target loss. Retire the veil permanently before
 // the film loops, even when the user switches away midway through.
 return seconds=>{
  age.value=seconds
  if(seconds<7)return
  group.remove(veil)
  veil.geometry.dispose()
  material.dispose()
  still.dispose()
  grain.dispose()
  veins?.dispose()
 }
}
