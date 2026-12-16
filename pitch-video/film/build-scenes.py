import os
F='/Users/stavab/Documents/Hackaton/pitch-video/film'
HERO="radial-gradient(1050px 570px at 88% -20%, rgba(150,215,175,.35), transparent 60%), radial-gradient(780px 480px at 0% 120%, rgba(47,143,91,.45), transparent 60%), linear-gradient(150deg,#1b4a35 0%,#123327 60%,#0d251d 100%)"
BASE="""
    #root{position:absolute;inset:0;overflow:hidden;font-family:Inter,sans-serif;background:%s}
    .cam{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0}
    .plate{position:absolute;left:0;top:0;width:1920px;height:1080px;display:block}
    .cur{position:absolute;left:0;top:0;width:54px;height:54px;opacity:0;transform-origin:9px 5px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35))}
    .hl{position:absolute;transform-origin:0 50%%;background:rgba(255,205,60,.5);mix-blend-mode:multiply;border-radius:6px}
    .chip{position:absolute;background:#237548;color:#fff;font-weight:700;border-radius:999px;white-space:nowrap;box-shadow:0 6px 18px rgba(15,54,34,.28)}
"""
CUR='<svg class="cur" id="%s" viewBox="0 0 24 24"><path d="M4 2l16 9.5-7.4 1.7L9.4 20z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>'
JS="""
    (function(){
      const tl = gsap.timeline({ paused: true });
      const at = (cx,cy,s) => ({ x: Math.min(0, Math.max(1920*(1-s), 960-cx*s)), y: Math.min(0, Math.max(1080*(1-s), 540-cy*s)), scale: s });
      const click = (c,t) => { tl.to(c,{scale:.78,duration:.08,ease:'power2.in'},t).to(c,{scale:1,duration:.16,ease:'power2.out'},t+.08); };
      const sweep = (h,t,d) => tl.fromTo(h,{scaleX:0},{scaleX:1,duration:d||.42,ease:'power2.out'},t);
%s
      window.__timelines["%s"] = tl;
    })();
"""
def scene(id,bg,css,html,js):
    s="<template>\n  <style>"+(BASE%bg)+css+"\n  </style>\n  <div id=\"root\" data-composition-id=\"%s\" data-width=\"1920\" data-height=\"1080\">\n%s\n  </div>\n  <script>%s  </script>\n</template>\n"%(id,html,JS%(js,id))
    open(f'{F}/compositions/{id}.html','w').write(s)
img=lambda i,n,st='':f'<img class="plate" id="{i}" src="assets/img/{n}.jpg" alt="" style="{st}" />'


