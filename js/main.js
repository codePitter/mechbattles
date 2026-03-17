"use strict";

// ════════════════════════════════════════════════════════════
// SOUND ENGINE
// ════════════════════════════════════════════════════════════
var SFX=(function(){
  var ax=null;
  function ok(){
    if(!ax)try{ax=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return false;}
    if(ax.state==='suspended')ax.resume();
    return true;
  }
  function tone(f,d,tp,v,s,fe){
    if(!ok())return;
    var t=s!=null?s:ax.currentTime;
    var o=ax.createOscillator(),g=ax.createGain(),c=ax.createDynamicsCompressor();
    o.connect(g);g.connect(c);c.connect(ax.destination);
    o.type=tp||'sine';o.frequency.setValueAtTime(f,t);
    if(fe)o.frequency.exponentialRampToValueAtTime(fe,t+d);
    g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v||.2,t+.01);
    g.gain.exponentialRampToValueAtTime(.001,t+d);
    o.start(t);o.stop(t+d+.05);
  }
  function noise(d,v,s,ff){
    if(!ok())return;
    var t=s!=null?s:ax.currentTime;
    var buf=ax.createBuffer(1,Math.floor(ax.sampleRate*d),ax.sampleRate);
    var data=buf.getChannelData(0);
    for(var i=0;i<data.length;i++)data[i]=(Math.random()*2-1);
    var src=ax.createBufferSource();src.buffer=buf;
    var flt=ax.createBiquadFilter();flt.type='bandpass';
    flt.frequency.setValueAtTime(ff||800,t);flt.Q.setValueAtTime(.5,t);
    var g=ax.createGain();g.gain.setValueAtTime(v||.1,t);
    g.gain.exponentialRampToValueAtTime(.001,t+d);
    src.connect(flt);flt.connect(g);g.connect(ax.destination);
    src.start(t);src.stop(t+d+.05);
  }
  return{
    select:function(){tone(880,.06,'sine',.14);tone(1320,.08,'sine',.12,ax?ax.currentTime+.05:0);},
    move:function(){ok();noise(.08,.04,ax.currentTime,400);tone(220,.12,'square',.05,ax.currentTime+.02,180);},
    attack:function(){ok();noise(.15,.16,ax.currentTime,600);tone(140,.22,'sawtooth',.2,ax.currentTime,60);},
    hit:function(){ok();noise(.1,.1,ax.currentTime,300);tone(100,.18,'sawtooth',.15,ax.currentTime+.03,50);},
    bigHit:function(){ok();noise(.3,.22,ax.currentTime,200);tone(80,.38,'sawtooth',.3,ax.currentTime,40);tone(160,.18,'sawtooth',.12,ax.currentTime+.05,80);},
    beam:function(){ok();tone(1800,.05,'sawtooth',.18,ax.currentTime);tone(900,.5,'sawtooth',.28,ax.currentTime+.03,200);noise(.4,.14,ax.currentTime+.05,1200);},
    explosion:function(){ok();noise(.6,.32,ax.currentTime,100);tone(60,.8,'sawtooth',.38,ax.currentTime,30);noise(.3,.18,ax.currentTime+.1,500);},
    death:function(){ok();noise(.7,.25,ax.currentTime,80);tone(55,1.0,'sawtooth',.32,ax.currentTime,25);tone(110,.5,'triangle',.1,ax.currentTime+.2,55);},
    berserk:function(){ok();var t=ax.currentTime;tone(220,.12,'square',.28,t,330);tone(330,.15,'square',.32,t+.1,440);tone(440,.2,'square',.38,t+.22,660);noise(.3,.13,t,800);},
    beast:function(){ok();var t=ax.currentTime;tone(180,.08,'sawtooth',.28,t,300);tone(300,.08,'sawtooth',.32,t+.07,500);tone(500,.15,'sawtooth',.38,t+.14,800);},
    special:function(){ok();var t=ax.currentTime;[660,880,1100,1320].forEach(function(f,i){tone(f,.12,'triangle',.2+i*.04,t+i*.08);});},
    turn:function(){ok();var t=ax.currentTime;tone(550,.1,'sine',.15,t);tone(440,.1,'sine',.12,t+.12);},
    newTurn:function(){ok();var t=ax.currentTime;tone(440,.08,'square',.1,t);tone(660,.1,'square',.14,t+.1);},
    angelTurn:function(){ok();var t=ax.currentTime;tone(80,.4,'sawtooth',.22,t,70);noise(.3,.1,t+.1,200);},
    angelAtk:function(){ok();noise(.35,.2,ax.currentTime,300);tone(120,.42,'sawtooth',.28,ax.currentTime+.05,60);},
    nova:function(){ok();var t=ax.currentTime;tone(80,.08,'square',.38,t,160);noise(.5,.32,t+.05,150);tone(40,.9,'sawtooth',.38,t+.1,20);},
    regen:function(){ok();var t=ax.currentTime;tone(440,.15,'sine',.1,t,660);tone(550,.15,'sine',.1,t+.1,880);},
    click:function(){tone(660,.04,'sine',.07);},
    victory:function(){ok();var t=ax.currentTime;[440,550,660,880,1100].forEach(function(f,i){tone(f,.3,'sine',.28,t+i*.12);tone(f*1.5,.15,'sine',.1,t+i*.12+.05);});noise(.2,.07,t+.5,3000);},
    defeat:function(){ok();var t=ax.currentTime;[440,330,220,110,55].forEach(function(f,i){tone(f,.4,'sine',.22,t+i*.18);});noise(.5,.08,t+.6,100);}
  };
})();

// ════════════════════════════════════════════════════════════
// PARTICLES & SCREEN FX
// ════════════════════════════════════════════════════════════
var PARTS=[],DMGNUMS=[],HITFLASH=[],SHAKE={x:0,y:0,dur:0,i:0};
function addP(x,y,n,type,col){
  for(var i=0;i<n;i++){
    var a=Math.random()*Math.PI*2;
    var spd=type==='explosion'?(3+Math.random()*5):type==='beam'?(5+Math.random()*6):(1+Math.random()*3);
    var c=col||(type==='explosion'?['#ff4400','#ff8800','#ffcc00','#fff'][Math.floor(Math.random()*4)]:
      type==='beam'?['#88aaff','#4488ff','#fff','#ccddff'][Math.floor(Math.random()*4)]:
      type==='heal'?['#00cc66','#00ff88','#aaffcc'][Math.floor(Math.random()*3)]:
      type==='move'?'#00cc6688':'#4fc3f7');
    var sz=type==='explosion'?(1.5+Math.random()*3):type==='beam'?(1+Math.random()*2.5):(.8+Math.random()*1.8);
    PARTS.push({x:x,y:y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,life:1,decay:type==='explosion'?(.02+Math.random()*.03):(.03+Math.random()*.04),size:sz,col:c,grav:type==='explosion'?.1:type==='beam'?0:.05});
  }
}
function addDmg(x,y,val,col){DMGNUMS.push({x:x+(Math.random()-.5)*12,y:y-8,val:val,col:col||'#ff6060',life:1,vy:-.85});}
function addFlash(q,r,col){HITFLASH.push({q:q,r:r,life:1,col:col||'#fff'});}
function shake(i,d){SHAKE.i=i;SHAKE.dur=d||350;}
function tickFX(dt){
  var k=dt/16.67;
  for(var i=PARTS.length-1;i>=0;i--){var p=PARTS[i];p.x+=p.vx*k;p.y+=p.vy*k;p.vy+=p.grav*k;p.vx*=.97;p.vy*=.97;p.life-=p.decay*k;if(p.life<=0)PARTS.splice(i,1);}
  for(var j=DMGNUMS.length-1;j>=0;j--){var d=DMGNUMS[j];d.y+=d.vy*k;d.life-=.018*k;if(d.life<=0)DMGNUMS.splice(j,1);}
  for(var f=HITFLASH.length-1;f>=0;f--){HITFLASH[f].life-=.06*k;if(HITFLASH[f].life<=0)HITFLASH.splice(f,1);}
  if(SHAKE.dur>0){SHAKE.dur-=dt;SHAKE.x=(Math.random()-.5)*SHAKE.i;SHAKE.y=(Math.random()-.5)*SHAKE.i;}else{SHAKE.x=0;SHAKE.y=0;}
}
function drawFX(c,hs){
  for(var f=0;f<HITFLASH.length;f++){var hf=HITFLASH[f],ph=h2p(hf.q,hf.r);c.globalAlpha=hf.life*.65;fillHex(c,ph.x,ph.y,hs-2,hf.col);c.globalAlpha=1;}
  for(var i=0;i<PARTS.length;i++){var p=PARTS[i];c.globalAlpha=Math.max(0,p.life);c.fillStyle=p.col;c.beginPath();c.arc(p.x,p.y,p.size,0,Math.PI*2);c.fill();}
  for(var j=0;j<DMGNUMS.length;j++){
    var d=DMGNUMS[j];c.globalAlpha=Math.max(0,d.life);
    c.font='bold '+Math.round(HS*.68)+'px Courier New';c.textAlign='center';c.textBaseline='middle';
    c.strokeStyle='rgba(0,0,0,.7)';c.lineWidth=2;c.strokeText('-'+d.val,d.x,d.y);
    c.fillStyle=d.col;c.fillText('-'+d.val,d.x,d.y);
  }
  c.globalAlpha=1;
}

