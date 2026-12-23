/* 오프닝: 옷감 → 박음질 → 물결 → 첫 화면 사진 자리. 라이브러리 없음(WebGL2). */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('opening-wait')) return;
  root.classList.add('opening-on');
  var CLOTH_SRC = 'hero-cloth.jpg';
  var N = 1080; // 이미지 한 변(px)
  // 땀마다 [시작 바늘 자리 x,y, 끝 바늘 자리 x,y]. 이미지에서 잰 값.
  var ST = [
    [-28, 1003, 34, 958], [48, 949, 113, 899], [123, 902, 193, 843], [204, 836, 273, 789], [281, 786, 348, 731],
    [359, 723, 424, 673], [434, 667, 496, 614], [505, 610, 568, 558], [574, 552, 636, 501], [644, 495, 705, 446],
    [711, 442, 773, 390], [778, 387, 837, 332], [844, 326, 905, 275], [909, 274, 971, 222], [974, 222, 1037, 175],
    [1040, 178, 1104, 124]
  ];
  var DIR = [0.788, -0.6157];

  var VERT = '#version 300 es\nin vec2 q;void main(){gl_Position=vec4(q,0.,1.);}';
  var FRAG = `#version 300 es
precision highp float;
uniform sampler2D uA,uB;
uniform vec2 uView;          // 화면 크기(css px)
uniform float uPx;           // 장치 px / css px
uniform vec4 uRect;          // 옷감이 놓일 칸
uniform vec3 uMap;           // 이미지 왼쪽 위와 배율
uniform float uLod,uLight,uWave,uTime,uEdge,uFront,uTug;
uniform vec4 uHand;          // 손 위치, 끄는 속도
uniform float uPress;
uniform vec4 uS[16];
uniform vec4 uQ[16];         // 자란 길이, 뜬 높이, 자리 잡음, 반짝임
uniform float uE[16];
out vec4 o;
const vec2 DIR=vec2(.788,-.6157), UPV=vec2(-.6157,-.788);
vec3 tx(sampler2D t,vec2 p){return textureLod(t,p/1080.,uLod).rgb;}
// 확대할 때 격자가 보이지 않게 하는 Catmull-Rom
vec3 cr(sampler2D t,vec2 p){
  if(uLod>0.)return tx(t,p);
  vec2 c=floor(p-.5)+.5,f=p-c;
  vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
  vec2 w=w1+w2,m=c+w2/w,a=c-1.,b=c+2.;
  vec3 r=tx(t,m)*w.x*w.y+tx(t,vec2(a.x,m.y))*w0.x*w.y+tx(t,vec2(b.x,m.y))*w3.x*w.y
        +tx(t,vec2(m.x,a.y))*w.x*w0.y+tx(t,vec2(m.x,b.y))*w.x*w3.y;
  return max(r/(w.x*w.y+(w0.x+w3.x)*w.y+w.x*(w0.y+w3.y)),0.);
}
float lime(vec3 c){return smoothstep(.035,.17,min(c.r,c.g)-c.b);}
void main(){
  vec2 s=vec2(gl_FragCoord.x,uView.y*uPx-gl_FragCoord.y)/uPx;
  // 줄어드는 동안 가장자리도 천처럼 조금 흔들림
  vec2 e=s+uEdge*vec2(sin(s.y*.011+uTime*7.),sin(s.x*.009-uTime*6.));
  vec2 lo=e-uRect.xy,hi=uRect.xy+uRect.zw-e;
  float cov=clamp(min(min(lo.x,lo.y),min(hi.x,hi.y))*uPx+.5,0.,1.);
  if(cov<=0.){o=vec4(0.);return;}
  vec2 p=(s-uMap.xy)/uMap.z;

  // 물결: 박음질 방향으로 지나가는 주름 두 겹
  float along=dot(p,DIR),side=dot(p,UPV);
  float f1=along*.0105+side*.0035-uTime*7.2, f2=along*.0062-side*.0085-uTime*4.6;
  float slope=(cos(f1)*.62+cos(f2)*.38)*uWave;
  p+=(DIR*cos(f1)*.62+UPV*cos(f2)*.55)*16.*uWave;
  // 손이 닿은 자리: 눌리고, 끄는 쪽으로 따라옴
  vec2 r=p-uHand.xy; float g=exp(-dot(r,r)/42000.);
  p-=uHand.zw*g; p+=r*g*uPress*.16;
  slope+=dot(r,vec2(.6,.8))/145.*g*uPress*1.1+dot(uHand.zw,DIR)*g*.012;
  // 실을 당기는 순간 바늘 앞의 천이 살짝 모임
  float fa=dot(p,DIR)-uFront;
  float x=p.x/1080.; float sy=1080.*((-.06802119*x-.72370952)*x+.90796516);
  float d=(p.y-sy)/length(vec2(1.,-.13604238*x-.72370952));
  p.y+=d*uTug*.2*exp(-fa*fa/2600.-d*d/2200.);

  vec3 A=cr(uA,p),c=A;
  if(d>-84.&&d<44.){
    float band=smoothstep(-55.,-44.,d)*(1.-smoothstep(24.,33.,d));
    float t=dot(p,DIR); vec4 S=uS[15],Q=uQ[15];
    for(int i=0;i<16;i++){if(t<uE[i]){S=uS[i];Q=uQ[i];
      if(i<15)Q.z=mix(Q.z,min(Q.z,uQ[i+1].z),smoothstep(-30.,0.,t-uE[i]));break;}} // 땀 사이 그늘이 끊기지 않게
    if(Q.z<1.){
      vec3 base=mix(A,cr(uB,p),band);
      if(Q.x>0.){
        vec2 ab=S.zw-S.xy; float L=length(ab); vec2 ax=ab/L,up=vec2(ax.y,-ax.x);
        float u=dot(p-S.xy,ax)/L,v=dot(p-S.xy,up);
        float uc=clamp(u,0.,1.),arc=4.*uc*(1.-uc);
        // 떠 있어도 실 굵기가 그대로이게, 휜 만큼 보정
        float h0=arc*9.,k=4.*(1.-2.*uc)/L;
        float vv=h0+(v-h0-Q.y*arc)*sqrt((1.+81.*k*k)/(1.+(9.+Q.y)*(9.+Q.y)*k*k));
        vec3 T=cr(uA,S.xy+ax*u*L+up*vv);
        float mid=vv-h0;
        float tip=1.-smoothstep(Q.x-.035,Q.x+.035,u+mid*mid*.0011);
        // 바늘 자리: 실이 들어가고 나오는 작은 그늘
        vec2 ha=p-S.xy-ax*2.,hb=p-S.zw+ax*1.;
        float hole=exp(-dot(ha,ha)/34.)*smoothstep(0.,.15,Q.x)+exp(-dot(hb,hb)/30.)*smoothstep(.85,1.05,Q.x);
        base*=1.-.8*min(hole,1.);
        // 뜬 실의 그림자는 높이만큼 떨어져서 짐
        float off=4.+Q.y*.62*arc;
        float sh=lime(tx(uA,S.xy+ax*(u*L-off*.25)+up*(vv+off)));
        base*=1.-.62*sh*tip;
        float body=1.-smoothstep(11.,15.,abs(mid));
        base=mix(base,T*Q.w,lime(T)*tip*body);
      }
      c=mix(base,A,Q.z);
    }
  }
  c*=1.+slope*.55;
  c*=uLight;
  o=vec4(c*cov,cov);
}`;

  var canvas, gl, U = {}, prog, raf = 0, done = false, touched = [];
  var hero = document.querySelector('.hero-visual'), photo = hero && hero.querySelector('img');
  var h1 = document.getElementById('hero-title');
  var lead = document.querySelector('.hero .eyebrow'), tail = document.querySelector('.hero-summary');

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function smooth(x) { return x * x * (3 - 2 * x); }
  function out3(x) { return 1 - Math.pow(1 - x, 3); }
  // 천천히 떼고 길게 내려앉는 곡선
  function glide(x) { return x < .3 ? 12.108 * x * x * x : 1 - 2.263 * Math.pow(1 - x, 3.4); }

  function style(el, o, y) {
    if (!el) return;
    if (touched.indexOf(el) < 0) touched.push(el);
    el.style.opacity = o;
    if (y !== undefined) el.style.transform = 'translateY(' + y.toFixed(2) + 'px)';
  }

  var LISTEN = [['pointerdown', onDown], ['pointerup', onUp], ['pointercancel', skip], ['pointermove', onMove],
    ['wheel', skip], ['scroll', onScroll], ['keydown', skip], ['resize', skip], ['hashchange', skip], ['pagehide', skip]];
  function listen(on) {
    LISTEN.forEach(function (l) { window[on ? 'addEventListener' : 'removeEventListener'](l[0], l[1], { passive: true, capture: true }); });
  }

  function finish(quick) {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    listen(false);
    touched.forEach(function (el) { el.style.opacity = ''; el.style.transform = ''; if (!el.getAttribute('style')) el.removeAttribute('style'); });
    root.classList.remove('opening-wait', 'opening-hold');
    root.classList.remove('opening-on');
    document.dispatchEvent(new CustomEvent('opening-end', { detail: hand.used && !hand.finger ? { x: hand.tx, y: hand.ty } : null }));
    if (!canvas) return;
    var c = canvas, g = gl;
    canvas = null;
    if (quick) c.classList.add('is-leaving');
    setTimeout(function () {
      c.remove();
      var x = g && g.getExtension('WEBGL_lose_context');
      if (x) x.loseContext();
    }, quick ? 200 : 0);
  }
  function skip() { finish(true); }
  function onScroll() { if (window.scrollY > 1) skip(); }

  // 마우스는 누르면 바로 넘어가고, 손가락은 대고 있는 동안 천이 반응하다가 떼면 넘어간다.
  var hand = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, on: 0, p: 0, used: false };
  function onMove(e) {
    hand.finger = e.pointerType === 'touch';
    hand.tx = e.clientX; hand.ty = e.clientY; hand.on = 1;
    if (!hand.used) { hand.x = hand.tx; hand.y = hand.ty; hand.used = true; }
  }
  function onDown(e) { if (e.pointerType !== 'touch') return skip(); onMove(e); hand.p = .5; }
  function onUp(e) { skip(); }

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  function texture(unit, img) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  }

  function setup(cloth) {
    canvas = document.createElement('canvas');
    canvas.className = 'opening-cloth';
    canvas.setAttribute('aria-hidden', 'true');
    gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
    if (!gl) throw 0;
    prog = gl.createProgram();
    shader(gl.VERTEX_SHADER, VERT); shader(gl.FRAGMENT_SHADER, FRAG);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw 0;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var q = gl.getAttribLocation(prog, 'q');
    gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
    ['uA', 'uB', 'uView', 'uPx', 'uRect', 'uMap', 'uLod', 'uLight', 'uWave', 'uTime', 'uEdge', 'uFront', 'uTug', 'uHand', 'uPress', 'uS', 'uQ', 'uE']
      .forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    texture(0, photo); texture(1, cloth);
    gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
    gl.uniform4fv(U.uS, new Float32Array([].concat.apply([], ST)));
    gl.uniform1fv(U.uE, new Float32Array(ST.map(function (s, i) {
      var n = ST[i + 1];
      return n ? ((s[2] + n[0]) * DIR[0] + (s[3] + n[1]) * DIR[1]) / 2 : 1e5;
    })));
    canvas.addEventListener('webglcontextlost', function () { finish(false); });
    document.body.appendChild(canvas);
  }

  // object-fit: cover와 같은 계산
  function fit(x, y, w, h, ox, oy, zoom) {
    var s = Math.max(w, h) / N * zoom;
    return [x + (w - N * s) * ox, y + (h - N * s) * oy, s];
  }

  function play() {
    var W = root.clientWidth, H = window.innerHeight, phone = matchMedia('(max-width: 760px)').matches;
    // 시간표(ms)
    var K = phone
      ? { sew: 130, sewn: 900, one: 210, go: 1040, land: 1760, end: 1880 }
      : { sew: 170, sewn: 1290, one: 240, go: 1420, land: 2270, end: 2400 };
    var px = Math.min(window.devicePixelRatio || 1, 2);
    var pos = getComputedStyle(photo).objectPosition.split(' ').map(function (v) { return parseFloat(v) / 100; });
    var big = fit(0, 0, W, H, .5, .5, 1);
    var shown = function (s) {
      var x = big[0] + (s[0] + s[2]) / 2 * big[2], y = big[1] + (s[1] + s[3]) / 2 * big[2];
      return x > 0 && x < W && y > 0 && y < H;
    };
    // 화면에 보이는 첫 땀부터 시작. 처음 몇 땀은 또박또박, 뒤로 갈수록 재봉틀처럼 빨라진다.
    var a = 0, b = ST.length - 1;
    while (a < b && !shown(ST[a])) a++;
    while (b > a && !shown(ST[b])) b--;
    var at = ST.map(function (s, i) {
      if (i < a) return -1e4;
      var k = (i - a) / Math.max(1, b - a);
      return K.sew + (K.sewn - K.sew) * (k <= 1 ? Math.pow(k, .7) : 1 + (k - 1) * .55);
    });
    var clock = 0, prev = 0, born = 0, slow = 0, frames = 0, state = new Float32Array(64);

    function size() { canvas.width = Math.round(W * px); canvas.height = Math.round(H * px); gl.viewport(0, 0, canvas.width, canvas.height); }
    size();

    function frame(now) {
      if (done) return;
      try {
        var dt = prev ? now - prev : 0; prev = now;
        // 느린 기기에서는 처음 몇 장을 재 보고 해상도를 낮춘다
        if (dt && ++frames <= 14) { if (dt > 26) slow++; if (slow === 5 && px > 1) { px = 1; size(); } }
        clock += Math.min(dt, 100);
        born = born || now;
        if (now - born > K.end + 900) return finish(true); // 아무리 느려도 오래 붙잡지 않음
        var t = clock;
        if (t >= K.end) return finish(false);

        var box = hero.getBoundingClientRect();
        var g = glide(seg(t, K.go, K.land)), z = 1.075 - .035 * smooth(seg(t, 0, K.go));
        var m0 = fit(0, 0, W, H, .5, .5, z), m1 = fit(box.left, box.top, box.width, box.height, pos[0], pos[1], 1);
        var mix = function (p, q) { return p + (q - p) * g; };
        var map = [mix(m0[0], m1[0]), mix(m0[1], m1[1]), mix(m0[2], m1[2])];

        var front = 0, tug = 0;
        for (var i = 0; i < 16; i++) {
          var u = clamp((t - at[i]) / K.one), o = i * 4;
          var pull = seg(u, .36, .8), left = Math.exp(-5.2 * pull) * Math.cos(pull * 6.2) * (1 - pull);
          state[o] = u <= 0 ? 0 : 1.2 * out3(seg(u, 0, .48));           // 실 끝이 다음 바늘 자리까지
          state[o + 1] = 17 * smooth(seg(u, 0, .3)) * left;             // 떠 있던 실이 당겨져 붙음
          state[o + 2] = smooth(seg(u, .72, 1));                        // 이미지 속 실로 완전히 넘어감
          state[o + 3] = 1 + .32 * (1 - seg(u, .4, 1));
          if (u > 0) { front = ST[i][2] * DIR[0] + ST[i][3] * DIR[1]; tug = Math.sin(Math.PI * seg(u, .2, 1)); }
        }

        // 물결: 박는 동안 잔잔하게, 마지막 땀이 당겨진 뒤 한 번 크게, 자리를 찾으며 가라앉음
        var settle = 1 - smooth(seg(t, K.go + (K.land - K.go) * .35, K.land - 30));
        var wave = (.2 * smooth(seg(t, 0, 500)) + .8 * smooth(seg(t, K.sewn - 160, K.go + 90))) * settle;

        var ease = 1 - Math.exp(-dt / 70), ox = hand.x, oy = hand.y;
        hand.x += (hand.tx - hand.x) * ease; hand.y += (hand.ty - hand.y) * ease;
        var f = 1 - Math.exp(-dt / 110), lim = function (v) { return Math.max(-46, Math.min(46, v)); };
        if (dt) {
          hand.vx += (lim((hand.x - ox) / dt * 34) - hand.vx) * f;
          hand.vy += (lim((hand.y - oy) / dt * 34) - hand.vy) * f;
          hand.p += (hand.on - hand.p) * f;
        }

        gl.uniform2f(U.uView, W, H); gl.uniform1f(U.uPx, px);
        gl.uniform4f(U.uRect, box.left * g, box.top * g, mix(W, box.width), mix(H, box.height));
        gl.uniform3fv(U.uMap, map);
        gl.uniform1f(U.uLod, Math.max(0, -Math.log2(map[2] * px) - (.35 + .65 * g)));
        gl.uniform1f(U.uLight, .06 + .94 * out3(seg(t, 0, 420)));
        gl.uniform1f(U.uWave, wave); gl.uniform1f(U.uTime, t / 1000);
        gl.uniform1f(U.uEdge, 7 * Math.sin(Math.PI * clamp(g)) * settle);
        gl.uniform1f(U.uFront, front); gl.uniform1f(U.uTug, tug * settle);
        gl.uniform4f(U.uHand, (hand.x - map[0]) / map[2], (hand.y - map[1]) / map[2], hand.vx * settle, hand.vy * settle);
        gl.uniform1f(U.uPress, hand.p * settle);
        gl.uniform4fv(U.uQ, state);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        // 도착한 뒤에는 똑같은 사진 위에서 옷감 층만 걷는다
        canvas.style.opacity = 1 - seg(t, K.land + 10, K.end - 16);

        // 제목: 옷감이 지나간 자리에서 "상품에서" → "브랜드까지."
        var span = K.land - K.go, r1 = out3(seg(t, K.go + span * .34, K.land - 20)), r2 = out3(seg(t, K.go + span * .5, K.end - 20));
        style(h1, r1, 26 * (1 - r1));
        style(h1.querySelector('span'), r2);
        style(lead, r1);
        style(tail, r2);

        if (frames < 3) root.classList.remove('opening-wait', 'opening-hold');
        raf = requestAnimationFrame(frame);
      } catch (e) { finish(false); }
    }
    raf = requestAnimationFrame(frame);
  }

  function whenVisible(fn) {
    if (!document.hidden) return fn();
    root.classList.add('opening-hold'); // 뒤에 열린 탭은 볼 때까지 기다림
    document.addEventListener('visibilitychange', function v() {
      if (!document.hidden) { document.removeEventListener('visibilitychange', v); fn(); }
    });
  }

  if (!hero || !photo || !h1) return finish(false);
  listen(true);
  var cloth = new Image();
  cloth.src = CLOTH_SRC;
  var late = new Promise(function (_, no) { setTimeout(no, 1500); });
  Promise.race([Promise.all([photo.decode(), cloth.decode(), document.fonts ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 500); })]) : 0]), late])
    .then(function () {
      whenVisible(function () {
        if (done) return;
        if (window.scrollY > 1) return finish(false);
        try { setup(cloth); play(); } catch (e) { finish(false); }
      });
    }, function () { finish(false); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && raf) finish(false); });
})();