# ---------- 1 intro
CHECK='<svg viewBox="0 0 24 24" width="58" height="58"><circle cx="12" cy="12" r="11" fill="#9fe0b8"/><path d="M6.5 12.5l3.6 3.6 7.4-8" fill="none" stroke="#0f3622" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
scene('intro',HERO,"""
    #in-mark{position:absolute;left:0;top:300px;width:1920px;text-align:center;font-size:236px;font-weight:900;letter-spacing:.2em;color:#fff;padding-left:.2em;line-height:1}
    .in-l{display:inline-block}
    #in-sub{position:absolute;left:0;top:612px;width:1920px;text-align:center;font-size:70px;font-weight:700;letter-spacing:-.02em;color:#9fe0b8}
    .in-sw{display:inline-block}
    .in-sw b{font-weight:900;color:#fff}
    #in-block{position:absolute;left:360px;top:370px;width:1200px;height:340px;border:5px solid rgba(255,255,255,.9);border-radius:30px}
    #in-blabel{position:absolute;left:412px;top:410px;font-size:72px;font-weight:700;letter-spacing:-.02em;color:#fff}
    #in-pro{position:absolute;left:412px;top:548px;font-size:62px;font-weight:700;letter-spacing:-.02em;color:#0f3622;background:#9fe0b8;padding:22px 44px;border-radius:22px;white-space:nowrap}
    .in-shot{position:absolute;inset:0;overflow:hidden;background:#0d251d}
    .in-shot img{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0}
    .in-pill{position:absolute;left:96px;top:868px;background:#9fe0b8;color:#0f3622;font-size:50px;font-weight:900;letter-spacing:-.01em;padding:20px 44px;border-radius:999px;box-shadow:0 18px 40px rgba(0,0,0,.4);white-space:nowrap}
    .in-big{position:absolute;top:330px;width:660px;text-align:center;font-size:112px;font-weight:900;letter-spacing:.03em;color:#fff;line-height:1}
    #in-aca{left:80px} #in-ind{left:1180px}
    #in-gapline{position:absolute;left:748px;top:384px;width:424px;height:0;border-top:5px dashed rgba(255,255,255,.55)}
    #in-gaplabel{position:absolute;left:748px;top:318px;width:424px;text-align:center;font-size:34px;font-weight:700;letter-spacing:.3em;color:rgba(255,255,255,.7)}
    #in-bridge{position:absolute;left:806px;top:318px;width:308px;height:136px;border-radius:999px;background:#9fe0b8;color:#0f3622;font-size:76px;font-weight:900;letter-spacing:.14em;display:flex;align-items:center;justify-content:center;padding-left:.14em}
    .in-ben{position:absolute;left:0;width:1920px;display:flex;justify-content:center;align-items:center;gap:26px;font-size:66px;font-weight:700;letter-spacing:-.02em;color:#fff}
    #in-e1{top:640px}
""","""    <div id="in-mark"><span class="in-l">S</span><span class="in-l">T</span><span class="in-l">E</span><span class="in-l">P</span></div>
    <div id="in-sub"><span class="in-sw"><b>S</b>imulated</span> <span class="in-sw"><b>T</b>ech</span> <span class="in-sw"><b>E</b>xperience</span> <span class="in-sw"><b>P</b>latform</span></div>
    <div id="in-block"></div>
    <div id="in-blabel">Academic education</div>
    <div id="in-pro">+ Professional experience</div>
    <div class="in-big" id="in-aca">ACADEMIA</div>
    <div class="in-big" id="in-ind">INDUSTRY</div>
    <div id="in-gapline"></div>
    <div id="in-gaplabel">THE GAP</div>
    <div id="in-bridge">STEP</div>
    <div class="in-ben" id="in-e1">"""+CHECK+"""<span>Workforce-ready graduates</span></div>
    <div class="in-shot" id="in-s1"><img id="in-i1" src="assets/img/desk.jpg" alt="" /><div class="in-pill" id="in-p1">Environments</div></div>
    <div class="in-shot" id="in-s2"><img id="in-i2" src="assets/img/sql1.jpg" alt="" /><div class="in-pill" id="in-p2">Processes</div></div>
    <div class="in-shot" id="in-s3"><img id="in-i3" src="assets/img/maya0.jpg" alt="" /><div class="in-pill" id="in-p3">Challenges</div></div>""","""
      // A: STEP is a simulation platform (wordmark is on screen from frame 0)
      tl.fromTo('#in-mark',{scale:1.1},{scale:1,duration:1.0,ease:'expo.out'},0);
      tl.fromTo('.in-sw',{opacity:0,filter:'blur(8px)'},{opacity:1,filter:'blur(0px)',duration:.18,stagger:.13},.85);
      tl.to('#in-sub',{opacity:0,filter:'blur(8px)',duration:.22,ease:'power2.in'},2.3);
      tl.to('#in-mark',{y:-235,scale:.36,duration:.65,ease:'power2.inOut'},2.28);
      // B: embeds professional experience into academic education
      tl.fromTo(['#in-block','#in-blabel'],{opacity:0,scale:.94},{opacity:1,scale:1,duration:.5,ease:'expo.out'},2.6);
      tl.fromTo('#in-pro',{x:1400,opacity:1},{x:0,duration:.75,ease:'expo.out',immediateRender:false},3.3);
      tl.fromTo('#in-pro',{opacity:0},{opacity:1,duration:.01},3.3);
      tl.to('#in-block',{borderColor:'#9fe0b8',duration:.3},3.95);
      tl.to(['#in-block','#in-blabel','#in-pro','#in-mark'],{opacity:0,duration:.2,ease:'power2.in'},6.28);
      // C: real work, recreated
      const shot = (n,t,a,b) => { tl.fromTo('#in-s'+n,{x:1920},{x:0,duration:.45,ease:'expo.out'},t); tl.fromTo('#in-i'+n,a,{...b,duration:2.4,ease:'power1.out'},t); tl.fromTo('#in-p'+n,{opacity:0,x:-40},{opacity:1,x:0,duration:.35,ease:'expo.out'},t+.18); };
      shot(1,6.5,at(960,520,1.2),at(960,520,1.12));
      shot(2,7.45,at(980,500,1.38),at(980,500,1.3));
      shot(3,8.35,at(1125,420,1.42),at(1125,420,1.34));
      tl.set('#in-s1',{opacity:0},7.92); tl.set('#in-s2',{opacity:0},8.82);
      tl.to('#in-s3',{x:-1920,duration:.38,ease:'power3.in'},9.22);
      // D: narrows the academia-industry gap
      tl.fromTo('#in-aca',{opacity:0,x:-60},{opacity:1,x:0,duration:.45,ease:'expo.out'},9.62);
      tl.fromTo('#in-ind',{opacity:0,x:60},{opacity:1,x:0,duration:.45,ease:'expo.out'},9.76);
      tl.fromTo(['#in-gapline','#in-gaplabel'],{opacity:0},{opacity:1,duration:.25},9.95);
      tl.to('#in-aca',{x:70,duration:.6,ease:'power2.inOut'},10.45);
      tl.to('#in-ind',{x:-70,duration:.6,ease:'power2.inOut'},10.45);
      tl.to(['#in-gapline','#in-gaplabel'],{opacity:0,duration:.25},10.48);
      tl.fromTo('#in-bridge',{opacity:0,scale:.3},{opacity:1,scale:1,duration:.45,ease:'back.out(1.7)'},10.8);
      // E: workforce-ready graduates
      tl.fromTo('#in-e1',{opacity:0,y:26},{opacity:1,y:0,duration:.45,ease:'expo.out'},12.0);
      tl.to(['#in-aca','#in-ind','#in-bridge','#in-e1'],{opacity:0,filter:'blur(10px)',duration:.26,ease:'power2.in',stagger:.03},13.55);
""")