// ════════════════════════════════════════════════════════════
// BACKGROUND CANVAS
// ════════════════════════════════════════════════════════════
var bgParts=[],bgTime=0;
function initBgParts(w,h){bgParts=[];for(var i=0;i<45;i++)bgParts.push({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.25,vy:-.08-Math.random()*.2,life:Math.random(),maxLife:.3+Math.random()*.5,size:.5+Math.random()*1.4,col:Math.random()>.6?'#ff4500':Math.random()>.5?'#4fc3f7':'#00cc66'});}
function drawBg(bc,dt){
  var bx=bc.getContext('2d'),w=bc.width,h=bc.height;
  bgTime+=dt*.001;
  bx.clearRect(0,0,w,h);
  // Data streams
  bx.font='8px Courier New';bx.textAlign='center';
  var chars=['0','1','∅','∆','Ψ','Ω','α','β','■','▲'];
  for(var s=0;s<7;s++){
    var sx=(s/7*w+(bgTime*18*(s%2===0?1:-1)))%(w);
    for(var cy=0;cy<h;cy+=16){var a=Math.sin((cy/h+bgTime*.3)*Math.PI)*.05;bx.fillStyle='rgba(0,200,80,'+a+')';bx.fillText(chars[Math.floor((bgTime*2+s+cy)%chars.length)],sx,cy);}
  }
  // Scan line
  var sy=((bgTime*38)%h);
  var sg=bx.createLinearGradient(0,sy-7,0,sy+7);
  sg.addColorStop(0,'rgba(0,200,100,0)');sg.addColorStop(.5,'rgba(0,200,100,.055)');sg.addColorStop(1,'rgba(0,200,100,0)');
  bx.fillStyle=sg;bx.fillRect(0,sy-7,w,14);
  // Particles
  bgParts.forEach(function(p){
    p.x+=p.vx;p.y+=p.vy;p.life+=dt*.001;
    if(p.life>p.maxLife||p.y<-5){p.x=Math.random()*w;p.y=h+5;p.life=0;p.maxLife=.3+Math.random()*.5;}
    var a=Math.sin(p.life/p.maxLife*Math.PI)*.28;
    bx.globalAlpha=a;bx.fillStyle=p.col;bx.beginPath();bx.arc(p.x,p.y,p.size,0,Math.PI*2);bx.fill();
  });
  bx.globalAlpha=1;
  // NERV watermark
  bx.fillStyle='rgba(255,69,0,.035)';bx.font='bold 70px Courier New';bx.textAlign='right';bx.fillText('NERV',w-8,h-8);
}

// ════════════════════════════════════════════════════════════
// MENU BACKGROUND
// ════════════════════════════════════════════════════════════
var menuRunning=false,menuBgParts=[];
function initMenuBg(){
  menuRunning=true;
  var c=document.getElementById('mbg'),p=c.parentElement;
  c.width=p.clientWidth;c.height=p.clientHeight;
  menuBgParts=[];
  for(var i=0;i<70;i++)menuBgParts.push({x:Math.random()*c.width,y:Math.random()*c.height,vx:(Math.random()-.5)*.35,vy:-.12-Math.random()*.28,size:.5+Math.random()*1.4,col:Math.random()>.5?'#ff4500':'#4fc3f7',life:Math.random(),maxLife:.4+Math.random()*.7});
  (function loop(){
    if(!menuRunning)return;
    var c2=document.getElementById('mbg'),cx=c2.getContext('2d'),w=c2.width,hh=c2.height,t=Date.now()*.0005;
    cx.clearRect(0,0,w,hh);
    // Hex grid
    var hs=38;
    for(var hq=-1;hq<w/hs+1;hq++)for(var hr=-1;hr<hh/hs+1;hr++){
      var hx=hq*hs*1.732+(hr%2)*hs*.866,hy=hr*hs*1.5;
      var pulse=Math.sin(t+hq*.3+hr*.4)*.014+.008;
      cx.beginPath();
      for(var pi=0;pi<6;pi++){var a=Math.PI/3*pi-Math.PI/6;pi===0?cx.moveTo(hx+hs*.88*Math.cos(a),hy+hs*.88*Math.sin(a)):cx.lineTo(hx+hs*.88*Math.cos(a),hy+hs*.88*Math.sin(a));}
      cx.closePath();cx.strokeStyle='rgba(255,69,0,'+pulse+')';cx.lineWidth=.5;cx.stroke();
    }
    // Center glow
    var g=cx.createRadialGradient(w/2,hh*.35,15,w/2,hh*.35,180);
    g.addColorStop(0,'rgba(255,69,0,.055)');g.addColorStop(1,'rgba(255,69,0,0)');
    cx.fillStyle=g;cx.fillRect(0,0,w,hh);
    // Particles
    menuBgParts.forEach(function(p){
      p.x+=p.vx;p.y+=p.vy;p.life+=.007;
      if(p.life>p.maxLife||p.y<-10){p.x=Math.random()*w;p.y=hh+5;p.life=0;}
      var a=Math.sin(p.life/p.maxLife*Math.PI)*.45;
      cx.globalAlpha=a;cx.fillStyle=p.col;cx.beginPath();cx.arc(p.x,p.y,p.size,0,Math.PI*2);cx.fill();
    });
    cx.globalAlpha=1;
    // Scan
    var sy=(Date.now()*.035)%hh,sg=cx.createLinearGradient(0,sy-5,0,sy+5);
    sg.addColorStop(0,'rgba(255,69,0,0)');sg.addColorStop(.5,'rgba(255,69,0,.07)');sg.addColorStop(1,'rgba(255,69,0,0)');
    cx.fillStyle=sg;cx.fillRect(0,sy-5,w,10);
    requestAnimationFrame(loop);
  })();
}

// ════════════════════════════════════════════════════════════
// HEX MATH
// ════════════════════════════════════════════════════════════
var SQ3=Math.sqrt(3),HS=26,OX=34,OY=28,COLS=9,ROWS=7;
var canvas=document.getElementById('board');
var ctx=canvas.getContext('2d');
var bgcanvas=document.getElementById('bgcanvas');

function h2p(q,r){return{x:OX+HS*(SQ3*q+SQ3/2*r),y:OY+HS*(1.5*r)};}
function p2h(px,py){var x=(px-OX)/HS,y=(py-OY)/HS;return hRnd(SQ3/3*x-1/3*y,2/3*y);}
function hRnd(q,r){var s=-q-r,rq=Math.round(q),rr=Math.round(r),rs=Math.round(s),dq=Math.abs(rq-q),dr=Math.abs(rr-r),ds=Math.abs(rs-s);if(dq>dr&&dq>ds)rq=-rr-rs;else if(dr>ds)rr=-rq-rs;return{q:rq,r:rr};}
function hd(a,b){return(Math.abs(a.q-b.q)+Math.abs(a.q+a.r-b.q-b.r)+Math.abs(a.r-b.r))/2;}
function heq(a,b){return a.q===b.q&&a.r===b.r;}
function hv(q,r){return q>=0&&q<COLS&&r>=0&&r<ROWS;}
function hNbr(pos){var dirs=[{q:pos.q+1,r:pos.r},{q:pos.q+1,r:pos.r-1},{q:pos.q,r:pos.r-1},{q:pos.q-1,r:pos.r},{q:pos.q-1,r:pos.r+1},{q:pos.q,r:pos.r+1}];return dirs.filter(function(d){return hv(d.q,d.r);});}
function hRange(c,n){var res=[];for(var q=-n;q<=n;q++)for(var r=Math.max(-n,-q-n);r<=Math.min(n,-q+n);r++){if(q===0&&r===0)continue;var hq=c.q+q,hr2=c.r+r;if(hv(hq,hr2))res.push({q:hq,r:hr2});}return res;}

// ════════════════════════════════════════════════════════════
// UNIT & ANGEL DEFINITIONS  (spd added)
// ════════════════════════════════════════════════════════════
var UDEFS={
  E1:{name:'EVA-01',pilot:'Ikari Shinji',maxHp:100,mov:2,atf:4,spd:70,
    wpns:[{name:'Prog. Knife',rng:1,dmg:35,id:'k'},{name:'Pallet Rifle',rng:4,dmg:22,id:'r'}],
    spc:{name:'BERSERKER',desc:'Triplica daño, ignora AT Field.',id:'berserk'},col:'#7b2d8b',dcol:'#3d1645',sym:'E1'},
  E0:{name:'EVA-00',pilot:'Ayanami Rei',maxHp:80,mov:2,atf:6,spd:55,
    wpns:[{name:'Prog. Knife',rng:1,dmg:22,id:'k'},{name:'Canon Positron',rng:7,dmg:55,id:'pc',cd:2}],
    spc:{name:'AT BURST',desc:'Neutraliza AT Field adyacentes (2 turnos).',id:'atburst'},col:'#1a6b9a',dcol:'#0d3550',sym:'E0'},
  E2:{name:'EVA-02',pilot:'Soryu Asuka',maxHp:90,mov:3,atf:3,spd:88,
    wpns:[{name:'Cuchillos Dual',rng:1,dmg:42,id:'dk'},{name:'Rifle Asalto',rng:3,dmg:20,id:'ar'}],
    spc:{name:'BEAST MODE',desc:'Ataca dos veces este turno.',id:'beast'},col:'#c0392b',dcol:'#601918',sym:'E2'},
  TK:{name:'Tanques JSSDF',pilot:'JSSDF',maxHp:45,mov:2,atf:0,spd:38,
    wpns:[{name:'Canon Principal',rng:3,dmg:14,id:'cn'}],
    spc:{name:'VOLLEY FIRE',desc:'+50% DMG para unidades militares.',id:'volley'},col:'#4a6741',dcol:'#253520',sym:'TK'},
  N2:{name:'Mina N2',pilot:'JSSDF',maxHp:1,mov:0,atf:0,spd:0,
    wpns:[{name:'Detonacion N2',rng:3,dmg:80,id:'n2',aoe:3}],spc:null,col:'#8b4513',dcol:'#451f08',sym:'N2'}
};
var ADEFS={
  SACHIEL:{name:'Sachiel',num:'4th Angel',maxHp:160,atf:5,mov:2,spd:58,
    wpns:[{name:'Lanza Brazo',rng:1,dmg:40,id:'al'},{name:'Lanza Arrojada',rng:4,dmg:28,id:'lt'}],
    spc:{name:'NOVA BURST',id:'nova'},col:'#c8a830',dcol:'#604f18',sym:'SA',desc:'Angel humanoide masivo. Explota a <20% HP.'},
  RAMIEL:{name:'Ramiel',num:'6th Angel',maxHp:140,atf:9,mov:0,spd:22,
    wpns:[{name:'Rayo Positronico',rng:8,dmg:65,id:'beam'},{name:'AT Drill',rng:1,dmg:55,id:'drill'}],
    spc:{name:'CARGA DE RAYO',id:'charge'},col:'#4444bb',dcol:'#20205a',sym:'RA',desc:'Angel octaedrico. Carga 1 turno y dispara.'},
  IRAF_A:{name:'Israfel-A',num:'8th Angel',maxHp:90,atf:4,mov:2,spd:64,
    wpns:[{name:'Golpe Gemelo',rng:1,dmg:32,id:'ts'}],spc:null,col:'#9b59b6',dcol:'#4d2c5b',sym:'I-A',desc:'Mitad alfa de Israfel.'},
  IRAF_B:{name:'Israfel-B',num:'8th Angel',maxHp:90,atf:4,mov:2,spd:64,
    wpns:[{name:'Golpe Gemelo',rng:1,dmg:32,id:'ts'}],spc:null,col:'#7d3c98',dcol:'#3d1e4a',sym:'I-B',desc:'Mitad beta de Israfel.'},
  ZERUEL:{name:'Zeruel',num:'14th Angel',maxHp:220,atf:8,mov:2,spd:52,
    wpns:[{name:'Brazos Cinta',rng:3,dmg:50,id:'ra'},{name:'Rayo Ocular',rng:5,dmg:38,id:'eb'}],
    spc:{name:'REGENERACION',id:'regen'},col:'#cc2200',dcol:'#661100',sym:'ZE',desc:'El angel supremo. Regenera 20HP/turno.'}
};

