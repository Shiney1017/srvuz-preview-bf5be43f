/* Additive scroll-story mode (home page): when the page posts `story`, the glass asset is placed and turned by
   the page's scroll timeline instead of the stage logic, and door words take optional ry/rx/sc/dy from scroll.
   Without a `story` message every code path below is the original engine, unchanged. */
/* Optical GL worker. Same reference scene as the supplied HTML.
   PMREM and transmission run off the main thread so the wordmark can paint. */
try { importScripts('three-0.149.0.min.js?v=4'); }
catch (err) {
  postMessage({ type: 'fail', message: String(err && err.message || err) });
  throw err;
}
try { importScripts('optical-glyphs.js?v=4'); }
catch (err) { /* door words stay on the CSS fallback */ }
const T = self.THREE;
const KEY = [
  { rx: 0.20, ry: -0.62, rz: 0.00, bw: 3.15, bh: 2.55, fw: 0.80, fh: 0.70, zoom: 1 },
  { rx: 0.19, ry: -0.52, rz: 0.00, bw: 3.45, bh: 1.50, fw: 1.02, fh: 0.80, zoom: 1 },
  { rx: 0.34, ry: -0.66, rz: 0.17, bw: 3.95, bh: 2.45, fw: 0.90, fh: 0.70, zoom: 1.35 },
  { rx: 0.15, ry: -0.36, rz: 0.00, bw: 3.75, bh: 1.75, fw: 0.94, fh: 0.98, zoom: 1 },
  { rx: 0.13, ry: -0.62, rz: 0.00, bw: 2.05, bh: 3.30, fw: 1.04, fh: 0.80, zoom: 1 },
  { rx: 0.36, ry: -0.78, rz: 0.00, bw: 3.35, bh: 2.85, fw: 0.94, fh: 0.90, zoom: 0.92 }
];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
const S = {
  vw: 1, vh: 1, sy: 0, dpr: 1, lowPower: false, reduce: false, frozen: false, hidden: false,
  wanted: ['house'],
  slots: [], centers: [],
  marks: { hero: { x: 0, y: 0, w: 0, h: 0 }, foot: { x: 0, y: 0, w: 0, h: 0 } },
  pointer: { x: -9999, y: -9999, nx: 0, ny: 0, on: false },
  trio: []
};
let offscreen = null, api = null, inkSent = false, focus = null, raf = 0, last = 0;

function applyState(m) {
  if (m.vw) S.vw = m.vw;
  if (m.vh) S.vh = m.vh;
  if (m.sy != null) S.sy = m.sy;
  if (m.dpr) S.dpr = m.dpr;
  if (m.slots) S.slots = m.slots;
  if (m.centers) S.centers = m.centers;
  if (m.marks) S.marks = m.marks;
  if (m.pointer) S.pointer = m.pointer;
  if (m.reduce != null) S.reduce = m.reduce;
  if (m.frozen != null) S.frozen = m.frozen;
  if (m.hidden != null) S.hidden = m.hidden;
  if (m.wanted) S.wanted = m.wanted;
  if (m.terminal) S.terminal = m.terminal;
  if (m.doorWords) S.doorWords = m.doorWords;
  if (m.doorPage != null) S.doorPage = !!m.doorPage;
  if (m.trio) S.trio = m.trio;
  if ('story' in m) S.story = m.story;
}

self.onmessage = (ev) => {
  const m = ev.data;
  if (m.type === 'init') {
    offscreen = m.canvas;
    applyState(m);
    try { boot(); }
    catch (err) { postMessage({ type: 'fail', message: String(err && err.message || err) }); }
    return;
  }
  if (m.type === 'state') {
    const prev = S.vw + 'x' + S.vh + 'x' + S.dpr;
    applyState(m);
    if (api && prev !== S.vw + 'x' + S.vh + 'x' + S.dpr) api.resize();
    if (!S.hidden && self.__wake) self.__wake();
  }
};