# ---------- 2 day
scene('day',HERO,"","""    <div class="cam" id="dy-cam">
      """+img('dy-welcome','welcome')+"""
      """+img('dy-ob1','ob1','opacity:0')+"""
      """+img('dy-ob2','ob2','opacity:0')+"""
      """+img('dy-desk','desk','opacity:0')+"""
      """+(CUR%'dy-cur')+"""
    </div>""","""
      tl.fromTo('#dy-welcome',{opacity:0},{opacity:1,duration:.4,ease:'power1.out'},0);
      tl.fromTo('#dy-cam',{...at(890,330,1.26)},{...at(890,330,1.18),duration:1.8,ease:'power3.out'},0);
      tl.to('#dy-cam',{...at(960,540,1),duration:1.0,ease:'power2.inOut'},1.85);
      tl.fromTo('#dy-cur',{x:1180,y:1010,opacity:0},{opacity:1,duration:.15},3.6);
      tl.to('#dy-cur',{x:214,y:688,duration:1.0,ease:'power2.inOut'},3.65);
      click('#dy-cur',5.28);
      tl.set('#dy-ob1',{opacity:1},5.42).set('#dy-cur',{opacity:0},5.42);
      tl.fromTo('#dy-cam',{...at(880,520,1.34)},{...at(880,520,1.25),duration:.9,ease:'expo.out',immediateRender:false},5.42);
      tl.set('#dy-cur',{x:1480,y:720},7.3);
      tl.to('#dy-cur',{opacity:1,duration:.12},7.35);
      tl.to('#dy-cur',{x:1100,y:866,duration:.7,ease:'power2.inOut'},7.4);
      click('#dy-cur',8.28);
      tl.set('#dy-ob2',{opacity:1},8.42);
      tl.to('#dy-cur',{x:1100,y:900,duration:.4,ease:'power2.inOut'},8.6);
      click('#dy-cur',9.16);
      tl.set('#dy-desk',{opacity:1},9.3).set('#dy-cur',{opacity:0},9.3);
      tl.fromTo('#dy-cam',{...at(960,540,1.08)},{...at(960,540,1),duration:.9,ease:'expo.out',immediateRender:false},9.3);
""")