// ════════════════════════════════════════════════════════════
// MISSIONS
// ════════════════════════════════════════════════════════════
var MISSIONS=[
  {name:'FIRST ANGEL',albl:'SACHIEL',isr:false,obj:'Destruye a Sachiel antes de que llegue al Geofront.',
    setup:function(){return[mkU('E1',{q:1,r:2}),mkU('E2',{q:1,r:4}),mkU('TK',{q:0,r:1}),mkU('TK',{q:0,r:5}),mkA('SACHIEL',{q:8,r:3})];},
    win:function(u){return!alive(u,'SACHIEL');},
    lose:function(u){var a=findU(u,'SACHIEL');if(!a||a.hp<=0)return false;if(a.pos.q<=0)return true;return nAlive(u)===0;},
    wm:'Sachiel neutralizado.',lm:'El Angel penetró el Geofront.'},
  {name:'OP. YASHIMA',albl:'RAMIEL',isr:false,obj:'Usa el Canon Positron de EVA-00 (alcance 7) para destruir a Ramiel.',
    setup:function(){return[mkU('E1',{q:0,r:2}),mkU('E0',{q:1,r:4}),mkU('E2',{q:0,r:5}),mkU('N2',{q:2,r:3}),mkA('RAMIEL',{q:6,r:3})];},
    win:function(u){return!alive(u,'RAMIEL');},lose:function(u){return nAlive(u)===0;},
    wm:'Ramiel destruido. Op. Yashima: ÉXITO.',lm:'Todas las unidades NERV destruidas.'},
  {name:'STRIKE SINC.',albl:'ISRAFEL',isr:true,obj:'Destruye AMBAS mitades antes de su próximo turno.',
    setup:function(){return[mkU('E1',{q:1,r:2}),mkU('E2',{q:1,r:5}),mkU('TK',{q:2,r:3}),mkU('TK',{q:2,r:5}),mkA('IRAF_A',{q:7,r:2}),mkA('IRAF_B',{q:7,r:5})];},
    win:function(u){return!alive(u,'IRAF_A')&&!alive(u,'IRAF_B');},lose:function(u){return nAlive(u)===0;},
    wm:'¡Ambas mitades destruidas!',lm:'Israfel se regeneró.'},
  {name:'UMBRAL FINAL',albl:'ZERUEL',isr:false,obj:'Destruye a Zeruel antes del Geofront. Regen 20HP/turno.',
    setup:function(){return[mkU('E1',{q:2,r:2}),mkU('E0',{q:1,r:4}),mkU('E2',{q:2,r:5}),mkU('TK',{q:0,r:1}),mkU('TK',{q:0,r:6}),mkU('N2',{q:3,r:3}),mkA('ZERUEL',{q:7,r:3})];},
    win:function(u){return!alive(u,'ZERUEL');},
    lose:function(u){var a=findU(u,'ZERUEL');if(!a||a.hp<=0)return false;if(a.pos.q<=0)return true;return nAlive(u)===0;},
    wm:'Zeruel destruido. La humanidad sobrevive.',lm:'Tercer Impacto iniciado.'}
];

// ════════════════════════════════════════════════════════════
// UNIT FACTORIES
// ════════════════════════════════════════════════════════════
var uid=0;
function clWpns(w){return w.map(function(x){return{name:x.name,rng:x.rng,dmg:x.dmg,id:x.id,cd:x.cd||0,aoe:x.aoe||0};});}
function mkU(did,pos){
  var d=UDEFS[did];
  return{id:uid++,did:did,name:d.name,pilot:d.pilot,faction:'NERV',type:did==='N2'?'mine':'unit',
    maxHp:d.maxHp,hp:d.maxHp,mov:d.mov,atf:d.atf,spd:d.spd,wpns:clWpns(d.wpns),
    spc:d.spc?{name:d.spc.name,desc:d.spc.desc,id:d.spc.id}:null,
    col:d.col,dcol:d.dcol,sym:d.sym,pos:{q:pos.q,r:pos.r},
    moved:false,attacked:false,spcd:false,cds:{},efx:[],berserk:false,beast:false,beastHit:false,novaDone:false};
}
function mkA(did,pos){
  var d=ADEFS[did];
  return{id:uid++,did:did,name:d.name,faction:'ANGEL',type:'angel',
    maxHp:d.maxHp,hp:d.maxHp,mov:d.mov,atf:d.atf,spd:d.spd,wpns:clWpns(d.wpns),
    spc:d.spc?{name:d.spc.name,id:d.spc.id}:null,
    col:d.col,dcol:d.dcol,sym:d.sym,pos:{q:pos.q,r:pos.r},
    moved:false,attacked:false,efx:[],cds:{},charge:0,novaDone:false};
}
function alive(units,did){return units.some(function(u){return u.did===did&&u.hp>0;});}
function findU(units,did){return units.find(function(u){return u.did===did;})||null;}
function nAlive(units){return units.filter(function(u){return u.faction==='NERV'&&u.hp>0;}).length;}
function uAt(pos){return G.units.find(function(u){return u.hp>0&&heq(u.pos,pos);})||null;}
function byId(id){return G.units.find(function(u){return u.id===id;})||null;}

// ════════════════════════════════════════════════════════════
// CTB — Conditional Turn Battle
// ════════════════════════════════════════════════════════════
var CTB={
  timers:{},
  THRESH:1000,
  init:function(units){
    CTB.timers={};
    units.forEach(function(u){
      // Small random offset so turns don't start perfectly bunched
      CTB.timers[u.id]=u.spd>0?Math.floor(Math.random()*u.spd*2):0;
    });
  },
  // Advance until next unit is ready, return that unit
  advance:function(){
    var alive2=G.units.filter(function(u){return u.hp>0&&u.spd>0;});
    if(!alive2.length)return null;
    var minT=Infinity;
    alive2.forEach(function(u){var t=(CTB.THRESH-(CTB.timers[u.id]||0))/u.spd;if(t<minT)minT=t;});
    alive2.forEach(function(u){CTB.timers[u.id]=(CTB.timers[u.id]||0)+u.spd*minT;});
    var ready=alive2.filter(function(u){return(CTB.timers[u.id]||0)>=CTB.THRESH;});
    ready.sort(function(a,b){var d=(CTB.timers[b.id]||0)-(CTB.timers[a.id]||0);return d!==0?d:a.id-b.id;});
    var next=ready[0];
    CTB.timers[next.id]=(CTB.timers[next.id]||0)-CTB.THRESH;
    return next;
  },
  // Preview next N turns (read-only)
  preview:function(n){
    var alive2=G.units.filter(function(u){return u.hp>0&&u.spd>0;});
    if(!alive2.length)return[];
    var tmp={};alive2.forEach(function(u){tmp[u.id]=CTB.timers[u.id]||0;});
    var order=[],maxIt=n*5;
    while(order.length<n&&maxIt-->0){
      var minT=Infinity;
      alive2.forEach(function(u){if(u.hp>0)tmp[u.id]=(tmp[u.id]||0),minT=Math.min(minT,(CTB.THRESH-tmp[u.id])/u.spd);});
      if(minT===Infinity)break;
      alive2.forEach(function(u){if(u.hp>0)tmp[u.id]+=u.spd*minT;});
      var rdy=alive2.filter(function(u){return u.hp>0&&tmp[u.id]>=CTB.THRESH;});
      rdy.sort(function(a,b){var d=tmp[b.id]-tmp[a.id];return d!==0?d:a.id-b.id;});
      rdy.forEach(function(u){if(order.length<n){tmp[u.id]-=CTB.THRESH;order.push(u.id);}});
    }
    return order;
  }
};

// ════════════════════════════════════════════════════════════
// GAME STATE
// ════════════════════════════════════════════════════════════
var G={mi:0,mis:null,actCount:0,activeId:null,mode:'sel',units:[],sw:null,hl:[],busy:false};
function actU(){return G.activeId!=null?byId(G.activeId):null;}
function isNervTurn(){var u=actU();return u&&u.faction==='NERV'&&u.hp>0&&!G.busy;}
function canMove(u){return u&&u.hp>0&&!u.moved&&isNervTurn()&&G.activeId===u.id&&u.mov>0;}
function canAtk(u){return u&&u.hp>0&&!u.attacked&&isNervTurn()&&G.activeId===u.id;}
function canSpecial(u){return u&&u.spc&&!u.spcd&&isNervTurn()&&G.activeId===u.id;}