function boot() {
  let localKey = null;
  let dpr = Math.min(S.dpr || 1, 2);
  const canvas = offscreen;
  const renderer = new T.WebGLRenderer({ canvas, antialias: !S.lowPower, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!S.doorPage });
  const glCtx = renderer.getContext();
  if (!glCtx || glCtx.isContextLost()) { postMessage({ type: 'fail', message: 'no webgl context' }); return; }
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.setPixelRatio(dpr);
  const scene = new T.Scene();
  const FOV = 24, CAM_Z = 14;
  // Words sit near z=0 with the camera at z=14. A 0.1–60 frustum quantizes a
  // 16-bit phone depth buffer into bands across those faces.
  const camera = new T.PerspectiveCamera(FOV, 1, 1, 40);
  camera.position.set(0, 0, CAM_Z);
  const visH = 2 * Math.tan(FOV * Math.PI / 360) * CAM_Z;
  (() => {
    const env = new T.Scene(), box = new T.BoxGeometry(1, 1, 1);
    const add = (hex, k, p, s, back) => {
      const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k), side: back ? T.BackSide : T.FrontSide }));
      m.position.set(p[0], p[1], p[2]); m.scale.set(s[0], s[1], s[2]); env.add(m);
    };
    add(0xc9d1d8, 0.5, [0, 0, 0], [34, 22, 34], true);
    add(0xffffff, 1.7, [0, 10.4, 2], [15, .2, 11]);
    add(0xffffff, 1.5, [-13, 2, 5], [.2, 11, 5]);
    add(0xeef3ff, 1.0, [13, -1, -3], [.2, 12, 3]);
    add(0xffffff, 0.75, [0, 1, 16], [12, 7, .2]);
    add(0x0b1013, 1, [-7, 0, -16], [3.2, 20, .2]);
    add(0x0b1013, 1, [8, 0, -16], [2.2, 20, .2]);
    add(0x10171b, 1, [0, -10.6, 0], [34, .2, 34]);
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.035).texture;
    pm.dispose();
  })();
  const key = new T.DirectionalLight(0xffffff, 0.55); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new T.DirectionalLight(0xe8efff, 0.3); rim.position.set(5, 2, -4); scene.add(rim);
  const wordCanvas = new OffscreenCanvas(16, 16);
  const wordTex = new T.CanvasTexture(wordCanvas);
  wordTex.minFilter = T.LinearMipmapLinearFilter; wordTex.magFilter = T.LinearFilter; wordTex.generateMipmaps = true;
  wordTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  function drawWord() {
    const W = S.lowPower ? 2048 : 3072, pad = Math.round(W * 0.012);
    const ctx = wordCanvas.getContext('2d');
    const family = '"Instrument Serif", Georgia, serif';
    ctx.font = '400 400px ' + family;
    const m = ctx.measureText('SRVUZ');
    const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const k = (W - pad * 2) / inkW, fs = 400 * k, H = Math.ceil(inkH * k + pad * 2);
    wordCanvas.width = W; wordCanvas.height = H;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.font = '400 ' + fs + 'px ' + family; ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('SRVUZ', pad + m.actualBoundingBoxLeft * k, pad + m.actualBoundingBoxAscent * k);
    wordTex.needsUpdate = true;
    postMessage({ type: 'aspect', value: (W / H).toFixed(4) });
  }

  /* --- background: alabaster, caustic light, wordmark with lens settle, core shadow --- */
  const bgU = {
    uRes: { value: new T.Vector2(1, 1) }, uTime: { value: 0 }, uScroll: { value: 0 },
    uWord: { value: wordTex }, uRectA: { value: new T.Vector4() }, uRectB: { value: new T.Vector4() },
    uSettle: { value: 1 }, uInk: { value: 0 },
    uPointer: { value: new T.Vector2(-9999, -9999) }, uPointerR: { value: 160 },
    uCore: { value: new T.Vector4() }
  };
  const bg = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: bgU, depthWrite: false, depthTest: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: `
      uniform vec2 uRes; uniform float uTime; uniform float uScroll;
      uniform sampler2D uWord; uniform vec4 uRectA; uniform vec4 uRectB;
      uniform float uSettle; uniform float uInk;
      uniform vec2 uPointer; uniform float uPointerR;
      uniform vec4 uCore;

      vec3 s2l(vec3 c){ return mix(c/12.92, pow((c+0.055)/1.055, vec3(2.4)), step(0.04045, c)); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }

      // interference of refracted light on a matte surface
      float caustic(vec2 uv, float t){
        vec2 p = mod(uv*6.28318530718, 6.28318530718) - 250.0;
        vec2 i = p; float c = 1.0; const float inten = 0.005;
        for (int n = 0; n < 4; n++){
          float tt = t * (1.0 - (3.5 / float(n+1)));
          i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
          c += 1.0/length(vec2(p.x/(sin(i.x+tt)/inten), p.y/(cos(i.y+tt)/inten)));
        }
        c /= 4.0; c = 1.17 - pow(c, 1.4);
        return pow(abs(c), 8.0);
      }

      vec3 word(vec2 px, vec4 r){
        if (r.z < 1.0) return vec3(0.0);
        vec2 c = r.xy + 0.5*r.zw;
        vec2 dp = px - uPointer;
        float g = exp(-dot(dp,dp)/(uPointerR*uPointerR));
        vec2 d = (px - c)/r.w;
        float rr = dot(d,d);
        float lens = uSettle*(0.44*exp(-rr*0.7) + 0.07*sin(rr*5.0 - uSettle*11.0)*exp(-rr*0.6));
        vec3 a = vec3(0.0);
        for (int k = 0; k < 3; k++){
          float m = 1.0 + 0.085*float(k);
          vec2 q = px - dp*g*0.2*m;
          q = c + (q - c)*(1.0 - lens*m);
          vec2 uv = (q - r.xy)/r.zw;
          float inside = step(0.0,uv.x)*step(uv.x,1.0)*step(0.0,uv.y)*step(uv.y,1.0);
          float s = texture2D(uWord, vec2(uv.x, 1.0-uv.y), uSettle*4.5).r * inside;
          if (k == 0) a.r = s; else if (k == 1) a.g = s; else a.b = s;
        }
        return a;
      }

      void main(){
        vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
        vec2 uv = px/uRes;
        vec3 col = mix(vec3(0.953,0.961,0.973), vec3(0.914,0.933,0.953), smoothstep(0.0,1.0,uv.y*0.8 + uv.x*0.2));

        vec2 q = px/uRes.y + vec2(0.0, uScroll*0.00022);
        float c1 = caustic(q*0.62 + vec2(0.13,0.4), uTime*0.16 + 23.0);
        float c2 = caustic(q*0.29 + vec2(3.7,1.9), uTime*0.10 + 7.0);
        float light = clamp(c1*0.65 + c2*0.55, 0.0, 1.4);
        col *= mix(vec3(0.958,0.966,0.978), vec3(1.0), smoothstep(0.0,0.35,light));
        col += light*vec3(0.062,0.060,0.056);

        vec3 a = clamp(word(px, uRectA) + word(px, uRectB), 0.0, 1.0)*uInk;
        vec3 ink = vec3(0.059,0.090,0.102);
        col = mix(col, ink + light*0.05, a);

        if (uCore.z > 1.0){
          float mn = min(uCore.z, uCore.w);
          vec2 l = px - uCore.xy - vec2(mn*0.5, mn*0.8);
          float rad = mn*0.6;
          vec2 dd = abs(l) - vec2(uCore.w, uCore.z) + rad;
          float sd = length(max(dd,0.0)) + min(max(dd.x,dd.y),0.0) - rad;
          float blur = mn*1.1;
          float sh = 1.0 - smoothstep(-blur*0.7, blur, sd);
          col *= mix(vec3(1.0), vec3(0.845,0.872,0.905), sh*0.8);
          vec2 e = l/vec2(uCore.w, uCore.z);
          col += exp(-dot(e,e)*2.6)*sh*vec3(0.07,0.068,0.062);
        }

        col += (hash(px + fract(uTime)) - 0.5)/255.0;
        gl_FragColor = vec4(s2l(clamp(col,0.0,1.0)), 1.0);
        #include <encodings_fragment>
      }`
  }));
  bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);

  /* --- glass assets: house, car, jet, yacht, commercial tower, lawn mower --- */
  const coreOuter = new T.Group(), coreInner = new T.Group();
  coreOuter.add(coreInner); scene.add(coreOuter);
  // Terminal inset uses the same scene, lights, and materials. Built on first view.
  const termOuter = new T.Group(), termInner = new T.Group();
  termOuter.add(termInner); termOuter.visible = false; scene.add(termOuter);
  // SRVUZ ONE trio reuses these builders, materials, and lights. Built on first view.
  const trioRoot = new T.Group();
  scene.add(trioRoot);

  // brushed titanium: fine machined grain
  const brush = new OffscreenCanvas(16, 16); brush.width = 256; brush.height = 512;
  (() => {
    const c = brush.getContext('2d'); c.fillStyle = '#9a9a9a'; c.fillRect(0, 0, 256, 512);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) {
      const y = rnd() * 512, v = rnd() > 0.5 ? 255 : 0;
      c.strokeStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.04 + rnd() * 0.16).toFixed(3) + ')';
      c.lineWidth = 0.4 + rnd() * 1.4; c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke();
    }
  })();
  const brushTex = new T.CanvasTexture(brush); brushTex.wrapS = brushTex.wrapT = T.RepeatWrapping; brushTex.repeat.set(1, 2);
  brushTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const titanium = new T.MeshStandardMaterial({ color: 0xb7bbc0, metalness: 1, roughness: 0.6, roughnessMap: brushTex, bumpMap: brushTex, bumpScale: 0.003, envMapIntensity: 1.25, side: T.DoubleSide });
  const titaniumDark = new T.MeshStandardMaterial({ color: 0x565c62, metalness: 1, roughness: 0.34, envMapIntensity: 1.1, side: T.DoubleSide });
  const obsidianMat = new T.MeshStandardMaterial({ color: 0x0c1215, metalness: 0.5, roughness: 0.28, envMapIntensity: 1.2 });
  const glassMat = new T.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 0.96, ior: 1.52, thickness: 0.75,
    clearcoat: 1.0, clearcoatRoughness: 0.03, attenuationColor: new T.Color(0xcfdde7), attenuationDistance: 2.4,
    specularIntensity: 1, envMapIntensity: 1.15
  });
  const wordGlass = new T.MeshPhysicalMaterial({
    color: 0x2a353e, metalness: 0.04, roughness: 0.62, transmission: 0, ior: 1.5, thickness: 0.4,
    clearcoat: 0.08, clearcoatRoughness: 0.55, specularIntensity: 0.2, envMapIntensity: 0.04
  });
  const wordMetal = titanium.clone();
  wordMetal.color = new T.Color(0x8d969e);
  wordMetal.roughness = 0.48;
  wordMetal.metalness = 1;
  wordMetal.envMapIntensity = 0.28;
  // The shared titanium brush is thousands of horizontal strokes. ExtrudeGeometry
  // UVs are the glyph XY, so those strokes alias into moiré across a letter.
  wordMetal.roughnessMap = null;
  wordMetal.bumpMap = null;
  wordMetal.bumpScale = 0;
  wordMetal.side = T.FrontSide;
  wordMetal.precision = 'highp';
  wordMetal.polygonOffset = true;
  wordMetal.polygonOffsetFactor = 1;
  wordMetal.polygonOffsetUnits = 1;
  wordGlass.precision = 'highp';
  wordGlass.polygonOffset = true;
  wordGlass.polygonOffsetFactor = -1;
  wordGlass.polygonOffsetUnits = -1;
  wordGlass.dithering = true;
  wordMetal.dithering = true;
  wordGlass.transparent = true;
  wordMetal.transparent = true;
  wordGlass.opacity = 0;
  wordMetal.opacity = 0;
  let doorFadeAt = 0;
  // The scene env is a handful of flat boxes. Sampled along a bevel it steps into
  // horizontal bands. Words get their own high-res gradient, dithered before PMREM.
  (() => {
    const W = 1024, H = 512, c = new OffscreenCanvas(W, H), g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#f7f8fa');
    grd.addColorStop(0.42, '#d5dde3');
    grd.addColorStop(0.72, '#8e99a1');
    grd.addColorStop(1, '#2c343a');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    const img = g.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = ((i * 13) & 7) - 3;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    g.putImageData(img, 0, 0);
    const src = new T.CanvasTexture(c);
    src.mapping = T.EquirectangularReflectionMapping;
    src.encoding = T.sRGBEncoding;
    const pm = new T.PMREMGenerator(renderer);
    const map = pm.fromEquirectangular(src).texture;
    pm.dispose();
    src.dispose();
    wordGlass.envMap = map;
    wordMetal.envMap = map;
  })();

  const mesh = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); return m; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const cyl = (r, h, n) => new T.CylinderGeometry(r, r, h, n || 40);
  const shapeOf = pts => new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  // profile in XY, extruded along Z and centred on it
  const extrude = (shape, depth, bevel) => {
    const b = bevel === undefined ? 0.03 : bevel;
    const g = new T.ExtrudeGeometry(shape instanceof T.Shape ? shape : shapeOf(shape), { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 28 });
    g.translate(0, 0, -depth / 2); return g;
  };
  // planform in (x, span), laid flat with thickness along Y
  const flat = (pts, thick) => { const g = extrude(pts, thick, 0.008); g.rotateX(Math.PI / 2); return g; };
  const wrap = (kids, ox, oy) => { const inner = new T.Group(), g = new T.Group(); kids.forEach(k => inner.add(k)); inner.position.set(ox, oy, 0); g.add(inner); return g; };

  function buildHouse() {
    const ang = Math.atan2(0.85, 1), sl = Math.hypot(1, 0.85) + 0.3, nx = Math.sin(ang), ny = Math.cos(ang);
    const roof = box(sl, 0.08, 1.8), trim = box(sl + 0.02, 0.07, 0.05), eave = box(0.07, 0.07, 1.86), kids = [
      mesh(extrude([[-1, 0], [1, 0], [1, 1.05], [0, 1.9], [-1, 1.05]], 1.5, 0.035), glassMat),
      mesh(box(2.46, 0.07, 1.96), titanium, 0, -0.07, 0),
      mesh(box(1.88, 0.03, 1.38), titanium, 0, 1.03, 0),                    // attic floor, seen through the walls
      mesh(box(0.34, 0.7, 0.03), titanium, -0.46, 0.35, 0.8),               // door
      mesh(box(0.44, 0.03, 0.03), titanium, 0.42, 0.78, 0.8), mesh(box(0.44, 0.03, 0.03), titanium, 0.42, 0.36, 0.8),
      mesh(box(0.03, 0.45, 0.03), titanium, 0.2, 0.57, 0.8), mesh(box(0.03, 0.45, 0.03), titanium, 0.64, 0.57, 0.8),
      mesh(box(0.02, 0.42, 0.02), titaniumDark, 0.42, 0.57, 0.8), mesh(box(0.42, 0.02, 0.02), titaniumDark, 0.42, 0.57, 0.8),
      mesh(box(0.2, 0.6, 0.2), titanium, 0.56, 1.72, -0.32)                 // chimney
    ];
    [-1, 1].forEach(sd => {
      const px0 = sd * (0.56 + nx * 0.085), py0 = 1.425 + ny * 0.085, rot = -sd * ang;
      const slab = mesh(roof, glassMat, px0, py0, 0); slab.rotation.z = rot; kids.push(slab);
      [-0.9, 0.9].forEach(z => { const t = mesh(trim, titanium, px0, py0, z); t.rotation.z = rot; kids.push(t); });   // gable trim
      kids.push(mesh(eave, titanium, px0 + sd * Math.cos(ang) * sl / 2, py0 - Math.sin(ang) * sl / 2, 0));            // eave
    });
    const ridge = mesh(cyl(0.055, 1.84, 24), titanium, 0, 1.985, 0); ridge.rotation.x = Math.PI / 2; kids.push(ridge);
    return wrap(kids, 0, -0.95);
  }

  function buildCar() {
    const body = new T.Shape();
    body.moveTo(-1.58, 0.2); body.lineTo(-1.27, 0.2); body.absarc(-0.95, 0.2, 0.32, Math.PI, 0, true);
    body.lineTo(0.63, 0.2); body.absarc(0.95, 0.2, 0.32, Math.PI, 0, true);
    body.lineTo(1.5, 0.2); body.lineTo(1.62, 0.3); body.lineTo(1.56, 0.44); body.lineTo(0.62, 0.6);
    body.lineTo(-1.12, 0.66); body.lineTo(-1.52, 0.62); body.lineTo(-1.63, 0.44); body.lineTo(-1.58, 0.2);
    const tyreGeo = new T.TorusGeometry(0.235, 0.05, 14, 48);
    const kids = [
      mesh(extrude(body, 1.24, 0.045), glassMat),
      mesh(extrude([[0.6, 0.63], [0.12, 0.93], [-0.52, 0.95], [-1.1, 0.69]], 0.98, 0.04), glassMat),
      mesh(box(2.5, 0.035, 1.02), titanium, 0, 0.215, 0),                    // floor pan
      mesh(box(0.9, 0.03, 0.03), titaniumDark, 0.1, 0.6, 0.47), mesh(box(0.9, 0.03, 0.03), titaniumDark, 0.1, 0.6, -0.47)
    ];
    [[-0.95, 1], [-0.95, -1], [0.95, 1], [0.95, -1]].forEach(w => {
      const rimW = mesh(cyl(0.225, 0.2, 48), titanium, w[0], 0.2, w[1] * 0.58); rimW.rotation.x = Math.PI / 2; kids.push(rimW);
      kids.push(mesh(tyreGeo, obsidianMat, w[0], 0.2, w[1] * 0.58));
    });
    return wrap(kids, 0, -0.44);
  }

  function buildJet() {
    const P2 = pts => pts.map(p => new T.Vector2(p[0], p[1]));
    const fus = mesh(new T.LatheGeometry(P2([[0, -1.85], [0.05, -1.8], [0.12, -1.55], [0.2, -1.15], [0.245, -0.6], [0.25, 0.5], [0.235, 1.0], [0.19, 1.35], [0.11, 1.6], [0.04, 1.72], [0, 1.75]]), seg), glassMat);
    fus.rotation.z = -Math.PI / 2;
    const spine = mesh(cyl(0.028, 3.1, 16), titaniumDark); spine.rotation.z = Math.PI / 2;
    const kids = [fus, spine,
      mesh(flat([[0.5, 0.16], [-0.34, 1.72], [-0.62, 1.72], [-0.42, 0.16]], 0.05), titanium, 0, -0.06, 0),
      mesh(flat([[0.5, -0.16], [-0.42, -0.16], [-0.62, -1.72], [-0.34, -1.72]], 0.05), titanium, 0, -0.06, 0),
      mesh(extrude([[-1.12, 0.16], [-1.7, 0.92], [-1.96, 0.92], [-1.66, 0.14]], 0.05, 0.008), titanium),
      mesh(flat([[-1.62, 0.02], [-1.9, 0.58], [-2.04, 0.58], [-1.93, 0.02]], 0.035), titanium, 0, 0.93, 0),
      mesh(flat([[-1.62, -0.02], [-1.93, -0.02], [-2.04, -0.58], [-1.9, -0.58]], 0.035), titanium, 0, 0.93, 0)
    ];
    const rib = new T.LatheGeometry(P2([[0.13, -0.012], [0.215, -0.012], [0.215, 0.012], [0.13, 0.012], [0.13, -0.012]]), 48);
    [-0.75, -0.1, 0.55, 1.1].forEach(x => { const r = mesh(rib, titanium, x, 0, 0); r.rotation.z = Math.PI / 2; kids.push(r); });
    [1, -1].forEach(sd => {
      const e = mesh(cyl(0.12, 0.56, 32), titanium, -0.95, 0.2, sd * 0.41); e.rotation.z = Math.PI / 2; kids.push(e);
      const i = mesh(cyl(0.09, 0.58, 32), obsidianMat, -0.95, 0.2, sd * 0.41); i.rotation.z = Math.PI / 2; kids.push(i);
    });
    return wrap(kids, 0.12, -0.36);
  }

  function buildYacht() {
    const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const beam = x => 1 - 0.95 * Math.pow(sm(0.1, 1.8, x), 1.25);
    const hull = extrude([[-1.66, 0.03], [0.1, 0], [0.7, 0], [1.1, 0.02], [1.46, 0.15], [1.8, 0.5], [1.3, 0.49], [0.7, 0.48], [0.1, 0.47], [-1.74, 0.46]], 0.86, 0.035);
    const pos = hull.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) * beam(pos.getX(i)) * (0.58 + 0.42 * clamp(pos.getY(i) / 0.5, 0, 1)));
    hull.computeVertexNormals();
    const xs = [-1.74, -0.6, 0.1, 0.5, 0.9, 1.25, 1.55, 1.78], deck = [];
    xs.forEach(x => deck.push([x, 0.475 * beam(x) + 0.01])); xs.slice().reverse().forEach(x => deck.push([x, -0.475 * beam(x) - 0.01]));
    const kids = [
      mesh(hull, glassMat),
      mesh(flat(deck, 0.03), titanium, 0, 0.535, 0),
      mesh(extrude([[-0.98, 0.56], [0.62, 0.56], [0.3, 0.88], [-0.84, 0.92]], 0.56, 0.03), glassMat),
      mesh(box(1.34, 0.035, 0.68), titanium, -0.3, 0.955, 0),
      mesh(extrude([[-0.66, 0.98], [0.0, 0.98], [-0.13, 1.15], [-0.56, 1.17]], 0.4, 0.025), glassMat),
      mesh(box(0.045, 0.34, 0.045), titanium, -0.52, 1.36, 0), mesh(box(0.34, 0.03, 0.06), titanium, -0.52, 1.52, 0),
      mesh(box(1.9, 0.02, 0.3), titaniumDark, -0.5, 0.26, 0)                 // keel stringer, refracted through the hull
    ];
    return wrap(kids, -0.03, -0.72);
  }

  function buildTower() {
    const kids = [
      mesh(extrude([[-0.6, 0], [0.6, 0], [0.6, 2.5], [-0.6, 2.5]], 1.0, 0.03), glassMat),
      mesh(box(1.52, 0.1, 1.32), titanium, 0, -0.08, 0),
      mesh(box(1.3, 0.05, 1.1), titanium, 0, 2.56, 0),
      mesh(box(0.22, 2.44, 0.22), obsidianMat, 0.16, 1.24, -0.1),            // lift core
      mesh(box(0.52, 0.03, 0.26), titanium, 0, 0.34, 0.66),                  // entrance canopy
      mesh(box(0.34, 0.2, 0.3), titanium, -0.28, 2.69, 0.12), mesh(box(0.34, 0.2, 0.3), titanium, 0.26, 2.69, -0.16),
      mesh(cyl(0.105, 0.03, 32), obsidianMat, -0.28, 2.8, 0.12), mesh(cyl(0.105, 0.03, 32), obsidianMat, 0.26, 2.8, -0.16),
      mesh(cyl(0.012, 0.5, 8), titaniumDark, 0.48, 2.83, 0.38)
    ];
    for (let f = 1; f <= 6; f++) kids.push(mesh(box(1.12, 0.025, 0.92), titanium, 0, f * 0.357, 0));
    return wrap(kids, 0, -1.4);
  }

  function layFlat(shape, thick, bevel) {
    const g = extrude(shape, thick, bevel);
    g.rotateX(Math.PI / 2);
    return g;
  }
  function buildMower() {
    const kids = [];
    const add = (geo, mat, x, y, z) => { const m = mesh(geo, mat, x, y, z); kids.push(m); return m; };
    // Walk-behind push mower. +X is the front. Rear wheels are a bit larger than the front.
    const deck = new T.Shape();
    deck.moveTo(-0.55, -0.62);
    deck.lineTo(0.35, -0.78);
    deck.quadraticCurveTo(0.92, -0.78, 0.92, -0.32);
    deck.lineTo(0.92, 0.32);
    deck.quadraticCurveTo(0.92, 0.78, 0.35, 0.78);
    deck.lineTo(-0.55, 0.62);
    deck.quadraticCurveTo(-0.78, 0, -0.55, -0.62);
    add(layFlat(deck, 0.18, 0.04), glassMat, 0, 0.28, 0);
    const skirt = new T.Shape();
    skirt.moveTo(-0.48, -0.7);
    skirt.lineTo(0.42, -0.86);
    skirt.quadraticCurveTo(1.02, -0.86, 1.02, -0.28);
    skirt.lineTo(1.02, 0.28);
    skirt.quadraticCurveTo(1.02, 0.86, 0.42, 0.86);
    skirt.lineTo(-0.48, 0.7);
    skirt.quadraticCurveTo(-0.86, 0, -0.48, -0.7);
    add(layFlat(skirt, 0.06, 0.015), titanium, 0, 0.16, 0);
    // Compact rounded titanium motor/battery cap, sitting on the deck. Opaque, not a glass cowl.
    const cap = new T.Shape();
    cap.moveTo(-0.18, 0.40);
    cap.quadraticCurveTo(0.06, 0.36, 0.32, 0.42);
    cap.lineTo(0.36, 0.52);
    cap.quadraticCurveTo(0.38, 0.70, 0.12, 0.74);
    cap.quadraticCurveTo(-0.16, 0.72, -0.24, 0.54);
    cap.quadraticCurveTo(-0.26, 0.44, -0.18, 0.40);
    add(extrude(cap, 0.48, 0.045), titanium, 0, 0, 0);
    kids.push(mesh(box(0.22, 0.012, 0.16), titaniumDark, 0.08, 0.71, 0));
    const bag = new T.Shape();
    bag.moveTo(-0.62, 0.36);
    bag.lineTo(-1.18, 0.40);
    bag.quadraticCurveTo(-1.36, 0.82, -1.18, 1.28);
    bag.lineTo(-0.74, 1.22);
    bag.quadraticCurveTo(-0.56, 0.82, -0.62, 0.36);
    add(extrude(bag, 0.66, 0.03), glassMat, 0, 0, 0);
    kids.push(mesh(box(0.52, 0.028, 0.032), titanium, -0.96, 1.26, 0.32));
    kids.push(mesh(box(0.52, 0.028, 0.032), titanium, -0.96, 1.26, -0.32));
    kids.push(mesh(box(0.028, 0.88, 0.032), titanium, -1.22, 0.84, 0.32));
    kids.push(mesh(box(0.028, 0.88, 0.032), titanium, -1.22, 0.84, -0.32));
    kids.push(mesh(box(0.028, 0.028, 0.68), titanium, -1.22, 1.26, 0));
    kids.push(mesh(box(0.04, 0.42, 0.58), titanium, -0.58, 0.52, 0));
    [-1, 1].forEach(sd => {
      const z = sd * 0.46;
      const arm = new T.CatmullRomCurve3([
        new T.Vector3(-0.48, 0.42, z),
        new T.Vector3(-1.05, 0.95, z),
        new T.Vector3(-1.55, 1.45, z * 0.9),
        new T.Vector3(-1.85, 1.78, z * 0.72)
      ]);
      kids.push(mesh(new T.TubeGeometry(arm, 12, 0.034, 6, false), titanium));
    });
    const grip = mesh(cyl(0.03, 0.82, 10), titanium, -1.85, 1.78, 0);
    grip.rotation.x = Math.PI / 2;
    kids.push(grip);
    const bail = mesh(cyl(0.026, 0.72, 10), titanium, -1.68, 1.62, 0);
    bail.rotation.x = Math.PI / 2;
    kids.push(bail);
    [[0.55, 0.18, 0.74], [0.55, 0.18, -0.74]].forEach(w => {
      kids.push(mesh(new T.TorusGeometry(0.15, 0.042, 6, 16), titaniumDark, w[0], w[1], w[2]));
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        const lug = mesh(box(0.05, 0.032, 0.08), titaniumDark, w[0] + Math.cos(a) * 0.175, w[1] + Math.sin(a) * 0.175, w[2]);
        lug.rotation.z = a;
        kids.push(lug);
      }
      const rim = mesh(cyl(0.08, 0.03, 10), titanium, w[0], w[1], w[2]);
      rim.rotation.x = Math.PI / 2;
      kids.push(rim);
    });
    [[-0.42, 0.38, 0.98], [-0.42, 0.38, -0.98]].forEach(w => {
      kids.push(mesh(new T.TorusGeometry(0.36, 0.085, 6, 18), titaniumDark, w[0], w[1], w[2]));
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        const lug = mesh(box(0.09, 0.055, 0.14), titaniumDark, w[0] + Math.cos(a) * 0.41, w[1] + Math.sin(a) * 0.41, w[2]);
        lug.rotation.z = a;
        kids.push(lug);
      }
      const rim = mesh(cyl(0.18, 0.05, 12), titanium, w[0], w[1], w[2]);
      rim.rotation.x = Math.PI / 2;
      kids.push(rim);
    });
    return wrap(kids, 0.05, -0.85);
  }

  const seg = S.lowPower ? 48 : 96;
  const builders = { house: buildHouse, car: buildCar, jet: buildJet, yacht: buildYacht, tower: buildTower, mower: buildMower };
  const order = ['house', 'car', 'jet', 'yacht', 'tower', 'mower'];
  const termBuilt = {};
  const rawWanted = Array.isArray(S.wanted) ? S.wanted : ['house'];
  const wanted = rawWanted.map(name => builders[name] ? name : 'house');
  localKey = wanted.map(name => KEY[order.indexOf(name)]);
  const models = wanted.map(() => null);
  function ensureModel(n) {
    if (n < 0 || n >= wanted.length) return null;
    if (!models[n]) {
      models[n] = builders[wanted[n]]();
      models[n].visible = false;
      coreInner.add(models[n]);
    }
    return models[n];
  }
  ensureModel(0);

  drawWord();

  /* --- sizing --- */
  let k = 1; // world units per CSS px at z = 0
  function resize() {
    renderer.setPixelRatio(dpr);
    renderer.setSize(S.vw, S.vh, false);
    camera.aspect = S.vw / S.vh; camera.updateProjectionMatrix();
    renderer.getDrawingBufferSize(bgU.uRes.value);
    k = visH / S.vh;
  }

  /* --- per-stage target, read live from the DOM slot --- */
  function stagePose(i, sy) {
    const s = S.slots[i] || { x: S.vw / 2, y: sy + S.vh / 2, w: 320, h: 320 }, K = (localKey || KEY)[i] || KEY[0];
    return { x: s.x + s.w / 2, y: s.y + s.h / 2 - sy, s: Math.min(s.w * K.fw / K.bw, s.h * K.fh / K.bh) * K.zoom };
  }
  const easeStage = f => { const t = clamp((f - 0.1) / 0.8, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };

  let sS = 0, spin = 0, time = 0, intro = S.reduce ? 1 : 0, started = false, stageNow = -1;
  let px = 0, py = 0;
  const navLinks = [];

  let currentModel = wanted[0];
  function update(dt, sy, follow) {
    if (S.reduce) intro = 1;
    if (!S.reduce && !S.frozen) time += dt;
    if (!wanted.length) {
      coreOuter.visible = false;
      if (started && intro < 1) intro = Math.min(1, intro + dt / 2.6);
      const e0 = 1 - Math.pow(1 - intro, 4);
      bgU.uSettle.value = 1 - e0;
      bgU.uInk.value = S.reduce ? 0 : (started ? clamp(intro * 4, 0, 1) : 0);
      if (!S.reduce && started && bgU.uInk.value > 0.02 && !inkSent) { inkSent = true; postMessage({ type: 'ink' }); }
      const d0 = dpr;
      bgU.uTime.value = time; bgU.uScroll.value = sy * d0;
      const rect0 = (m, v) => {
        const y = m.y - sy;
        if (y > S.vh || y + m.h < 0) v.set(0, 0, 0, 0); else v.set(m.x * d0, y * d0, m.w * d0, m.h * d0);
      };
      rect0(S.marks.hero, bgU.uRectA.value); rect0(S.marks.foot, bgU.uRectB.value);
      focus = null;
      placeTrio();
      placeDoorWords();
      return;
    }
    coreOuter.visible = true;
    if (S.story) {
      // Scroll-story mode: the page owns the timeline. m = model index, x/y = screen centre, w/h = box in px,
      // sc = scale multiplier (dips to ~0 between models), yaw/pitch = scroll-driven turn, on = visible.
      const st = S.story, si = Math.max(0, Math.min(wanted.length - 1, st.m | 0));
      const K = (localKey || KEY)[si];
      ensureModel(si);
      if (!S.lowPower) { ensureModel(si + 1); ensureModel(si - 1); }
      for (let n = 0; n < models.length; n++) if (models[n]) models[n].visible = n === si;
      currentModel = wanted[si];
      if (started && intro < 1) intro = Math.min(1, intro + dt / 2.6);
      const e = 1 - Math.pow(1 - intro, 4);
      bgU.uSettle.value = 1 - e;
      bgU.uInk.value = S.reduce ? 0 : (started ? clamp(intro * 4, 0, 1) : 0);
      if (!S.reduce && started && bgU.uInk.value > 0.02 && !inkSent) { inkSent = true; postMessage({ type: 'ink' }); }
      px += (S.pointer.nx - px) * Math.min(1, dt * 3); py += (S.pointer.ny - py) * Math.min(1, dt * 3);
      const idle = S.reduce ? 0 : 1, d1 = dpr;
      const sz = Math.min(st.w * K.fw / K.bw, st.h * K.fh / K.bh) * K.zoom * Math.max(0, st.sc);
      coreOuter.visible = st.on !== 0 && st.sc > 0.02;
      coreOuter.position.set((st.x - S.vw / 2) * k, -(st.y - S.vh / 2) * k + idle * Math.sin(time * 0.8) * 0.035, 0);
      coreOuter.scale.setScalar(sz * k * (0.9 + 0.1 * e));
      coreOuter.rotation.set(K.rx + (st.pitch || 0) + py * 0.05 + idle * Math.sin(time * 0.6) * 0.012, 0, K.rz + idle * Math.sin(time * 0.47) * 0.01);
      coreInner.rotation.y = K.ry + (st.yaw || 0) + px * 0.16 - (1 - e) * 1.5 + idle * Math.sin(time * 0.31) * 0.05;
      bgU.uTime.value = time; bgU.uScroll.value = sy * d1;
      bgU.uRectA.value.set(0, 0, 0, 0); bgU.uRectB.value.set(0, 0, 0, 0);
      bgU.uPointer.value.set(S.pointer.on ? S.pointer.x * d1 : -9999, S.pointer.on ? S.pointer.y * d1 : -9999);
      bgU.uPointerR.value = 150 * d1;
      if (coreOuter.visible) bgU.uCore.value.set(st.x * d1, st.y * d1, K.bh / 2 * sz * d1 * 0.78, K.bw / 2 * sz * d1 * 0.86);
      else bgU.uCore.value.set(-9999, -9999, 1, 1);
      focus = { x: st.x, y: st.y, hw: K.bw / 2 * sz * 0.8, hh: K.bh / 2 * sz * 0.8 };
      placeDoorWords();
      return;
    }
    const sc = sy + S.vh / 2, c = S.centers;
    const last = Math.max(0, (localKey || KEY).length - 1);
    let sT = 0;
    if (!c.length) sT = 0;
    else if (sc >= c[last]) sT = last;
    else if (sc > c[0]) { for (let n = 0; n < last; n++) if (sc < c[n + 1]) { sT = n + (sc - c[n]) / (c[n + 1] - c[n]); break; } }
    const easeDt = follow == null ? dt : follow;
    sS = S.reduce || S.frozen ? sT : sS + (sT - sS) * (1 - Math.exp(-easeDt * 7.5));
    const i = last < 1 ? 0 : Math.min(last - 1, Math.floor(sS)), f = last < 1 ? 0 : easeStage(sS - i);
    const A = stagePose(i, sy), B = stagePose(Math.min(i + 1, last), sy);
    const cx = lerp(A.x, B.x, f), cy = lerp(A.y, B.y, f);
    // one asset hands over to the next: it shrinks and turns away, the swap happens at the smallest point
    const first = f < 0.5, show = Math.min(first ? i : i + 1, last), K = (localKey || KEY)[show], Pz = first ? A : B;
    const m = Math.abs(1 - 2 * f), sw = m * m * (3 - 2 * m);
    const twist = (first ? f : f - 1) * TAU * 0.7;
    const spx = Pz.s * (0.14 + 0.86 * sw);
    const K0 = (localKey || KEY)[i], K1 = (localKey || KEY)[Math.min(i + 1, last)];
    const rz = lerp(K0.rz, K1.rz, f), rx = lerp(K0.rx, K1.rx, f), ry = K.ry + twist;
    ensureModel(show);
    if (!S.lowPower) ensureModel(show + (first ? 1 : -1));
    for (let n = 0; n < models.length; n++) if (models[n]) models[n].visible = n === show;
    currentModel = wanted[show];

    const near = Math.round(sT);
    if (near !== stageNow) {
      if (stageNow !== -1) postMessage({ type: 'stage', stage: near });
      stageNow = near;
      
    }

    // intro settle
    if (started && intro < 1) intro = Math.min(1, intro + dt / 2.6);
    const e = 1 - Math.pow(1 - intro, 4);
    bgU.uSettle.value = 1 - e;
    bgU.uInk.value = S.reduce ? 0 : (started ? clamp(intro * 4, 0, 1) : 0);
    if (!S.reduce && started && bgU.uInk.value > 0.02 && !inkSent) { inkSent = true; postMessage({ type: 'ink' }); }

    // axial spin lives at stage 01 and parks itself cleanly elsewhere
    const w1 = Math.max(0, 1 - Math.abs(sS - 1));
    if (!S.reduce && !S.frozen) {
      spin += dt * 0.42 * w1;
      spin += (Math.round(spin / TAU) * TAU - spin) * (1 - w1) * Math.min(1, dt * 3.5);
    }
    px += (S.pointer.nx - px) * Math.min(1, dt * 3); py += (S.pointer.ny - py) * Math.min(1, dt * 3);
    const idle = S.reduce ? 0 : 1;
    const scale = spx * k * (0.9 + 0.1 * e);
    coreOuter.position.set((cx - S.vw / 2) * k, -(cy - S.vh / 2) * k + idle * Math.sin(time * 0.8) * 0.035 - (1 - e) * 0.35, 0);
    coreOuter.scale.setScalar(scale);
    coreOuter.rotation.set(rx + py * 0.05 + idle * Math.sin(time * 0.6) * 0.012, 0, rz + idle * Math.sin(time * 0.47) * 0.01);
    coreInner.rotation.y = ry + spin + px * 0.16 - (1 - e) * 1.5 + idle * Math.sin(time * 0.31) * 0.05;

    // background uniforms
    const d = dpr;
    bgU.uTime.value = time; bgU.uScroll.value = sy * d;
    const rect = (m, v) => {
      const y = m.y - sy;
      if (y > S.vh || y + m.h < 0) v.set(0, 0, 0, 0); else v.set(m.x * d, y * d, m.w * d, m.h * d);
    };
    rect(S.marks.hero, bgU.uRectA.value); rect(S.marks.foot, bgU.uRectB.value);
    bgU.uPointer.value.set(S.pointer.on ? S.pointer.x * d : -9999, S.pointer.on ? S.pointer.y * d : -9999);
    bgU.uPointerR.value = 150 * d;
    bgU.uCore.value.set(cx * d, cy * d, K.bh / 2 * spx * d * 0.78, K.bw / 2 * spx * d * 0.86);
    focus = { x: cx, y: cy, hw: K.bw / 2 * Pz.s * 0.8, hh: K.bh / 2 * Pz.s * 0.8 };
    placeTerminal();
    placeTrio();
    placeDoorWords();
  }
  const doorBuilt = {};
  let doorSent = false;
  let doorReady = false;
  let doorHold = false;
  let doorSolid = 0;
  let doorPause = 0;
  let drew = false;
  const doorRoot = new T.Group();
  scene.add(doorRoot);
  const wordLight = new T.PointLight(0xffffff, 0, 14, 1.4);
  scene.add(wordLight);
  function buildWord(text) {
    if (!self.SRVUZ_GLYPHS) return null;
    try { return buildWordShapes(text); } catch (err) { return null; }
  }
  function buildWordShapes(text) {
    const g = new T.Group();
    let x = 0;
    for (const ch of text) {
      const spec = self.SRVUZ_GLYPHS[ch];
      if (!spec) continue;
      const letter = new T.Group();
      const dedupe = (pts) => {
        const out = [];
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const q = out[out.length - 1];
          if (q && Math.abs(q[0] - p[0]) < 1e-4 && Math.abs(q[1] - p[1]) < 1e-4) continue;
          out.push(p);
        }
        if (out.length > 3) {
          const a = out[0], b = out[out.length - 1];
          if (Math.abs(a[0] - b[0]) < 1e-4 && Math.abs(a[1] - b[1]) < 1e-4) out.pop();
        }
        return out;
      };
      // One solid: material 0 is the cap (smoked glass), material 1 is the bevel (titanium).
      // Two stacked extrusions z-fight into horizontal bands. A constant cap normal
      // stops the bevel's tilted normals from sampling a stepped environment across the face.
      for (const part of spec.s) {
        const sh = new T.Shape(dedupe(part.o).map(p => new T.Vector2(p[0], p[1])));
        for (const hole of part.h || []) sh.holes.push(new T.Path(dedupe(hole).map(p => new T.Vector2(p[0], p[1]))));
        const depth = 0.2, bevel = 0.03;
        const geo = new T.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 32, curveSegments: 8, steps: 1 });
        geo.translate(0, 0, -depth / 2);
        // Non-indexed extrude keeps one normal per triangle, so each bevel ring
        // is a flat band. Average normals that share a position, then put the
        // cap back to a constant facing normal so the face stays even.
        geo.computeVertexNormals();
        const pos = geo.attributes.position, nor = geo.attributes.normal;
        const weld = new Map();
        for (let i = 0; i < pos.count; i++) {
          const k = (Math.round(pos.getX(i) * 1e4)) + ',' + (Math.round(pos.getY(i) * 1e4)) + ',' + (Math.round(pos.getZ(i) * 1e4));
          let b = weld.get(k);
          if (!b) { b = [0, 0, 0]; weld.set(k, b); b.ix = []; }
          b[0] += nor.getX(i); b[1] += nor.getY(i); b[2] += nor.getZ(i);
          b.ix.push(i);
        }
        for (const b of weld.values()) {
          const L = Math.hypot(b[0], b[1], b[2]) || 1;
          for (let n = 0; n < b.ix.length; n++) nor.setXYZ(b.ix[n], b[0] / L, b[1] / L, b[2] / L);
        }
        for (let g = 0; g < geo.groups.length; g++) {
          const grp = geo.groups[g];
          if (grp.materialIndex !== 0) continue;
          for (let i = grp.start; i < grp.start + grp.count; i++) nor.setXYZ(i, 0, 0, pos.getZ(i) >= 0 ? 1 : -1);
        }
        nor.needsUpdate = true;
        letter.add(new T.Mesh(geo, [wordGlass, wordMetal]));
      }
      letter.position.x = x;
      g.add(letter);
      x += spec.w;
    }
    const wrap = new T.Group();
    g.position.set(-x / 2, -0.35, 0);
    wrap.add(g);
    wrap.userData.bw = Math.max(x, 0.2);
    wrap.userData.bh = 0.9;
    return wrap;
  }
  function placeDoorWords() {
    const list = S.doorWords || [];
    const live = {};
    wordLight.intensity = 0;
    let sx = 0, sy = 0, sz = 0, nLit = 0, anyHot = 0, placed = 0;
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      if (!w || !w.t || w.w < 8) continue;
      live[w.t] = true;
      if (!doorBuilt[w.t]) {
        const made = buildWord(w.t);
        if (!made) continue;
        doorBuilt[w.t] = made;
        doorRoot.add(made);
      }
      placed++;
      const word = doorBuilt[w.t];
      word.visible = true;
      // Fill the door-word box. The CSS type is sized to that same box.
      const fit = Math.min(w.w / word.userData.bw, w.h / word.userData.bh) * 0.94;
      const idle = S.reduce || S.frozen ? 0 : 1;
      const held = doorFadeAt && (performance.now() - doorFadeAt) < 900;
      const shim = held ? 0 : idle * Math.sin(time * 0.85 + i * 1.3);
      const hot = w.hot ? 1 : 0;
      word.position.set((w.x + w.w / 2 - S.vw / 2) * k, -(w.y + w.h / 2 - S.vh / 2 + (w.dy || 0)) * k + shim * 0.02, 0.55);
      word.scale.setScalar(fit * k * (1 + hot * 0.05) * (w.sc == null ? 1 : w.sc));
      word.rotation.set(0.28 + (w.rx || 0) + shim * 0.03, -0.42 + (w.ry || 0) + shim * 0.04 + hot * 0.16, shim * 0.01);
      sx += word.position.x; sy += word.position.y; sz += word.position.z; nLit++;
      if (hot) anyHot = 1;
    }
    if (nLit) {
      wordLight.position.set(sx / nLit - 0.4, sy / nLit + 0.85, sz / nLit + 1.6);
      wordLight.intensity = anyHot ? 0.85 : 0.42;
    }
    for (const name in doorBuilt) if (!live[name]) doorBuilt[name].visible = false;
    // Bring the glyphs up behind the poster. The page does not see the canvas
    // until a later frame has them fully drawn.
    if (!doorFadeAt && placed && drew) doorFadeAt = performance.now();
    if (doorFadeAt) {
      const fade = Math.min(1, (performance.now() - doorFadeAt) / 400);
      wordGlass.opacity = fade;
      wordMetal.opacity = fade;
    }
    doorReady = placed > 0 && wordGlass.opacity >= 1;
    if (doorReady) doorHold = true;
  }
  function placeTerminal() {
    const t = S.terminal;
    if (!t || !t.on || !builders[t.model]) { termOuter.visible = false; return; }
    if (!termBuilt[t.model]) {
      termBuilt[t.model] = builders[t.model]();
      termInner.add(termBuilt[t.model]);
    }
    for (const name in termBuilt) termBuilt[name].visible = name === t.model;
    const K = KEY[order.indexOf(t.model)] || KEY[1];
    const fit = Math.min(t.w * K.fw / K.bw, t.h * K.fh / K.bh) * K.zoom * 0.78;
    const idle = S.reduce || S.frozen ? 0 : 1;
    termOuter.visible = true;
    termOuter.position.set((t.x + t.w / 2 - S.vw / 2) * k, -(t.y + t.h / 2 - S.vh / 2) * k + idle * Math.sin(time * 0.8) * 0.035, 0.02);
    termOuter.scale.setScalar(fit * k);
    termOuter.rotation.set(K.rx + idle * Math.sin(time * 0.6) * 0.012, 0, K.rz + idle * Math.sin(time * 0.47) * 0.01);
    termInner.rotation.y = K.ry + idle * Math.sin(time * 0.31) * 0.05;
  }
  const trioBuilt = {};
  let trioSent = false;
  function placeTrio() {
    const list = Array.isArray(S.trio) ? S.trio : [];
    const live = {};
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      if (!t || !builders[t.model] || t.w < 8 || t.h < 8) continue;
      if (t.y > S.vh || t.y + t.h < 0) continue;
      live[t.model] = t;
    }
    for (const name in trioBuilt) trioBuilt[name].outer.visible = !!live[name];
    const names = Object.keys(live);
    let placed = 0;
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      const t = live[name];
      if (!trioBuilt[name]) {
        const outer = new T.Group();
        const inner = new T.Group();
        const built = builders[name]();
        built.traverse(obj => { if (obj.isMesh) obj.frustumCulled = false; });
        inner.add(built);
        outer.add(inner);
        trioRoot.add(outer);
        trioBuilt[name] = { outer: outer, inner: inner };
      }
      const node = trioBuilt[name];
      const K = KEY[order.indexOf(name)] || KEY[0];
      const fit = Math.min(t.w * K.fw / K.bw, t.h * K.fh / K.bh) * K.zoom * 0.82;
      const idle = S.reduce || S.frozen ? 0 : 1;
      const phase = order.indexOf(name);
      node.outer.visible = true;
      node.outer.position.set((t.x + t.w / 2 - S.vw / 2) * k, -(t.y + t.h / 2 - S.vh / 2) * k + idle * Math.sin(time * 0.8 + phase) * 0.03, 0.02);
      node.outer.scale.setScalar(fit * k);
      node.outer.rotation.set(K.rx + idle * Math.sin(time * 0.6 + phase) * 0.012, 0, K.rz + idle * Math.sin(time * 0.47 + phase) * 0.01);
      node.inner.rotation.y = K.ry + idle * Math.sin(time * 0.31 + phase) * 0.05;
      placed++;
    }
    if (!trioSent && placed && drew) { trioSent = true; postMessage({ type: 'trio' }); }
  }

  // adaptive resolution: hold 60fps before holding pixel density
  let slow = 0, frames = 0;
  function govern(dt) {
    frames++;
    if (frames < 40) return;
    slow = dt > 0.024 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); slow = 0; resize(); }
  }

  const font = new FontFace('Instrument Serif', 'url(fonts/instrument-serif-400.woff2)');
  font.load().then(f => { self.fonts.add(f); drawWord(); started = true; }).catch(() => { drawWord(); started = true; });
  setTimeout(() => { if (!started) { drawWord(); started = true; } }, 1800);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); postMessage({ type: 'lost' }); });
  canvas.addEventListener('webglcontextrestored', () => { postMessage({ type: 'restored' }); });
  const bufSize = new T.Vector2();
  api = { resize, update, render: () => {
    renderer.setScissorTest(false);
    // The trio is drawn in its own pass so it does not join the scroll model's transmission pass.
    const showTrio = trioRoot.visible;
    trioRoot.visible = false;
    // Once the door glyphs are solid, do not clear the color buffer or let a
    // later pass paint a background over them. Depth still clears so the
    // glyphs keep drawing on top of the caustic field.
    if (doorHold) {
      renderer.autoClear = false;
      renderer.clearDepth();
    }
    renderer.render(scene, camera);
    trioRoot.visible = showTrio;
    const t = S.terminal;
    if (t && t.on && termOuter.visible) {
      const pr = renderer.getPixelRatio();
      renderer.getDrawingBufferSize(bufSize);
      const x = Math.max(0, Math.round(t.x * pr));
      const w = Math.max(1, Math.min(bufSize.x - x, Math.round(t.w * pr)));
      const h = Math.max(1, Math.min(bufSize.y, Math.round(t.h * pr)));
      const y = Math.max(0, Math.min(bufSize.y - h, Math.round(bufSize.y - (t.y + t.h) * pr)));
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(x, y, w, h);
      renderer.clearDepth();
      const scrollOn = coreOuter.visible;
      const trioOn = trioRoot.visible;
      coreOuter.visible = false;
      trioRoot.visible = false;
      renderer.render(scene, camera);
      coreOuter.visible = scrollOn;
      trioRoot.visible = trioOn;
      renderer.setScissorTest(false);
      renderer.autoClear = true;
    }
    paintTrio();
  }, ok: true };
  // A scissor redraw of the page quad hides the glass: that quad is depth-test off, and the
  // transmission buffer then misses the caustic field the scroll models refract. Render the
  // trio with the same camera, lights, environment, and caustic background into a full
  // framebuffer, then copy only the wells back.
  let trioTarget = null;
  const blitU = { uMap: { value: null }, uRes: { value: new T.Vector2(1, 1) } };
  const blitMat = new T.ShaderMaterial({
    uniforms: blitU, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D uMap; uniform vec2 uRes;
      void main(){
        gl_FragColor = texture2D(uMap, gl_FragCoord.xy / uRes);
        #include <encodings_fragment>
      }`
  });
  const blitScene = new T.Scene();
  const blitCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const blitQuad = new T.Mesh(new T.PlaneGeometry(2, 2), blitMat);
  blitQuad.frustumCulled = false;
  blitScene.add(blitQuad);
  function paintTrio() {
    const list = Array.isArray(S.trio) ? S.trio : [];
    const live = [];
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      if (!t || !trioBuilt[t.model] || !trioBuilt[t.model].outer.visible) continue;
      if (t.w < 8 || t.h < 8 || t.y > S.vh || t.y + t.h < 0) continue;
      live.push(t);
    }
    if (!live.length) return;
    renderer.getDrawingBufferSize(bufSize);
    if (!trioTarget || trioTarget.width !== bufSize.x || trioTarget.height !== bufSize.y) {
      if (trioTarget) trioTarget.dispose();
      trioTarget = new T.WebGLRenderTarget(bufSize.x, bufSize.y);
      trioTarget.texture.encoding = T.LinearEncoding;
    }
    const scrollOn = coreOuter.visible;
    const termOn = termOuter.visible;
    const doorOn = doorRoot.visible;
    coreOuter.visible = false;
    termOuter.visible = false;
    doorRoot.visible = false;
    const prevAuto = renderer.autoClear;
    renderer.autoClear = true;
    renderer.setScissorTest(false);
    renderer.setRenderTarget(trioTarget);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    blitU.uMap.value = trioTarget.texture;
    blitU.uRes.value.copy(bufSize);
    renderer.autoClear = false;
    renderer.setScissorTest(true);
    try {
      for (let i = 0; i < live.length; i++) {
        const t = live[i];
        // setScissor multiplies by the renderer pixel ratio, so these stay in CSS pixels.
        const x = Math.max(0, t.x);
        const bottom = Math.max(0, S.vh - (t.y + t.h));
        const w = Math.max(1, Math.min(S.vw - x, t.w));
        const h = Math.max(1, Math.min(S.vh - bottom, t.h));
        renderer.setScissor(x, bottom, w, h);
        renderer.render(blitScene, blitCam);
      }
    } finally {
      coreOuter.visible = scrollOn;
      termOuter.visible = termOn;
      doorRoot.visible = doorOn;
      renderer.setScissorTest(false);
      renderer.autoClear = prevAuto;
    }
  }
  resize();
  last = performance.now();
  const loop = (now) => {
    if (!S.hidden) raf = requestAnimationFrame(loop);
    else raf = setTimeout(() => loop(performance.now()), 200);
    if (S.hidden) return;
    // Phones: cap the story at ~30 fps. The glass pass is the expensive part and the scroll scrub reads fine at 30.
    if (S.story && S.lowPower && !S.reduce) { if (now - (loop.lastDraw || 0) < 30) return; loop.lastDraw = now; }
    // The swap shows this buffer. Don't clear it or redraw the field over the glyphs.
    if (doorPause && now - doorPause < 120) return;
    const wall = Math.max(0.001, (now - last) / 1000);
    const dt = Math.min(0.05, wall);
    const follow = Math.min(0.25, wall);
    last = now;
    try {
      update(S.reduce || S.frozen ? 0 : dt, S.sy, S.reduce || S.frozen ? 0 : follow);
      api.render();
      if (doorReady && drew) doorSolid++;
      else if (!doorReady) doorSolid = 0;
      // The first solid frame has to finish before we swap. Signal on the next one.
      if (!doorSent && doorSolid >= 2 && drew) { doorSent = true; doorPause = now; postMessage({ type: 'door' }); }
    } catch (err) {
      if (!loop.reported) { loop.reported = true; postMessage({ type: 'fail', message: String(err && err.stack || err) }); }
      return;
    }
    if (!drew) {
      const live = renderer.getContext();
      if (!live || live.isContextLost() || live.drawingBufferWidth < 1) {
        if (!live || live.isContextLost()) {
          if (!loop.reported) { loop.reported = true; postMessage({ type: 'fail', message: 'no webgl context' }); }
        }
        return;
      }
      drew = true;
      postMessage({ type: 'ok' });
    }
    if (focus && (loop.n = (loop.n || 0) + 1) % 3 === 0) postMessage({ type: 'focus', focus, model: currentModel, seq: loop.n });
  };
  self.__wake = () => { if (!raf && !S.hidden) raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
}