# ---------- 3 brief
scene('brief','#0d251d',"""
    #br-chip{left:706px;top:149px;font-size:22px;padding:5px 16px}
    #br-hl{left:658px;top:381px;width:594px;height:34px}
""","""    <div class="cam" id="br-cam">
      """+img('br-noa0','noa0')+"""
      """+img('br-noa1','noa1','opacity:0;clip-path:inset(829px 1307px 114px 595px)')+"""
      """+img('br-noa2','noa2','opacity:0')+"""
      """+img('br-noa3','noa3','opacity:0')+"""
      """+img('br-desk','desk')+"""
      <div class="hl" id="br-hl"></div>
      <div class="chip" id="br-chip">AI colleague</div>
      """+(CUR%'br-cur')+"""
    </div>""","""
      tl.fromTo('#br-desk',{opacity:1},{opacity:0,duration:.3},0);
      tl.fromTo('#br-cam',{...at(960,540,1),opacity:1},{...at(1095,560,1.3),duration:.95,ease:'power2.inOut'},.05);
      tl.fromTo('#br-chip',{opacity:0,scale:.5},{opacity:1,scale:1,duration:.32,ease:'back.out(1.8)'},.75);
      tl.set('#br-noa1',{opacity:1},1.3);
      tl.fromTo('#br-noa1',{clipPath:'inset(829px 1190px 114px 595px)'},{clipPath:'inset(829px 715px 114px 595px)',duration:1.0,ease:'steps(22)',immediateRender:false},1.3);
      tl.set('#br-noa1',{clipPath:'inset(829px 320px 114px 595px)'},2.32);
      tl.fromTo('#br-cur',{x:1330,y:1030,opacity:0},{opacity:1,duration:.12},1.85);
      tl.to('#br-cur',{x:1536,y:934,duration:.55,ease:'power2.inOut'},1.9);
      click('#br-cur',2.48);
      tl.set('#br-noa2',{opacity:1},2.58).set('#br-noa1',{opacity:0},2.58);
      tl.to('#br-cur',{opacity:0,duration:.15},2.8);
      tl.to('#br-noa3',{opacity:1,duration:.18},3.1);
      tl.fromTo('#br-hl',{scaleX:0},{scaleX:1,duration:.5,ease:'power2.out'},3.5);
      tl.to('#br-cam',{x:'-=760',opacity:0,duration:.4,ease:'power3.in'},4.63);
""")