// ════════════════════════════════════════════════════════════
// MOVEMENT HELPERS
// ════════════════════════════════════════════════════════════
function getMov(u){
  if(!canMove(u))return[];
  var vis={},key=u.pos.q+','+u.pos.r;vis[key]=true;
  var queue=[{pos:{q:u.pos.q,r:u.pos.r},steps:u.mov}],res=[];
  while(queue.length){
    var cur=queue.shift();if(cur.steps<=0)continue;
    hNbr(cur.pos).forEach(function(n){
      var k=n.q+','+n.r;if(vis[k]||uAt(n))return;
      vis[k]=true;res.push({q:n.q,r:n.r});queue.push({pos:n,steps:cur.steps-1});
    });
  }
  return res;
}
function getAtk(u,w){
  if(!canAtk(u)||!w)return[];
  return G.units.filter(function(t){return t.faction!==u.faction&&t.hp>0&&hd(u.pos,t.pos)<=w.rng;}).map(function(t){return{q:t.pos.q,r:t.pos.r};});
}

// ════════════════════════════════════════════════════════════
// COMBAT
// ════════════════════════════════════════════════════════════
function combat(atk,tgt,wpn){
  var dmg=wpn.dmg,neutr=tgt.efx.some(function(e){return e.t==='atn';});
  var atBlock=neutr?0:Math.max(0,tgt.atf*4);
  if(atk.berserk){atBlock=0;dmg*=3;}
  if(atk.efx.some(function(e){return e.t==='volley';}))dmg=Math.round(dmg*1.5);
  var fd=Math.max(5,Math.round((dmg-atBlock)*(.85+Math.random()*.3)));
  var prev=tgt.hp;tgt.hp=Math.max(0,tgt.hp-fd);
  // Sound
  if(wpn.id==='beam'||wpn.id==='pc')SFX.beam();
  else if(wpn.id==='n2')SFX.explosion();
  else if(fd>50)SFX.bigHit();
  else atk.faction==='ANGEL'?SFX.angelAtk():SFX.attack();
  if(tgt.hp<=0&&prev>0)setTimeout(function(){SFX.death();},120);
  else SFX.hit();
  // Particles
  var tp=h2p(tgt.pos.q,tgt.pos.r);
  if(wpn.id==='beam'||wpn.id==='pc'){addP(tp.x,tp.y,22,'beam');shake(6,380);}
  else if(wpn.id==='n2'){addP(tp.x,tp.y,38,'explosion');shake(12,600);}
  else if(fd>50){addP(tp.x,tp.y,18,'explosion');shake(7,320);}
  else{addP(tp.x,tp.y,10,'hit');shake(3,180);}
  addFlash(tgt.pos.q,tgt.pos.r,tgt.faction==='ANGEL'?'#ffaa00':'#4488ff');
  addDmg(tp.x,tp.y,fd,'#ff4444');
  var msg=atk.name+' › '+tgt.name+' ['+wpn.name+']: '+fd+' DMG';
  if(atBlock>0&&!atk.berserk)msg+=' (AT bloqueo '+atBlock+')';
  addLog(msg,'lc');
  if(tgt.hp<=0)addLog('>> '+tgt.name+' DESTRUIDO!','ls');
  // Sachiel nova
  if(tgt.faction==='ANGEL'&&!tgt.novaDone&&tgt.hp>0&&tgt.did==='SACHIEL'&&tgt.hp/tgt.maxHp<.2){
    tgt.novaDone=true;SFX.nova();
    addLog('!! SACHIEL NOVA BURST — explosión AoE!','la');
    var blast=hRange(tgt.pos,2);blast.push({q:tgt.pos.q,r:tgt.pos.r});
    blast.forEach(function(bh){
      var bt=uAt(bh);if(!bt||bt.faction!=='NERV'||bt.hp<=0)return;
      var bd=Math.max(5,50-bt.atf*3);bt.hp=Math.max(0,bt.hp-bd);
      var bp=h2p(bt.pos.q,bt.pos.r);addP(bp.x,bp.y,12,'explosion');addFlash(bt.pos.q,bt.pos.r,'#ff8800');addDmg(bp.x,bp.y,bd,'#ff8800');
      addLog('  → '+bt.name+' blast: '+bd+' DMG','lc');if(bt.hp<=0)addLog('>> '+bt.name+' DESTRUIDO!','ls');
    });
    addP(tp.x,tp.y,55,'explosion');shake(13,700);
  }
  return fd;
}

// ════════════════════════════════════════════════════════════
// ANGEL AI (per unit)
// ════════════════════════════════════════════════════════════
function runAngelUnit(ang){
  // Zeruel regen
  if(ang.did==='ZERUEL'){
    ang.hp=Math.min(ang.maxHp,ang.hp+20);SFX.regen();
    var rp=h2p(ang.pos.q,ang.pos.r);addP(rp.x,rp.y,10,'heal');
    addLog('Zeruel se regenera +20HP → '+ang.hp+'/'+ang.maxHp,'la');
  }
  // Ramiel charge/fire
  if(ang.did==='RAMIEL'){
    ang.charge=(ang.charge||0)+1;
    if(ang.charge>=2){
      ang.charge=0;
      addLog('!! RAMIEL DISPARA RAYO POSITRÓNICO!','la');SFX.beam();
      var nerv2=G.units.filter(function(u){return u.faction==='NERV'&&u.hp>0;});
      if(nerv2.length){
        var cl=nerv2.reduce(function(a,b){return hd(ang.pos,a.pos)<hd(ang.pos,b.pos)?a:b;});
        if(cl&&hd(ang.pos,cl.pos)<=8){
          var bd=Math.round(65*(.9+Math.random()*.2));cl.hp=Math.max(0,cl.hp-bd);
          var cp=h2p(cl.pos.q,cl.pos.r);addP(cp.x,cp.y,28,'beam');addFlash(cl.pos.q,cl.pos.r,'#8888ff');addDmg(cp.x,cp.y,bd,'#8888ff');shake(9,480);
          addLog('  → '+cl.name+' rayo: '+bd+' DMG (ignora AT Field)','lc');
          if(cl.hp<=0){addLog('>> '+cl.name+' DESTRUIDO!','ls');SFX.death();}
        }
      }
    }else{
      addLog('Ramiel carga rayo... (dispara el próximo turno)','la');
      var nerv3=G.units.filter(function(u){return u.faction==='NERV'&&u.hp>0;});
      nerv3.forEach(function(n){if(hd(ang.pos,n.pos)<=1){addLog('Ramiel usa AT Drill!','la');combat(ang,n,ang.wpns[1]);}});
    }
    return;
  }
  // Israfel regen check (at start of Israfel's turn)
  if(ang.did==='IRAF_A'||ang.did==='IRAF_B'){checkIsrafl();}
  if(ang.hp<=0)return;
  // Move
  var nervA=G.units.filter(function(u){return u.faction==='NERV'&&u.hp>0;});
  if(!nervA.length)return;
  var tgt2=nervA.reduce(function(a,b){return hd(ang.pos,a.pos)<hd(ang.pos,b.pos)?a:b;});
  if(ang.mov>0){
    var vis2={},key2=ang.pos.q+','+ang.pos.r;vis2[key2]=true;
    var q2=[{pos:{q:ang.pos.q,r:ang.pos.r},steps:ang.mov}],reach=[];
    while(q2.length){
      var cur=q2.shift();if(cur.steps<=0)continue;
      hNbr(cur.pos).forEach(function(n){var k=n.q+','+n.r;if(vis2[k]||uAt(n))return;vis2[k]=true;if(!heq(n,ang.pos))reach.push(n);q2.push({pos:n,steps:cur.steps-1});});
    }
    var best=ang.pos,bestD=hd(ang.pos,tgt2.pos);
    reach.forEach(function(n){var d=hd(n,tgt2.pos);if(d<bestD){bestD=d;best=n;}});
    if(!heq(best,ang.pos)){ang.pos={q:best.q,r:best.r};addLog(ang.name+' avanza','la');}
  }
  // Attack
  var atked=false;
  for(var wi=0;wi<ang.wpns.length;wi++){
    var w=ang.wpns[wi];
    var inR=G.units.filter(function(u){return u.faction==='NERV'&&u.hp>0&&hd(ang.pos,u.pos)<=w.rng;});
    if(inR.length){
      inR.sort(function(a,b){return a.hp-b.hp;});
      addLog(ang.name+' ataca con '+w.name+'!','la');combat(ang,inR[0],w);atked=true;break;
    }
  }
  if(!atked)addLog(ang.name+' reposicionando...','la');
}

// ════════════════════════════════════════════════════════════
// ISRAFEL CHECK
// ════════════════════════════════════════════════════════════
function checkIsrafl(){
  if(!G.mis||!G.mis.isr)return;
  var a=findU(G.units,'IRAF_A'),b=findU(G.units,'IRAF_B');
  if(!a||!b)return;
  if(a.hp<=0&&b.hp>0){a.hp=a.maxHp;SFX.regen();addLog('!! Israfel-A SE REGENERA — destruye ambas antes de su turno!','la');}
  else if(b.hp<=0&&a.hp>0){b.hp=b.maxHp;SFX.regen();addLog('!! Israfel-B SE REGENERA — destruye ambas antes de su turno!','la');}
}