/* 첫 화면 사진: 마우스나 손가락이 닿은 자리만 옷감이 움직인다.
   움직이지 않는 곳은 투명해서 원래 사진이 그대로 보이고, 가만히 있으면 그리지 않는다. */
(function () {
  'use strict';
  var box = document.querySelector('.hero-visual'), photo = box && box.querySelector('img');
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  if (!photo || !window.WebGL2RenderingContext || !window.IntersectionObserver || !window.ResizeObserver || !calm) return;

  var VERT = '#version 300 es\nin vec2 q;void main(){gl_Position=vec4(q,0.,1.);}';
  var FRAG = `#version 300 es
precision highp float;
uniform sampler2D uA;
uniform vec2 uView;     // 칸 크기(장치 px)
uniform vec3 uMap;      // 이미지 왼쪽 위와 배율(장치 px)
uniform float uLod,uR,uPress,uStir,uTime;
uniform vec4 uHand;     // 손 위치, 끌리는 정도(이미지 px)
out vec4 o;
const vec2 DIR=vec2(.788,-.6157), UPV=vec2(-.6157,-.788);
vec3 tx(vec2 p){return textureLod(uA,p/1080.,uLod).rgb;}
vec3 cr(vec2 p){
  if(uLod>0.)return tx(p);
  vec2 c=floor(p-.5)+.5,f=p-c;
  vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
  vec2 w=w1+w2,m=c+w2/w,a=c-1.,b=c+2.;
  vec3 r=tx(m)*w.x*w.y+tx(vec2(a.x,m.y))*w0.x*w.y+tx(vec2(b.x,m.y))*w3.x*w.y+tx(vec2(m.x,a.y))*w.x*w0.y+tx(vec2(m.x,b.y))*w.x*w3.y;
  return max(r/(w.x*w.y+(w0.x+w3.x)*w.y+w.x*(w0.y+w3.y)),0.);
}
void main(){
  vec2 p=(vec2(gl_FragCoord.x,uView.y-gl_FragCoord.y)-uMap.xy)/uMap.z;
  vec2 r=(p-uHand.xy)/uR; float q=dot(r,r),g=exp(-q),wide=exp(-q*.22),k=uR/200.;
  // 손에서 퍼지는 물결과, 박음질 방향으로 지나가는 주름
  float l=sqrt(q+.02),f1=l*5.2-uTime*8.,f2=dot(p,DIR)*.0105/k+dot(p,UPV)*.0035/k-uTime*6.;
  vec2 d=-uHand.zw*g + r*uR*g*uPress*.17
        +(r/l*cos(f1)*7.*smoothstep(0.,.5,l)+(DIR*.62+UPV*.4)*cos(f2)*9.)*k*wide*uStir;
  float slope=dot(r,vec2(.6,.8))*g*uPress*1.15+dot(uHand.zw,DIR)*g*.012/k+(cos(f1)*.4+cos(f2)*.5)*wide*uStir;
  // 이미지 끝에서는 덜 움직여 가장자리 바깥이 비치지 않음
  vec2 e=smoothstep(vec2(0.),vec2(60.),min(p,1080.-p)); d*=min(e.x,e.y);
  float a=smoothstep(0.,1.2,length(d)+abs(slope)*8.);
  if(a<=0.){o=vec4(0.);return;}
  o=vec4(clamp(cr(p+d)*(1.+slope*.55),0.,1.)*a,a);
}`;

  var canvas, gl, U = {}, dead = false, seen = false, stale = true, raf = 0, prev = 0, time = 0;
  var map = [0, 0, 1], scale = 1, W = 0, H = 0;
  var s = { on: 0, tx: 0, ty: 0, x: 0, y: 0, press: 0, stir: 0, dx: 0, dy: 0, ux: 0, uy: 0 };

  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function rest() {
    stop();
    s.on = s.press = s.stir = s.dx = s.dy = s.ux = s.uy = 0;
    if (gl && !dead) gl.clear(gl.COLOR_BUFFER_BIT);
  }
  function kill() { stop(); dead = true; if (canvas) canvas.remove(); }

  function setup() {
    if (canvas || dead) return;
    try {
      canvas = document.createElement('canvas');
      canvas.className = 'hero-cloth';
      gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
      if (!gl) throw 0;
      var prog = gl.createProgram();
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (x) {
        var h = gl.createShader(x[0]); gl.shaderSource(h, x[1]); gl.compileShader(h); gl.attachShader(prog, h);
      });
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw 0;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var q = gl.getAttribLocation(prog, 'q');
      gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
      ['uView', 'uMap', 'uLod', 'uR', 'uPress', 'uStir', 'uTime', 'uHand'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photo);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      canvas.addEventListener('webglcontextlost', kill);
      box.appendChild(canvas);
    } catch (e) { kill(); }
  }

  // 사진의 object-fit: cover와 같은 자리
  function measure() {
    stale = false;
    var px = Math.min(window.devicePixelRatio || 1, 3), at = getComputedStyle(photo).objectPosition.split(' ').map(parseFloat);
    var r = photo.getBoundingClientRect(); W = r.width; H = r.height;
    canvas.width = Math.round(W * px); canvas.height = Math.round(H * px);
    scale = Math.max(W, H) / 1080;
    map = [(W - 1080 * scale) * at[0] / 100, (H - 1080 * scale) * at[1] / 100];
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uView, canvas.width, canvas.height);
    gl.uniform3f(U.uMap, map[0] * px, map[1] * px, scale * px);
    gl.uniform1f(U.uLod, Math.max(0, -Math.log2(scale * px) - 1));
    gl.uniform1f(U.uR, Math.max(70, Math.min(115, W * .24)) / scale);
  }

  function frame(now) {
    raf = 0;
    if (dead) return;
    if (stale) measure();
    var dt = prev ? Math.min(50, now - prev) : 16; prev = now; time += dt / 1000;
    var ease = 1 - Math.exp(-dt / 60), ox = s.x, oy = s.y, lim = function (v) { return Math.max(-44, Math.min(44, v)); };
    s.x += (s.tx - s.x) * ease; s.y += (s.ty - s.y) * ease;
    var vx = lim((s.x - ox) / dt * 40), vy = lim((s.y - oy) / dt * 40);
    // 끌린 옷감은 용수철처럼 조금 되돌아 흔들리다 멈춤
    for (var left = dt; left > 0; left -= 8) {
      var h = Math.min(8, left) / 1000;
      s.ux += ((vx - s.dx) * 130 - s.ux * 9) * h; s.uy += ((vy - s.dy) * 130 - s.uy * 9) * h;
      s.dx += s.ux * h; s.dy += s.uy * h;
    }
    s.stir += Math.min(1, Math.hypot(vx, vy) / 26) * (1 - s.stir) * (1 - Math.exp(-dt / 130));
    s.stir = Math.max(0, s.stir * Math.exp(-dt / 620) - dt * .00022); // 2초쯤 뒤 완전히 잠잠
    s.press += (s.on - s.press) * (1 - Math.exp(-dt / (s.on ? 130 : 260)));
    var still = s.stir < .004 && Math.abs(s.press - s.on) < .004 && Math.abs(s.dx) + Math.abs(s.dy) < .06 &&
      Math.abs(s.ux) + Math.abs(s.uy) < .6 && Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) < .15;
    if (still && !s.on) return rest();
    if (still) { s.stir = 0; s.press = 1; }
    gl.uniform1f(U.uPress, s.press); gl.uniform1f(U.uStir, s.stir); gl.uniform1f(U.uTime, time);
    gl.uniform4f(U.uHand, (s.x - map[0]) / scale, (s.y - map[1]) / scale, s.dx / scale * .7, s.dy / scale * .7);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still) raf = requestAnimationFrame(frame); // 손이 멈춰 있으면 마지막 그림을 둔 채 쉼
  }
  function wake() { if (!raf && canvas && !dead) { prev = 0; raf = requestAnimationFrame(frame); } }

  function touch(x, y) {
    if (calm.matches || !seen || document.hidden || document.documentElement.classList.contains('opening-on')) return;
    if (!canvas) { if (!photo.complete || !photo.naturalWidth) return; setup(); }
    if (dead) return;
    var r = box.getBoundingClientRect();
    x -= r.left; y -= r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return leave();
    s.tx = x; s.ty = y;
    if (s.press < .02) { s.x = x; s.y = y; }
    s.on = 1; wake();
  }
  function leave() { if (s.on) { s.on = 0; wake(); } }

  var quiet = { passive: true };
  ['pointerenter', 'pointermove'].forEach(function (n) {
    box.addEventListener(n, function (e) { if (e.pointerType !== 'touch') touch(e.clientX, e.clientY); }, quiet);
  });
  box.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') leave(); }, quiet);
  // 손가락: 듣기만 하고 스크롤은 브라우저에 맡긴다
  ['touchstart', 'touchmove'].forEach(function (n) {
    box.addEventListener(n, function (e) { if (e.touches.length === 1) touch(e.touches[0].clientX, e.touches[0].clientY); else leave(); }, quiet);
  });
  ['touchend', 'touchcancel'].forEach(function (n) { box.addEventListener(n, leave, quiet); });
  document.addEventListener('opening-end', function (e) { if (e.detail) touch(e.detail.x, e.detail.y); });

  new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; if (!seen) rest(); }).observe(box);
  new ResizeObserver(function () { stale = true; if (s.on || raf) rest(); }).observe(box);
  document.addEventListener('visibilitychange', function () { if (document.hidden) rest(); });
  if (calm.addEventListener) calm.addEventListener('change', rest);

  // 처음 만질 때 멈칫하지 않도록 한가할 때 준비
  function ready() {
    if (document.documentElement.classList.contains('opening-on')) return document.addEventListener('opening-end', ready, { once: true });
    (window.requestIdleCallback || setTimeout)(function () { if (!calm.matches && photo.naturalWidth) setup(); });
  }
  if (document.readyState === 'complete') ready(); else window.addEventListener('load', ready);
})();