# ---------- 4 work
scene('work','#0d251d',"""
    #wk-toast{position:absolute;left:1420px;top:82px;width:484px;height:116px;overflow:hidden;border-radius:16px;opacity:0;box-shadow:0 14px 34px rgba(0,0,0,.35)}
    #wk-toast img{position:absolute;left:-1420px;top:-82px;width:1920px;height:1080px}
    #wk-hl{left:966px;top:334px;width:418px;height:32px}
""","""    <div class="cam" id="wk-cam">
      """+img('wk-sql0','sql0')+"""
      """+img('wk-sql1','sql1','clip-path:inset(0px 0px 1080px 0px)')+"""
      """+img('wk-sql2','sql2','opacity:0')+"""
      <div id="wk-toast"><img src="assets/img/sql2.jpg" alt="" /></div>
      """+img('wk-maya0','maya0','opacity:0')+"""
      <div class="hl" id="wk-hl"></div>
      """+(CUR%'wk-cur')+"""
    </div>""","""
      const A = at(980,470,1.45);
      tl.fromTo('#wk-cam',{x:A.x+700,y:A.y,scale:A.scale,opacity:0},{x:A.x,opacity:1,duration:.55,ease:'expo.out'},0);
      tl.fromTo('#wk-cur',{x:1150,y:760,opacity:0},{opacity:1,duration:.12},.65);
      tl.to('#wk-cur',{x:574,y:520,duration:.65,ease:'power2.inOut'},.7);
      click('#wk-cur',1.43);
      tl.fromTo('#wk-sql1',{clipPath:'inset(0px 0px 545px 0px)'},{clipPath:'inset(0px 0px 240px 0px)',duration:.55,ease:'power2.out',immediateRender:false},1.53);
      tl.set('#wk-sql1',{clipPath:'inset(0px 0px 0px 0px)'},2.1);
      tl.to('#wk-cur',{opacity:0,duration:.15},2.0);
      tl.to('#wk-cam',{...at(960,540,1),duration:.6,ease:'power2.inOut'},2.7);
      tl.fromTo('#wk-toast',{x:560,opacity:1},{x:0,opacity:1,duration:.5,ease:'expo.out',immediateRender:false},3.35);
      tl.set('#wk-sql2',{opacity:1},3.88).set('#wk-toast',{opacity:0},3.91);
      tl.to('#wk-cam',{x:-1344,y:0,scale:1.7,duration:.7,ease:'power2.inOut'},3.93);
      tl.set('#wk-cur',{x:1480,y:420,scale:.7},4.5);
      tl.to('#wk-cur',{opacity:1,duration:.1},4.52);
      tl.to('#wk-cur',{x:1690,y:150,duration:.4,ease:'power2.inOut'},4.56);
      tl.to('#wk-cur',{scale:.55,duration:.07},4.98).to('#wk-cur',{scale:.7,duration:.12},5.05);
      tl.set('#wk-maya0',{opacity:1},5.07).set('#wk-cur',{opacity:0},5.1);
      tl.to('#wk-cam',{...at(1125,400,1.5),duration:.8,ease:'power2.inOut'},5.08);
      sweep('#wk-hl',5.95,.45);
      tl.to('#wk-cam',{x:'-=760',opacity:0,duration:.38,ease:'power3.in'},6.6);
""")

# ---------- 5 tasks
scene('tasks','#0d251d',"""
    .tk-ring{position:absolute;border:4px solid #17201b;border-radius:999px;opacity:0}
    #tk-r1{left:395px;top:200px;width:117px;height:42px}
    #tk-r2{left:395px;top:309px;width:93px;height:42px}
""","""    <div class="cam" id="tk-cam">
      """+img('tk-tasks','tasks')+"""
      <div class="tk-ring" id="tk-r1"></div>
      <div class="tk-ring" id="tk-r2"></div>
    </div>""","""
      const A = at(930,400,1.4);
      tl.fromTo('#tk-cam',{x:A.x+700,y:A.y,scale:A.scale,opacity:0},{x:A.x,opacity:1,duration:.55,ease:'expo.out'},0);
      tl.fromTo('#tk-r1',{opacity:0,scale:1.6},{opacity:1,scale:1,duration:.3,ease:'expo.out'},1.75);
      tl.fromTo('#tk-r2',{opacity:0,scale:1.6},{opacity:1,scale:1,duration:.3,ease:'expo.out'},2.15);
      tl.to('#tk-cam',{x:'-=760',opacity:0,duration:.36,ease:'power3.in'},3.18);
""")