// ════════════════════════════════════════════════════════════
// TURN MANAGEMENT — CTB
// ════════════════════════════════════════════════════════════
function startUnitTurn(u){
  G.activeId=u.id;u.moved=false;u.attacked=false;u.berserk=false;u.beast=false;u.beastHit=false;
  // Tick effects
  var newEfx=[];
  u.efx.forEach(function(e){if(e.turns!==undefined){e.turns--;if(e.turns>0)newEfx.push(e);}else newEfx.push(e);});
  u.efx=newEfx;
  // Tick cooldowns
  if(u.faction==='NERV'){var nc={};for(var k in u.cds){if(u.cds[k]>0)nc[k]=u.cds[k]-1;}u.cds=nc;}
  G.actCount++;
  document.getElementById('tbt').textContent=G.actCount;
  var fb=document.getElementById('tbf');
  if(u.faction==='NERV'){
    fb.textContent='NERV';fb.className='t-phase t-nerv';
    document.getElementById('tbactive').textContent=u.name;
    addLog('▶ TURNO: '+u.name+' [SPD:'+u.spd+']','ls');
    SFX.newTurn();
    // Auto-show move range
    G.sw=u.wpns[0];
    if(!u.moved&&u.mov>0){
      G.mode='mov';
      var mvH=getMov(u);
      G.hl=mvH.map(function(h){return{q:h.q,r:h.r,ht:'mv'};});
      G.hl.push({q:u.pos.q,r:u.pos.r,ht:'sel'});
    }else{
      G.mode='sel';G.hl=[{q:u.pos.q,r:u.pos.r,ht:'sel'}];
    }
    updateUI();render();
  }else{
    fb.textContent='ANGEL';fb.className='t-phase t-angel';
    document.getElementById('tbactive').textContent=u.name;
    addLog('▶ TURNO ANGEL: '+u.name,'la');
    SFX.angelTurn();
    G.mode='sel';G.hl=[];G.busy=true;
    updateUI();render();
    setTimeout(function(){
      runAngelUnit(u);
      G.busy=false;
      if(!checkCond())nextTurn();
    },700);
  }
}

function nextTurn(){
  if(checkCond())return;
  var next=CTB.advance();
  if(next)startUnitTurn(next);
}

function endUnitTurn(){
  if(!isNervTurn())return;
  SFX.turn();
  if(!checkCond())nextTurn();
}

function checkCond(){
  if(G.mis.win(G.units)){showGO(true,G.mis.wm);return true;}
  if(G.mis.lose(G.units)){showGO(false,G.mis.lm);return true;}
  return false;
}

// ════════════════════════════════════════════════════════════
// PLAYER ACTIONS
// ════════════════════════════════════════════════════════════
function doMove(){
  var u=actU();if(!canMove(u))return;
  SFX.click();G.mode='mov';
  var mvH=getMov(u);G.hl=mvH.map(function(h){return{q:h.q,r:h.r,ht:'mv'};});
  G.hl.push({q:u.pos.q,r:u.pos.r,ht:'sel'});updateUI();render();
}
function doAtk(){
  var u=actU();if(!canAtk(u))return;
  SFX.click();G.mode='atk';if(!G.sw)G.sw=u.wpns[0];
  var atH=getAtk(u,G.sw);G.hl=atH.map(function(h){return{q:h.q,r:h.r,ht:'at'};});
  G.hl.push({q:u.pos.q,r:u.pos.r,ht:'sel'});
  if(!atH.length)addLog('Sin objetivos al alcance de '+G.sw.name,'lm');
  updateUI();render();
}
function doSpecial(){
  var u=actU();if(!canSpecial(u))return;
  var sp=u.spc;
  if(sp.id==='berserk'){u.berserk=true;u.spcd=true;SFX.berserk();addLog('!! '+u.name+' MODO BERSERKER!','ls');}
  else if(sp.id==='atburst'){
    SFX.special();var hit=false;
    hNbr(u.pos).forEach(function(n){var t=uAt(n);if(t&&t.faction==='ANGEL'){t.efx.push({t:'atn',turns:2});var ap=h2p(t.pos.q,t.pos.r);addP(ap.x,ap.y,14,'move','#4fc3f7');addLog('AT Field de '+t.name+' NEUTRALIZADO','ls');hit=true;}});
    if(!hit)addLog('Sin ángeles adyacentes','lm');u.spcd=true;
  }
  else if(sp.id==='beast'){u.beast=true;u.spcd=true;SFX.beast();addLog('!! '+u.name+' BEAST MODE!','ls');}
  else if(sp.id==='volley'){
    u.spcd=true;SFX.special();addLog('VOLLEY FIRE! +50% DMG','ls');
    G.units.forEach(function(uu){if(uu.faction==='NERV'&&uu.type!=='unit'&&uu.hp>0&&uu.did!=='N2')uu.efx.push({t:'volley',turns:1});});
  }
  G.mode='sel';G.hl=[{q:u.pos.q,r:u.pos.r,ht:'sel'}];updateUI();render();
}
function selWpn(uid2,wi){
  var u=byId(uid2);if(!u)return;SFX.click();G.sw=u.wpns[wi];
  if(G.mode==='atk'){var atH=getAtk(u,G.sw);G.hl=atH.map(function(h){return{q:h.q,r:h.r,ht:'at'};});G.hl.push({q:u.pos.q,r:u.pos.r,ht:'sel'});render();}
  updateUI();
}

// ════════════════════════════════════════════════════════════
// ARC BUTTONS
// ════════════════════════════════════════════════════════════
var HOVER_BTN=-1;
// 0=MOVER(up), 1=ATACAR(right), 2=FIN(down), 3=ESPECIAL(left)
var BTN_DEFS=[
  {label:'MOVER', icon:'↑', angle:-Math.PI/2, col:'#00cc66', activeFn:doMove, checkFn:function(){return canMove(actU());}},
  {label:'ATACAR', icon:'⚔', angle:0, col:'#ff6060', activeFn:doAtk, checkFn:function(){return canAtk(actU());}},
  {label:'FIN', icon:'■', angle:Math.PI/2, col:'#ff4500', activeFn:endUnitTurn, checkFn:function(){return isNervTurn();}},
  {label:'ESP.', icon:'★', angle:Math.PI, col:'#ffaa00', activeFn:doSpecial, checkFn:function(){return canSpecial(actU());}}
];
var BTN_INNER=30,BTN_OUTER=76,BTN_GAP=0.09;

function getBtnCenter(){return{cx:canvas.width-92,cy:canvas.height-92};}

function drawBtns(){
  if(!isNervTurn())return;
  var u=actU();if(!u)return;
  var bc=getBtnCenter(),cx=bc.cx,cy=bc.cy;

  // Outer ring glow
  ctx.save();
  ctx.beginPath();ctx.arc(cx,cy,BTN_OUTER+6,0,Math.PI*2);
  ctx.strokeStyle='rgba(255,180,0,0.08)';ctx.lineWidth=12;ctx.stroke();
  ctx.restore();

  BTN_DEFS.forEach(function(btn,i){
    var isMode=(i===0&&G.mode==='mov')||(i===1&&G.mode==='atk');
    var disabled=!btn.checkFn();
    var hovered=HOVER_BTN===i;
    var sa=btn.angle-Math.PI/4+BTN_GAP,ea=btn.angle+Math.PI/4-BTN_GAP;

    // Arc path
    ctx.beginPath();
    ctx.arc(cx,cy,BTN_OUTER,sa,ea);
    ctx.arc(cx,cy,BTN_INNER,ea,sa,true);
    ctx.closePath();

    // Fill
    var alpha=disabled?0.15:isMode?0.88:hovered?0.72:0.45;
    ctx.fillStyle=btn.col+(Math.round(alpha*255).toString(16).padStart(2,'0'));
    ctx.fill();

    // Border
    ctx.strokeStyle=btn.col+(disabled?'33':isMode?'ff':hovered?'cc':'77');
    ctx.lineWidth=isMode?2.5:hovered?2:1;
    ctx.stroke();

    // Glow for active mode
    if(isMode||hovered){
      ctx.save();
      ctx.shadowBlur=isMode?20:12;
      ctx.shadowColor=btn.col;
      ctx.beginPath();
      ctx.arc(cx,cy,BTN_OUTER,sa,ea);
      ctx.arc(cx,cy,BTN_INNER,ea,sa,true);
      ctx.closePath();
      ctx.strokeStyle=btn.col+'99';
      ctx.lineWidth=2;
      ctx.stroke();
      ctx.restore();
    }

    // Inner light edge
    ctx.beginPath();ctx.arc(cx,cy,BTN_INNER+1.5,sa,ea);
    ctx.strokeStyle='rgba(255,255,255,0.12)';ctx.lineWidth=1.5;ctx.stroke();

    // Label + icon
    var mr=(BTN_INNER+BTN_OUTER)/2;
    var lx=cx+Math.cos(btn.angle)*mr,ly=cy+Math.sin(btn.angle)*mr;
    ctx.save();
    ctx.translate(lx,ly);
    // Icon
    ctx.font=(HOVER_BTN===i?'bold 13px':'11px')+' Courier New';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=disabled?'#444':isMode?'#fff':hovered?'#fff':'#cccccc';
    ctx.fillText(btn.icon,0,-7);
    // Label
    ctx.font='bold 7px Courier New';
    ctx.fillStyle=disabled?'#333':isMode?btn.col:hovered?btn.col:'#aaaaaa';
    ctx.fillText(btn.label,0,5);
    ctx.restore();
  });

  // Center hub
  ctx.beginPath();ctx.arc(cx,cy,BTN_INNER-1,0,Math.PI*2);
  ctx.fillStyle='rgba(4,4,14,0.92)';ctx.fill();
  ctx.strokeStyle='rgba(255,180,0,0.3)';ctx.lineWidth=1;ctx.stroke();

  // Unit symbol in center
  ctx.font='bold 11px Courier New';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=u.col;ctx.fillText(u.sym,cx,cy-5);
  ctx.font='7px Courier New';ctx.fillStyle='#666';
  ctx.fillText('SPD:'+u.spd,cx,cy+6);

  // Separator lines
  for(var i=0;i<4;i++){
    var sa2=i*Math.PI/2-Math.PI/4+BTN_GAP/2;
    ctx.beginPath();
    ctx.moveTo(cx+Math.cos(sa2)*BTN_INNER,cy+Math.sin(sa2)*BTN_INNER);
    ctx.lineTo(cx+Math.cos(sa2)*BTN_OUTER,cy+Math.sin(sa2)*BTN_OUTER);
    ctx.strokeStyle='rgba(0,0,0,0.5)';ctx.lineWidth=1.5;ctx.stroke();
  }
}