# ---------- 6 fix
scene('fix','#0d251d',"""
    .fx-row{position:absolute;left:505px;width:1282px;height:37px;background:rgba(220,38,38,.14);border:3px solid #dc2626;border-radius:6px;transform-origin:0 50%}
    #fx-r1{top:701px} #fx-r2{top:777px}
    #fx-hl{left:658px;top:739px;width:498px;height:32px}
""","""    <div class="cam" id="fx-cam">
      """+img('fx-track','track')+"""
      <div class="fx-row" id="fx-r1"></div>
      <div class="fx-row" id="fx-r2"></div>
      """+img('fx-maya1','maya1','opacity:0')+"""
      <div class="hl" id="fx-hl"></div>
    </div>""","""
      const A = at(1150,640,1.5);
      tl.fromTo('#fx-cam',{x:A.x+700,y:A.y,scale:A.scale,opacity:0},{x:A.x,opacity:1,duration:.55,ease:'expo.out'},0);
      tl.fromTo('#fx-r1',{scaleX:0,opacity:1},{scaleX:1,duration:.35,ease:'power2.out'},1.65);
      tl.fromTo('#fx-r2',{scaleX:0,opacity:1},{scaleX:1,duration:.35,ease:'power2.out'},1.83);
      tl.to('#fx-maya1',{opacity:1,duration:.2},2.85);
      tl.to('#fx-cam',{...at(1130,650,1.35),duration:.7,ease:'power2.inOut'},2.82);
      sweep('#fx-hl',3.4,.5);
      tl.to('#fx-cam',{x:960-1130*2.2,y:540-700*2.2,scale:2.2,opacity:0,duration:.4,ease:'power3.in'},4.38);
""")

# ---------- 7 proof
scene('proof','#f6f8f6',"""
    #pf-chip{left:192px;top:796px;font-size:36px;padding:10px 26px}
    #pf-hl{left:714px;top:764px;width:756px;height:64px}
""","""    <div class="cam" id="pf-cam2">
      """+img('pf-report','report','clip-path:circle(0px at 583px 569px)')+"""
      <div class="chip" id="pf-chip">12 skills</div>
    </div>
    <div class="cam" id="pf-cam3" style="opacity:0">
      """+img('pf-m1','mentor1')+"""
      <div class="hl" id="pf-hl"></div>
    </div>""","""
      tl.fromTo('#pf-report',{clipPath:'circle(0px at 583px 569px)'},{clipPath:'circle(2100px at 583px 569px)',duration:.85,ease:'power2.inOut'},0);
      tl.fromTo('#pf-chip',{opacity:0,scale:.5},{opacity:1,scale:1,duration:.32,ease:'back.out(1.8)'},1.9);
      tl.fromTo('#pf-cam2',{x:0,y:0,scale:1},{...at(1380,600,1.5),duration:.9,ease:'power2.inOut',immediateRender:false},3.4);
      tl.to('#pf-cam2',{x:'-=760',opacity:0,duration:.34,ease:'power3.in'},5.3);
      tl.fromTo('#pf-cam3',{x:700,y:0,scale:1.25,opacity:0},{x:0,opacity:1,duration:.55,ease:'expo.out'},5.6);
      tl.to('#pf-cam3',{...at(890,640,1.25),duration:.9,ease:'power2.inOut'},6.9);
      sweep('#pf-hl',8.1,.55);
      tl.to('#pf-cam3',{opacity:0,duration:.34,ease:'power1.in'},9.3);
""")