function hoverBtn(px,py){
  if(!isNervTurn()){HOVER_BTN=-1;return;}
  var bc=getBtnCenter(),dx=px-bc.cx,dy=py-bc.cy;
  var dist=Math.sqrt(dx*dx+dy*dy);
  if(dist<BTN_INNER||dist>BTN_OUTER){HOVER_BTN=-1;return;}
  var angle=Math.atan2(dy,dx);
  var prev=HOVER_BTN;
  HOVER_BTN=-1;
  BTN_DEFS.forEach(function(btn,i){
    var diff=angle-btn.angle;
    while(diff>Math.PI)diff-=Math.PI*2;
    while(diff<-Math.PI)diff+=Math.PI*2;
    if(Math.abs(diff)<=Math.PI/4+BTN_GAP)HOVER_BTN=i;
  });
  if(HOVER_BTN!==prev)render();
}

function clickBtn(px,py){
  var bc=getBtnCenter(),dx=px-bc.cx,dy=py-bc.cy;
  var dist=Math.sqrt(dx*dx+dy*dy);
  if(dist<BTN_INNER||dist>BTN_OUTER)return false;
  var angle=Math.atan2(dy,dx);
  for(var i=0;i<BTN_DEFS.length;i++){
    var btn=BTN_DEFS[i];
    var diff=angle-btn.angle;
    while(diff>Math.PI)diff-=Math.PI*2;
    while(diff<-Math.PI)diff+=Math.PI*2;
    if(Math.abs(diff)<=Math.PI/4+BTN_GAP){
      if(btn.checkFn()){btn.activeFn();}
      return true;
    }
  }
  return false;
}

// ════════════════════════════════════════════════════════════
// CANVAS EVENTS
// ════════════════════════════════════════════════════════════
canvas.addEventListener('mousemove',function(e){
  var rect=canvas.getBoundingClientRect();
  var sx=canvas.width/rect.width,sy=canvas.height/rect.height;
  hoverBtn((e.clientX-rect.left)*sx-SHAKE.x,(e.clientY-rect.top)*sy-SHAKE.y);
});
canvas.addEventListener('mouseleave',function(){HOVER_BTN=-1;render();});
canvas.addEventListener('click',function(e){
  if(G.busy)return;
  var rect=canvas.getBoundingClientRect();
  var sx=canvas.width/rect.width,sy=canvas.height/rect.height;
  var px=(e.clientX-rect.left)*sx-SHAKE.x,py=(e.clientY-rect.top)*sy-SHAKE.y;
  // Check arc buttons first
  if(clickBtn(px,py))return;
  var hex=p2h(px,py);if(!hv(hex.q,hex.r))return;
  var u=actU();

  if(G.mode==='mov'){
    if(!u)return;
    var inMov=G.hl.some(function(h){return heq(h,hex)&&h.ht==='mv';});
    if(inMov){
      SFX.move();
      var op=h2p(u.pos.q,u.pos.r);addP(op.x,op.y,7,'move');
      u.pos={q:hex.q,r:hex.r};u.moved=true;
      var np=h2p(hex.q,hex.r);addP(np.x,np.y,5,'move');
      addLog(u.name+' se mueve a ('+hex.q+','+hex.r+')','lm');
      // Auto-switch to attack mode after moving
      if(canAtk(u)&&G.sw){
        var atH=getAtk(u,G.sw);
        G.hl=atH.map(function(h){return{q:h.q,r:h.r,ht:'at'};});
        G.hl.push({q:hex.q,r:hex.r,ht:'sel'});G.mode='atk';
        if(!atH.length)addLog('Sin objetivos en rango — elige otra acción','lm');
      }else{G.hl=[{q:hex.q,r:hex.r,ht:'sel'}];G.mode='sel';}
      updateUI();render();
    }else{
      // Click on non-move hex → show info
      var cu=uAt(hex);
      if(cu&&cu.faction==='ANGEL')addLog(cu.name+' | HP:'+cu.hp+'/'+cu.maxHp+' | AT:'+cu.atf,'la');
      G.mode='sel';G.hl=[{q:u.pos.q,r:u.pos.r,ht:'sel'}];updateUI();render();
    }
  }else if(G.mode==='atk'){
    if(!u)return;
    var tgt=uAt(hex);
    if(tgt&&tgt.faction!==u.faction&&tgt.hp>0){
      var w=G.sw||u.wpns[0];
      var dist=hd(u.pos,tgt.pos);
      if(dist>w.rng){
        var bw=u.wpns.find(function(wp){return dist<=wp.rng&&!(u.cds[wp.id]>0);})||null;
        if(!bw){addLog('Fuera de alcance (dist:'+dist+') — acércate o cambia arma','lm');return;}
        w=bw;G.sw=w;addLog('Auto: '+w.name+' (rng '+w.rng+')','lm');
      }
      if(u.cds[w.id]>0){addLog(w.name+' en recarga ('+u.cds[w.id]+')','ls');return;}
      if(w.aoe){
        SFX.explosion();
        addLog(u.name+' detona '+w.name+'!','lc');
        var bArea=hRange(hex,w.aoe);bArea.push({q:hex.q,r:hex.r});
        bArea.forEach(function(bh){
          var bt=uAt(bh);if(!bt||bt.hp<=0)return;
          var sc=Math.max(.3,1-hd(hex,bh)*.2);
          combat(u,bt,{name:w.name,id:w.id,dmg:Math.round(w.dmg*sc),rng:w.rng});
          var bp=h2p(bh.q,bh.r);addP(bp.x,bp.y,10,'explosion');
        });
        shake(14,750);u.hp=0;addLog(u.name+' destruido en la detonación!','ls');
        G.activeId=null;G.mode='sel';G.hl=[];
        if(!checkCond()){updateUI();render();setTimeout(function(){nextTurn();},800);}
        return;
      }
      combat(u,tgt,w);
      if(u.beast&&!u.beastHit&&tgt.hp>0){
        u.beastHit=true;
        setTimeout(function(){
          addLog(u.name+' segundo golpe (BEAST MODE)!','lc');SFX.beast();
          combat(u,tgt,w);u.attacked=true;if(w.cd)u.cds[w.id]=w.cd;
          G.mode='sel';G.hl=[{q:u.pos.q,r:u.pos.r,ht:'sel'}];
          if(!checkCond()){updateUI();render();}
        },380);
        return;
      }
      u.attacked=true;if(w.cd)u.cds[w.id]=w.cd;
      G.mode='sel';G.hl=[{q:u.pos.q,r:u.pos.r,ht:'sel'}];
      if(!checkCond()){updateUI();render();}
    }else{
      G.mode='sel';G.hl=[{q:u.pos.q,r:u.pos.r,ht:'sel'}];updateUI();render();
    }
  }else{
    // sel mode — show info
    var cu2=uAt(hex);
    if(cu2){
      if(cu2.faction==='NERV'&&G.activeId===cu2.id){
        addLog(cu2.name+' | HP:'+cu2.hp+' | MOV:'+(canMove(cu2)?'Sí':'No')+' ATK:'+(canAtk(cu2)?'Sí':'No'),'lm');
      }else if(cu2.faction==='ANGEL'){
        addLog(cu2.name+' | HP:'+cu2.hp+'/'+cu2.maxHp+' | AT:'+cu2.atf,'la');
      }
    }
  }
});

// ════════════════════════════════════════════════════════════
// 3D RENDERING
// ════════════════════════════════════════════════════════════
function hexPts(cx,cy,sz){var pts=[];for(var i=0;i<6;i++){var a=Math.PI/180*(60*i-30);pts.push([cx+sz*Math.cos(a),cy+sz*Math.sin(a)]);}return pts;}
function fillHex(c,cx,cy,sz,fill){var pts=hexPts(cx,cy,sz);c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();c.fillStyle=fill;c.fill();}
function darken(col,f){if(col&&col[0]==='#'&&col.length===7){return'rgb('+[1,3,5].map(function(i){return Math.round(parseInt(col.slice(i,i+2),16)*f);}).join(',')+')';}return'#000';}
function lighten(col,f){if(col&&col[0]==='#'&&col.length===7){return'rgb('+[1,3,5].map(function(i){return Math.min(255,Math.round(parseInt(col.slice(i,i+2),16)+(255-parseInt(col.slice(i,i+2),16))*f));}).join(',')+')';}return'#fff';}

function hex3D(cx,cy,sz,fill,stroke,lw,glowCol){
  var DPT=4,DX=1,DY=DPT;
  var pts=hexPts(cx,cy,sz),ptsD=hexPts(cx+DX,cy+DY,sz);
  if(fill&&fill[0]==='#'){
    [[2,.32],[3,.26],[4,.30]].forEach(function(s,si){
      var idx=s[0],jdx=(idx+1)%6;
      ctx.beginPath();ctx.moveTo(pts[idx][0],pts[idx][1]);ctx.lineTo(pts[jdx][0],pts[jdx][1]);ctx.lineTo(ptsD[jdx][0],ptsD[jdx][1]);ctx.lineTo(ptsD[idx][0],ptsD[idx][1]);ctx.closePath();
      ctx.fillStyle=darken(fill,s[1]);ctx.fill();
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=(lw||.5)*.55;ctx.stroke();}
    });
  }
  ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(var pi=1;pi<pts.length;pi++)ctx.lineTo(pts[pi][0],pts[pi][1]);ctx.closePath();
  if(fill){
    if(fill[0]==='#'){
      var g=ctx.createRadialGradient(cx,cy-sz*.22,0,cx,cy,sz);
      g.addColorStop(0,lighten(fill,.16));g.addColorStop(.7,fill);g.addColorStop(1,darken(fill,.82));
      ctx.fillStyle=g;
    }else ctx.fillStyle=fill;
    ctx.fill();
  }
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||.5;ctx.stroke();}
  if(fill&&fill[0]==='#'){ctx.beginPath();ctx.moveTo(pts[5][0],pts[5][1]);ctx.lineTo(pts[0][0],pts[0][1]);ctx.lineTo(pts[1][0],pts[1][1]);ctx.strokeStyle='rgba(255,255,255,.1)';ctx.lineWidth=1;ctx.stroke();}
  if(glowCol){ctx.save();ctx.shadowBlur=14;ctx.shadowColor=glowCol;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(var gi=1;gi<pts.length;gi++)ctx.lineTo(pts[gi][0],pts[gi][1]);ctx.closePath();ctx.strokeStyle=glowCol;ctx.lineWidth=1.5;ctx.stroke();ctx.restore();}
}

// ════════════════════════════════════════════════════════════
// TURN ORDER STRIP (drawn on canvas top)
// ════════════════════════════════════════════════════════════
function drawTurnOrder(){
  var order=CTB.preview(9);
  if(!order.length)return;
  var startX=12,cy2=16,hr=10,pad=24;
  // Background strip
  ctx.fillStyle='rgba(0,0,0,0.55)';
  ctx.fillRect(0,0,startX+order.length*pad+10,cy2*2+2);
  ctx.strokeStyle='rgba(255,69,0,0.18)';ctx.lineWidth=.5;ctx.strokeRect(0,0,startX+order.length*pad+10,cy2*2+2);

  ctx.font='6px Courier New';ctx.fillStyle='rgba(255,69,0,0.4)';ctx.textAlign='left';ctx.fillText('QUEUE',3,10);

  order.forEach(function(uid2,i){
    var u=byId(uid2);if(!u)return;
    var x=startX+i*pad;
    var isActive=uid2===G.activeId;
    // Mini hex
    ctx.beginPath();
    for(var p=0;p<6;p++){var a=Math.PI/3*p-Math.PI/6;var px=x+hr*Math.cos(a),py=cy2+hr*Math.sin(a);p===0?ctx.moveTo(px,py):ctx.lineTo(px,py);}
    ctx.closePath();
    ctx.fillStyle=u.hp>0?u.col+(isActive?'ff':'88'):'#222';ctx.fill();
    ctx.strokeStyle=isActive?'#ffdd00ff':u.col+'44';ctx.lineWidth=isActive?2:.5;ctx.stroke();
    // Symbol
    ctx.font='bold 6px Courier New';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=u.hp>0?'#fff':'#444';ctx.fillText(u.sym.slice(0,2),x,cy2);
    // Active arrow
    if(isActive){ctx.fillStyle='#ffdd00';ctx.font='8px Courier New';ctx.fillText('▼',x,cy2+hr+5);}
    // Faction dot
    ctx.beginPath();ctx.arc(x,cy2-hr-2,2,0,Math.PI*2);ctx.fillStyle=u.faction==='ANGEL'?'#cc8822':'#4fc3f7';ctx.fill();
  });
}

// ════════════════════════════════════════════════════════════
// MAIN RENDER
// ════════════════════════════════════════════════════════════
var animTime=0;
function render(){
  var w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  ctx.save();ctx.translate(SHAKE.x,SHAKE.y);

  // Background fill
  ctx.fillStyle='#030308';ctx.fillRect(-10,-10,w+20,h+20);
  var g1=ctx.createRadialGradient(w*.85,h*.5,0,w*.85,h*.5,w*.5);
  g1.addColorStop(0,'rgba(255,69,0,.035)');g1.addColorStop(1,'transparent');
  ctx.fillStyle=g1;ctx.fillRect(0,0,w,h);
  var g2=ctx.createRadialGradient(0,h*.5,0,0,h*.5,w*.4);
  g2.addColorStop(0,'rgba(0,180,100,.03)');g2.addColorStop(1,'transparent');
  ctx.fillStyle=g2;ctx.fillRect(0,0,w,h);

  // 3D Grid
  for(var r=0;r<ROWS;r++)for(var q=0;q<COLS;q++){
    var p=h2p(q,r),isGeo=q<=1;
    hex3D(p.x,p.y,HS-1.5,isGeo?'#071008':'#0d0d1e',isGeo?'#0c2810':'#16163a',.5);
  }

  // Highlights (pulsing)
  G.hl.forEach(function(hx){
    var ph=h2p(hx.q,hx.r);
    if(hx.ht==='mv'){var pl=.5+.5*Math.sin(animTime*3);ctx.globalAlpha=.45+pl*.3;hex3D(ph.x,ph.y,HS-1,'#00cc6622','#00cc66bb',2,'#00cc6633');ctx.globalAlpha=1;}
    else if(hx.ht==='at'){var pl2=.5+.5*Math.sin(animTime*4+1);ctx.globalAlpha=.5+pl2*.3;hex3D(ph.x,ph.y,HS-1,'#ff606622','#ff6066cc',2.5,'#ff606644');ctx.globalAlpha=1;}
    else if(hx.ht==='sel'){var pl3=.5+.5*Math.sin(animTime*2.5);ctx.globalAlpha=.45+pl3*.35;hex3D(ph.x,ph.y,HS-1,'#ffaa0018','#ffaa00cc',2.5,'#ffaa0044');ctx.globalAlpha=1;}
  });

  // Dead ghosts
  G.units.forEach(function(u){if(u.hp<=0){var pu=h2p(u.pos.q,u.pos.r);ctx.globalAlpha=.08;hex3D(pu.x,pu.y,HS-3,u.dcol,'#222',.5);ctx.globalAlpha=1;}});

  // Alive units
  G.units.forEach(function(u){if(u.hp>0)drawUnit(u);});

  // Geofront label
  ctx.font=Math.round(HS*.32)+'px Courier New';ctx.fillStyle='#00cc6614';ctx.textAlign='center';
  ctx.fillText('GEOFRONT',h2p(0,Math.floor(ROWS/2)).x,h-8);

  // FX layer
  drawFX(ctx,HS);

  // Action arc buttons
  drawBtns();

  // Turn order strip
  drawTurnOrder();

  ctx.restore();
}

function drawUnit(u){
  var p=h2p(u.pos.q,u.pos.r),r=HS-5,t=animTime;
  var isActive=u.id===G.activeId;

  // AT Field ring
  if(u.atf>0){
    var neutr=u.efx.some(function(e){return e.t==='atn';});
    if(!neutr){
      var atPulse=.5+.5*Math.sin(t*1.5+u.id*.7);
      ctx.beginPath();ctx.arc(p.x,p.y,r+6+atPulse*2,0,Math.PI*2);
      ctx.strokeStyle=(u.faction==='NERV'?'#4fc3f7':'#ff8800')+(Math.round((0x15+atPulse*0x25)).toString(16).padStart(2,'0'));
      ctx.lineWidth=1.5+atPulse*.5;ctx.stroke();
    }else{ctx.beginPath();ctx.arc(p.x,p.y,r+5,0,Math.PI*2);ctx.strokeStyle='#44444455';ctx.lineWidth=1;ctx.stroke();}
  }

  // Active unit highlight ring
  if(isActive){
    var aPulse=.5+.5*Math.sin(t*4);
    ctx.beginPath();ctx.arc(p.x,p.y,r+9+aPulse*3,0,Math.PI*2);
    ctx.strokeStyle='rgba(255,221,0,'+(0.3+aPulse*.4)+')';ctx.lineWidth=2+aPulse;ctx.stroke();
  }

  ctx.save();ctx.shadowBlur=isActive?24:8;ctx.shadowColor=isActive?'#ffdd0077':u.col+'55';
  hex3D(p.x,p.y,r,u.hp>0?(u.moved&&u.attacked?'#191924':u.col):u.dcol,
    isActive?'#ffdd00':u.faction==='ANGEL'?'#cc880055':'#ffffff22',isActive?2.5:.8);
  ctx.restore();

  // Berserk/Beast ring
  if(u.berserk||u.beast){var bP=.5+.5*Math.sin(t*5);ctx.beginPath();ctx.arc(p.x,p.y,r+3+bP*2,0,Math.PI*2);ctx.strokeStyle=(u.berserk?'#ff4400':'#ff6600')+'bb';ctx.lineWidth=2+bP;ctx.stroke();}

  // Symbol
  var fs=Math.max(7,Math.round(HS*.36));
  ctx.font='bold '+fs+'px Courier New';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.strokeStyle='rgba(0,0,0,.65)';ctx.lineWidth=2;ctx.strokeText(u.sym,p.x,p.y);
  ctx.fillStyle=u.moved&&u.attacked?'#446':u.faction==='ANGEL'?'#ffe8aa':'#fff';ctx.fillText(u.sym,p.x,p.y);

  // HP bar
  var bw=(r+4)*2,bx=p.x-bw/2,by=p.y+r+4;
  ctx.fillStyle='#00000088';ctx.fillRect(bx,by,bw,3.5);
  var hp=u.hp/u.maxHp;
  var hpCol=hp>.5?'#00cc44':hp>.25?'#ccaa00':'#cc2200';
  ctx.fillStyle=hpCol;ctx.fillRect(bx,by,bw*hp,3.5);

  // SPD indicator (small bar below HP)
  if(u.spd>0){
    var maxSpd=100,sW=bw;
    ctx.fillStyle='rgba(255,221,0,0.08)';ctx.fillRect(bx,by+5,sW,2);
    ctx.fillStyle='rgba(255,221,0,0.35)';ctx.fillRect(bx,by+5,sW*(u.spd/maxSpd),2);
  }
}