# ---------- 8 end
scene('end','#f6f8f6',"""
    #en-flood{position:absolute;inset:0;background:"""+HERO+""";clip-path:circle(0px at 960px 540px)}
    #en-mark{position:absolute;left:0;top:290px;width:1920px;text-align:center;font-size:250px;font-weight:900;letter-spacing:.2em;color:#fff;padding-left:.2em;line-height:1}
    .en-l{display:inline-block}
    #en-tag{position:absolute;left:0;top:590px;width:1920px;text-align:center;font-size:68px;font-weight:700;letter-spacing:-.02em;color:#fff}
    .en-w{display:inline-block}
    .en-acc{color:#9fe0b8}
    #en-cta{position:absolute;left:0;top:760px;width:1920px;display:flex;justify-content:center}
    #en-pill{background:#fff;color:#0f3622;font-size:36px;font-weight:700;padding:20px 44px;border-radius:999px;display:flex;align-items:center;gap:18px}
    #en-pill i{width:16px;height:16px;border-radius:50%;background:#2f8f5b;display:block}
""","""    <div id="en-flood"></div>
    <div id="en-mark"><span class="en-l">S</span><span class="en-l">T</span><span class="en-l">E</span><span class="en-l">P</span></div>
    <div id="en-tag"><span class="en-w">Bridging</span> <span class="en-w en-acc">academia</span> <span class="en-w">and</span> <span class="en-w en-acc">industry.</span></div>
    <div id="en-cta"><div id="en-pill"><i></i>Live demo · built on Wix</div></div>""","""
      tl.fromTo('#en-flood',{clipPath:'circle(0px at 960px 540px)'},{clipPath:'circle(1200px at 960px 540px)',duration:.6,ease:'power2.inOut'},0);
      tl.fromTo('.en-l',{opacity:0,filter:'blur(14px)',scale:1.3},{opacity:1,filter:'blur(0px)',scale:1,duration:.4,ease:'expo.out',stagger:.1},.3);
      tl.fromTo('.en-w',{opacity:0,filter:'blur(8px)'},{opacity:1,filter:'blur(0px)',duration:.16,stagger:.1},1.25);
      tl.fromTo('#en-pill',{opacity:0,scale:.8},{opacity:1,scale:1,duration:.45,ease:'back.out(1.5)'},2.2);
""")

# ---------- root
scenes=[('intro',0,14.0),('day',14.0,10.3),('brief',24.3,5.1),('work',29.4,7.05),('tasks',36.45,3.55),('fix',40.0,4.8),('proof',44.8,9.65),('end',54.45,5.55)]
vn=['n01','n02','n03','n03b','n04','n05','n06','n07','n08','n09','n10','n11']
vd=[8.82,4.19,5.34,3.95,4.63,2.76,3.44,3.06,4.36,4.93,3.35,2.78]
vo=[0.35,9.6,14.3,20.05,24.5,29.6,32.8,36.7,40.2,45.0,50.75,54.75]
sfx=[('pop',3.5,.35,.7),('whoosh',6.43,.4,.57),('whoosh-short',7.4,.35,.57),('whoosh-short',8.3,.35,.57),('whoosh',9.18,.4,.57),('pop',10.8,.4,.7),('pop',12.0,.28,.7),
     ('click',19.28,.55,.36),('click',22.28,.55,.36),('click',23.16,.55,.36),('pop',25.05,.4,.7),('typing',25.6,.4,1.0),('click',26.78,.55,.36),('whoosh-short',28.85,.4,.57),('click',30.83,.55,.36),('notification',32.75,.55,2.4),('click',34.38,.55,.36),
     ('whoosh-short',36.33,.4,.57),('pop',38.2,.4,.7),('whoosh-short',39.88,.4,.57),('pop',41.65,.4,.7),('chime',43.4,.28,2.5),('whoosh',44.65,.4,.57),('pop',46.7,.4,.7),('whoosh-short',50.05,.4,.57),('whoosh',54.4,.4,.57),('chime',54.75,.35,2.5)]
h='''<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #0d251d; }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="60" data-width="1920" data-height="1080">
'''
for i,(n,s,d) in enumerate(scenes):
    h+=f'      <div id="{n}" data-composition-id="{n}" data-composition-src="compositions/{n}.html" data-start="{s}" data-duration="{d}" data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080"></div>\n'
for i,t in enumerate(vo):
    h+=f'      <audio id="vo{i+1:02d}" class="clip" src="assets/vo/{vn[i]}.wav" data-start="{t}" data-duration="{vd[i]}" data-track-index="2" data-volume="1"></audio>\n'
for i,(n,t,v,d) in enumerate(sfx):
    h+=f'      <audio id="fx{i+1:02d}" class="clip" src="assets/sfx/{n}.mp3" data-start="{t}" data-duration="{d}" data-track-index="{3+i%2}" data-volume="{v}"></audio>\n'
h+='''    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
'''
open(f'{F}/index.html','w').write(h)
print('written')