// ════════════════════════════════════════════════════════════
// ANIMATION LOOP
// ════════════════════════════════════════════════════════════
var loopRunning=false,lastT=0,bgLastT=0;
function startLoop(){
  if(loopRunning)return;loopRunning=true;lastT=performance.now();bgLastT=lastT;
  (function loop(now){
    if(!loopRunning)return;
    var dt=now-lastT;lastT=now;animTime=now*.001;
    tickFX(dt);
    if(G.units&&G.units.length>0){
      render();
      drawBg(bgcanvas,now-bgLastT);bgLastT=now;
    }
    requestAnimationFrame(loop);
  })(performance.now());
}

// ════════════════════════════════════════════════════════════
// UI UPDATE
// ════════════════════════════════════════════════════════════
function addLog(msg,cls){
  var c=document.getElementById('logc'),el=document.createElement('div');
  el.className='le '+(cls||'ls');el.textContent='> '+msg;
  c.appendChild(el);c.scrollTop=c.scrollHeight;
  while(c.children.length>90)c.removeChild(c.firstChild);
}

function updateUI(){
  document.getElementById('tbm').textContent=G.mis?G.mis.name:'—';
  document.getElementById('tbt').textContent=G.actCount;
  var u=actU();
  var ui=document.getElementById('uinfo');

  if(u&&u.hp>0){
    var hp=u.hp/u.maxHp,hfc=hp>.5?'hfg':hp>.25?'hfy':'hfr';
    var html='<div class="un">'+u.name+'</div>';
    html+='<div class="up">'+(u.pilot||'')+'</div>';
    html+='<div style="font-size:7px;color:#ffdd00;margin-bottom:4px">SPD: '+u.spd+(u.faction==='ANGEL'?' [ANGEL]':'')+' </div>';
    html+='<div class="hb"><div class="'+hfc+'" style="width:'+(hp*100).toFixed(0)+'%"></div></div>';
    html+='<div class="sr"><span class="sl">HP</span><span class="sv">'+u.hp+'/'+u.maxHp+'</span></div>';
    html+='<div class="sr"><span class="sl">AT FIELD</span><span class="sv">'+u.atf+'</span></div>';
    html+='<div class="sr"><span class="sl">MOVER</span><span class="sv" style="color:'+(canMove(u)?'#00cc66':'#334')+'">'+(canMove(u)?u.mov+' hex':'Ya movió')+'</span></div>';
    html+='<div class="sr"><span class="sl">ATACAR</span><span class="sv" style="color:'+(canAtk(u)?'#ff6066':'#334')+'">'+(canAtk(u)?'Listo':'Ya atacó')+'</span></div>';
    html+='<div style="margin:5px 0 3px;font-size:7px;color:#334;letter-spacing:1px">ARMAMENTO</div>';
    u.wpns.forEach(function(w,wi){
      var cd=u.cds[w.id]||0;var sel=G.sw&&G.sw.id===w.id?' wsel':'';
      html+='<div class="wi'+sel+'" onclick="selWpn('+u.id+','+wi+')">';
      html+='<div class="wn">'+w.name+(cd>0?' [CD:'+cd+']':'')+'</div>';
      html+='<div class="ws">DMG:'+w.dmg+' Rng:'+w.rng+(w.aoe?' AoE:'+w.aoe:'')+'</div></div>';
    });
    if(u.spc){
      html+='<div class="spc"><div class="spt">'+u.spc.name+(u.spcd?' [USADO]':'')+'</div>';
      html+='<div class="spd">'+(u.spc.desc||'')+'</div></div>';
    }
    if(u.berserk)html+='<div style="color:#ff4400;font-size:7px;margin-top:3px">!! BERSERKER</div>';
    if(u.beast)html+='<div style="color:#ff6600;font-size:7px;margin-top:3px">!! BEAST MODE</div>';
    ui.innerHTML=html;
  }else{
    ui.innerHTML='<div style="color:#223;font-size:8px;margin-top:12px;text-align:center">Turno del ángel...<br><br><span style="color:#1a3a1a;font-size:7px">Espera</span></div>';
  }

  // Angel info
  var allA=G.units.filter(function(u2){return u2.faction==='ANGEL'&&u2.hp>0;});
  var aInfo=document.getElementById('ainfo');
  if(allA.length){
    var main=allA[0],adef=ADEFS[main.did];
    var totHp=allA.reduce(function(s,a){return s+a.hp;},0);
    var totMax=allA.reduce(function(s,a){return s+a.maxHp;},0);
    var ap=totMax>0?(totHp/totMax*100).toFixed(0):0;
    var ah='<div class="acard"><div class="an">'+adef.name+'</div><div class="anum">'+adef.num+'</div>';
    ah+='<div class="ahb"><div class="ahf" style="width:'+ap+'%"></div></div>';
    ah+='<div style="font-size:7px;color:#c8a830;margin-bottom:3px">HP: '+totHp+' / '+totMax+'</div>';
    ah+='<div style="font-size:7px;color:#ffdd0066;margin-bottom:3px">SPD: '+main.spd+'</div>';
    ah+='<div class="adesc">'+adef.desc+'</div>';
    if(adef.spc)ah+='<div style="font-size:7px;color:#cc882266;margin-top:3px">!! '+adef.spc.name+'</div>';
    ah+='</div>';
    aInfo.innerHTML=ah;
  }else{aInfo.innerHTML='<div style="color:#1a3a1a;font-size:8px;padding:8px">Sin amenaza activa</div>';}

  // Roster
  var nervU=G.units.filter(function(u2){return u2.faction==='NERV';});
  var rh='';
  nervU.forEach(function(ru){
    var rc=ru.hp/ru.maxHp>.5?'#00cc66':ru.hp/ru.maxHp>.25?'#ccaa00':'#cc2200';
    var isAct=ru.id===G.activeId;
    rh+='<div class="ru'+(isAct?' ract':'')+'">';
    rh+='<div class="rdot" style="background:'+(ru.hp>0?ru.col:'#222')+'"></div>';
    rh+='<div class="rname" style="color:'+(ru.hp>0?'#a0b0c0':'#334')+'">'+ru.name+'</div>';
    rh+='<div class="rhp" style="color:'+rc+'">'+(ru.hp>0?ru.hp:'X')+'</div></div>';
  });
  document.getElementById('roster').innerHTML=rh;
  document.getElementById('objt').textContent=G.mis?G.mis.obj:'—';
}

// ════════════════════════════════════════════════════════════
// GAME OVER
// ════════════════════════════════════════════════════════════
function showGO(win,msg){
  var el=document.getElementById('golay');el.style.display='flex';
  document.getElementById('gotitle').textContent=win?'VICTORIA':'MISIÓN FALLIDA';
  document.getElementById('gotitle').className='gotitle '+(win?'gov':'god');
  document.getElementById('gomsg').textContent=msg;
  document.getElementById('gobnxt').style.display=(win&&G.mi<MISSIONS.length-1)?'block':'none';
  addLog(win?'>> VICTORIA: '+msg:'>> DERROTA: '+msg,win?'lv':'ld');
  setTimeout(function(){win?SFX.victory():SFX.defeat();},200);
  if(win){var cx=canvas.width/2,cy=canvas.height/2;[0,1,2,3,4].forEach(function(i){setTimeout(function(){addP(cx+(Math.random()-.5)*200,cy+(Math.random()-.5)*150,28,'explosion',['#ffdd00','#00cc66','#ff4500','#4fc3f7','#fff'][i]);},i*130);});shake(3,450);}
}
function returnMS(){
  document.getElementById('golay').style.display='none';
  document.getElementById('gui').style.display='none';
  document.getElementById('mscreen').style.display='flex';
  loopRunning=false;initMenuBg();
}
function nextMis(){document.getElementById('golay').style.display='none';startMission(G.mi+1);}

// ════════════════════════════════════════════════════════════
// RESIZE & START
// ════════════════════════════════════════════════════════════
function resizeBoard(){
  var area=document.getElementById('caarea');if(!area)return;
  var aw=area.clientWidth-12,ah=area.clientHeight-12;
  var fw=(aw-50)/(SQ3*(COLS+.5)),fh=(ah-50)/(1.5*ROWS+.5);
  HS=Math.max(18,Math.min(30,Math.floor(Math.min(fw,fh))));
  OX=Math.max(20,Math.floor((aw-SQ3*HS*(COLS+.5))/2+8));
  OY=Math.max(20,Math.floor((ah-HS*(1.5*ROWS+.5))/2+8));
  canvas.width=aw;canvas.height=ah;
  bgcanvas.width=aw;bgcanvas.height=ah;
  bgcanvas.style.width=aw+'px';bgcanvas.style.height=ah+'px';
  initBgParts(aw,ah);
  if(G&&G.units&&G.units.length)render();
}
window.addEventListener('resize',function(){if(G&&G.units&&G.units.length)resizeBoard();});

function startMission(idx){
  loopRunning=false;menuRunning=false;
  G.mi=idx;G.mis=MISSIONS[idx];G.actCount=0;
  G.activeId=null;G.mode='sel';G.units=[];G.sw=null;G.hl=[];G.busy=false;
  PARTS.length=0;DMGNUMS.length=0;HITFLASH.length=0;
  uid=0;G.units=G.mis.setup();
  CTB.init(G.units);
  document.getElementById('mscreen').style.display='none';
  document.getElementById('gui').style.display='flex';
  document.getElementById('logc').innerHTML='';
  setTimeout(function(){
    resizeBoard();startLoop();
    addLog('=== MISIÓN: '+G.mis.name+' ===','ls');
    addLog('AMENAZA: '+G.mis.albl,'la');
    addLog('OBJETIVO: '+G.mis.obj,'ls');
    addLog('Sistema CTB activo — velocidad determina el turno','lm');
    updateUI();render();
    // Start the CTB — give a tiny delay so first render shows
    setTimeout(function(){nextTurn();},300);
  },100);
}

window.startMission=startMission;
window.selWpn=selWpn;
window.returnMS=returnMS;
window.nextMis=nextMis;
window.addEventListener('load',function(){initMenuBg();});
