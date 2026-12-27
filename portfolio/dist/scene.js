// The opening scene: loose paperwork in 3D. Picking a task marks its sheets with a
// highlighter, sends them through a gate and stacks them on the desk.
// Plain WebGL, no library. One world unit is one CSS pixel at z = 0, so the 3D objects
// line up with the page: the portrait, the desk and the four task buttons.
const FOG = [0.071, 0.306, 0.624];
const MARK = [1, 0.847, 0.302];
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const curve = (a, c, b, t) => a.map((v, i) => (1 - t) * (1 - t) * v + 2 * t * (1 - t) * c[i] + t * t * b[i]);

// C is the camera (x, y, canvas width, distance) and O the pivot (x, y, canvas height).
const VERTEX = `attribute vec2 a;uniform mat3 R,V;uniform vec3 P,O;uniform vec2 S,B;uniform vec4 C;varying vec2 u;varying float l,d;
void main(){u=a+.5;vec3 o=vec3(O.xy,0.);vec3 q=vec3(a*S,(B.x*(a.y*a.y-.08)+B.y*a.x*a.y)*S.y);
vec3 n=V*R*normalize(vec3(-B.y*a.y*S.y/S.x,-2.*B.x*a.y-B.y*a.x,1.));
vec3 p=V*(R*q+P-o)+o;l=dot(n,normalize(vec3(-.35,-.75,.6)));d=p.z;float w=C.w-p.z;
gl_Position=vec4((p.x-C.x)*2.*C.w/C.z+(C.x*2./C.z-1.)*w,-(p.y-C.y)*2.*C.w/O.z-(C.y*2./O.z-1.)*w,1.6*w-1.3*C.w,w);}`;
const FRAGMENT = `precision mediump float;uniform sampler2D T;uniform vec4 K;uniform vec4 H;uniform vec3 F,M;uniform float m;varying vec2 u;varying float l,d;
void main(){if(m>2.5){vec2 e=abs(u-.5)*2.;gl_FragColor=vec4(0.,.04,.12,1.)*.45*(1.-smoothstep(.45,1.,length(e)));return;}
if(m>1.5){gl_FragColor=vec4(M,1.);return;}
vec4 c=texture2D(T,K.xy+u*K.zw);if(m>.5){gl_FragColor=c;return;}
if(gl_FrontFacing){float s=step(H.x,u.y)*step(u.y,H.y)*step(.07,u.x)*step(u.x,.07+.86*H.z);c.rgb*=mix(vec3(1.),M,s);}else c.rgb=vec3(.86,.9,.96);
float g=abs(l);c.rgb*=mix(vec3(.5,.6,.78),vec3(1.04),clamp(.12+g*1.05,0.,1.));
gl_FragColor=vec4(mix(c.rgb,F,clamp(-d/1000.,0.,.8)),1.);}`;

// Eight little documents, drawn once: the four kinds of paperwork, before and after.
const ROWS = [[0.36, 0.43], [0.31, 0.37], [0.12, 0.34], [0.74, 0.83]];
function drawSheets(words) {
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = 1024;
  const c = atlas.getContext('2d');
  const ink = '#1b2c4a';
  const soft = '#9fb0c9';
  const text = (s, x, y, size = 17, weight = 600, color = ink, align = 'left') => {
    c.font = `${weight} ${size}px Archivo,Arial,sans-serif`; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y);
  };
  const bar = (x, y, w, h = 7, color = soft) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  const tick = (x, y, r = 30) => {
    c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.strokeStyle = ink; c.lineWidth = r / 4.5; c.beginPath(); c.moveTo(x - r * 0.42, y); c.lineTo(x - r * 0.1, y + r * 0.34); c.lineTo(x + r * 0.46, y - r * 0.32); c.stroke();
  };
  const cell = (col, row, draw) => {
    c.save(); c.translate(col * 256, row * 512); c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 512); draw(); c.restore();
  };
  c.fillStyle = '#fff'; c.fillRect(0, 0, 1024, 1024);
  // Time-clock list, then a clean payroll table.
  cell(0, 0, () => {
    text(words[0], 20, 40, 24, 800); bar(20, 54, 216, 3, ink);
    for (let i = 0; i < 10; i += 1) {
      const y = 84 + i * 28;
      text(`N° ${String(11 + i * 7).padStart(3, '0')}`, 20, y); text(`07:${String(41 + (i * 13) % 18)}`, 112, y, 17, 400); text(`17:${String(10 + (i * 17) % 23)}`, 182, y, 17, 400);
    }
  });
  cell(0, 1, () => {
    text(words[1], 20, 44, 26, 800); bar(20, 60, 216, 4, '#124e9f');
    for (let i = 0; i < 5; i += 1) { bar(20, 92 + i * 34, 96, 10); bar(176, 92 + i * 34, 60, 10, '#124e9f'); }
    tick(128, 304);
  });
  // A dense report, then a short summary.
  cell(1, 0, () => {
    text(words[2], 20, 40, 24, 800);
    for (let i = 0; i < 19; i += 1) bar(20, 62 + i * 15 + (i > 5) * 8 + (i > 12) * 8, i === 5 || i === 12 || i === 18 ? 120 : 200 + (i * 37) % 16);
  });
  cell(1, 1, () => {
    text(words[3], 20, 44, 26, 800); bar(20, 60, 216, 4, '#124e9f');
    [190, 206, 130].forEach((w, i) => bar(30, 104 + i * 40, w, 12, '#6d83a6'));
    tick(128, 304);
  });
  // A contact sheet of raw images, then a versioned selection.
  cell(2, 0, () => {
    for (let i = 0; i < 12; i += 1) {
      const x = 18 + (i % 3) * 76; const y = 18 + Math.floor(i / 3) * 84;
      bar(x, y, 68, 74, ['#c6d5ea', '#a9bedd', '#dbe5f3'][(i * 5) % 3]);
      c.fillStyle = '#5f7aa3'; c.beginPath(); c.arc(x + 20 + (i * 11) % 28, y + 32, 10, 0, TAU); c.fill(); c.fillRect(x + 12 + (i * 11) % 28, y + 44, 16, 24);
    }
  });
  cell(2, 1, () => {
    text(words[4], 20, 44, 26, 800); bar(20, 60, 216, 4, '#124e9f');
    ['B', 'C', 'D'].forEach((n, i) => { bar(20 + i * 74, 92, 64, 64, '#c6d5ea'); text(n, 52 + i * 74, 134, 28, 700, ink, 'center'); });
    bar(20, 180, 212, 10); bar(20, 204, 150, 10);
    tick(128, 304);
  });
  // An invoice, then its signed XML.
  cell(3, 0, () => {
    text(words[5], 20, 40, 24, 800); bar(20, 62, 90); bar(20, 76, 70);
    bar(20, 110, 216, 3, ink);
    for (let i = 0; i < 5; i += 1) { bar(20, 128 + i * 24, 110 + (i * 29) % 40); bar(196, 128 + i * 24, 40); }
    bar(20, 254, 216, 3, ink); text('Total', 24, 292, 22, 800); bar(150, 277, 80, 14, ink);
    bar(20, 326, 130);
  });
  cell(3, 1, () => {
    text(words[6], 20, 44, 26, 800); bar(20, 60, 216, 4, '#124e9f');
    [[20, 120], [40, 150], [60, 110], [60, 140], [40, 90], [20, 100]].forEach(([x, w], i) => bar(x, 88 + i * 26, w, 10, i % 5 ? '#6d83a6' : '#124e9f'));
    tick(128, 304);
  });
  return atlas;
}

function euler([x, y, z]) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return [cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz, -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz, sy, -sx * cy, cx * cy];
}

export function start({ canvas, stage, portrait, buttons, words, calm, onFail }) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const at = {};
  'R V P O S B C K H F M m'.split(' ').forEach((n) => { at[n] = gl.getUniformLocation(program, n); });

  // One sheet: a 4 by 8 grid, so that paper can bend.
  const grid = [];
  const faces = [];
  for (let y = 0; y <= 8; y += 1) for (let x = 0; x <= 4; x += 1) grid.push(x / 4 - 0.5, y / 8 - 0.5);
  for (let y = 0; y < 8; y += 1) for (let x = 0; x < 4; x += 1) { const i = y * 5 + x; faces.push(i, i + 5, i + 1, i + 1, i + 5, i + 6); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const texture = (source, mip) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  };
  const paper = texture(drawSheets(words), true);
  const person = texture(portrait, false);
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform3fv(at.F, FOG);
  gl.uniform3fv(at.M, MARK);

  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spread = (a) => (random() - 0.5) * 2 * a;
  const perTask = innerWidth < 760 ? 9 : 13;
  const sheets = [];
  for (let k = 0; k < perTask; k += 1) {
    for (let task = 0; task < 4; task += 1) {
      const front = random() < 0.34;
      sheets.push({ task, k, front, u: random(), v: random(), z: front ? 60 + random() * 200 : -70 - random() * 480, turn: [spread(0.75), spread(0.9), spread(0.7)], bend: [spread(0.34), spread(0.5)], phase: random() * TAU, late: random() * 0.45, askew: spread(0.09) });
    }
  }

  let W; let H; let D; let eye; let box; let face; let gate; let piles; let size; let quality = 1;
  function measure() {
    const c = canvas.getBoundingClientRect();
    const rel = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height }; };
    W = c.width; H = c.height;
    const dpr = devicePixelRatio || 1;
    const ratio = Math.max(Math.min(dpr, 1), Math.min(dpr, 2) * quality);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    box = rel(stage); face = rel(portrait);
    D = Math.max(1100, W * 0.95);
    eye = [box.x + box.w / 2, box.y + box.h * 0.45];
    // The point that shows at (x, y) on the page when it is z in front of it.
    const seenAt = (x, y, z) => [eye[0] + (x - eye[0]) * (1 - z / D), eye[1] + (y - eye[1]) * (1 - z / D), z];
    piles = buttons.map((b) => { const r = rel(b); return seenAt(r.x + r.w / 2, r.y - 4, 60); });
    const b = rel(buttons[0]);
    size = clamp(b.w * 0.6, 44, 88);
    gate = seenAt(eye[0], box.y + box.h * 0.7, 210);
    const right = Math.min(W + 30, box.x + box.w + 90);
    sheets.forEach((s) => {
      let x = mix(box.x + size * 0.4, right, s.u);
      const y = mix(box.y + size * 0.3, box.y + box.h * 0.86, s.v);
      // Nothing floats in front of the face.
      const mid = face.x + face.w / 2;
      const clear = face.w * 0.36 + size * 0.5;
      if (s.front && Math.abs(x - mid) < clear && y < face.y + face.h * 0.62) x = mid + (x < mid ? -clear : clear);
      s.home = [x, y, s.z];
    });
  }

  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const state = [0, 0, 0, 0].map(() => ({ at: -1, from: 0 }));
  let time = 0; // Animation clock, in seconds. It only runs while something is on screen.
  let drift = 0; let pace = 1;
  let calmDown = 3;

  // Where a sheet is, t seconds after its task was picked (t < 0: still loose).
  function place(s, t) {
    const sway = calm ? 0 : Math.sin(drift * 0.9 + s.phase);
    const intro = calm ? 1 : ease((time - s.late) / 0.9);
    const home = [s.home[0] + sway * 5, s.home[1] + Math.cos(drift * 0.7 + s.phase) * 7, s.home[2]];
    const loose = { p: mix3([mix(box.x + box.w / 2, home[0], 1.9), home[1] - 260, -1500], home, intro), r: [s.turn[0] + sway * 0.1 + (1 - intro) * 3, s.turn[1] + sway * 0.14, s.turn[2] + (1 - intro) * 2], b: s.bend, h: 0, done: 0 };
    if (t < 0) return loose;
    const mark = ease((t - s.k * 0.025) / 0.45);
    const near = mix3(home, [mix(home[0], gate[0], 0.12), mix(home[1], gate[1], 0.1), Math.max(home[2], -160) + 90], mark);
    const flat = loose.r.map((v) => v * (1 - 0.75 * mark));
    const h = ease((t - 0.2 - s.k * 0.03) / 0.4);
    const go = (t - 0.8 - s.k * (0.9 / perTask)) / 0.75;
    if (go <= 0) return { p: near, r: flat, b: s.bend.map((v) => v * (1 - 0.6 * mark)), h, done: 0 };
    const through = [0, -0.62, 0];
    if (go < 1) {
      const e = go * go * (2 - go);
      return { p: curve(near, [near[0], gate[1] - 40, 330], gate, e), r: mix3(flat, through, ease(go * 1.4)), b: s.bend.map((v) => v * 0.4 * (1 - go)), h, done: 0 };
    }
    const land = clamp((go - 1) * 0.95);
    const e = 1 - (1 - land) ** 2.2;
    const pile = piles[s.task];
    const rest = [pile[0] + s.askew * 20, pile[1] - s.k * 2.6, pile[2]];
    return { p: curve(gate, [mix(gate[0], pile[0], 0.75), gate[1] - 50, 250], rest, e), r: mix3(through, [-1.12, 0, s.askew], ease(land)), b: [0, 0], h: 0, done: 1 };
  }

  const settled = (st) => st.at < 0 || time - st.at > 3.5;
  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const quad = (mode, R, P, S, B) => {
    gl.uniform1f(at.m, mode); gl.uniformMatrix3fv(at.R, false, R); gl.uniform3fv(at.P, P); gl.uniform2fv(at.S, S); gl.uniform2fv(at.B, B);
    gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0);
  };
  function draw() {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(at.C, eye[0], eye[1], W, D);
    gl.uniform3f(at.O, eye[0], box.y + box.h, H);
    gl.uniformMatrix3fv(at.V, false, euler([tilt.y, tilt.x, 0]));
    const placed = sheets.map((s) => ({ s, ...place(s, state[s.task].at < 0 ? -1 : (calm ? 99 : time - state[s.task].at)) }));
    const show = ({ s, p, r, b, h, done }) => {
      gl.uniform4f(at.K, s.task / 4 + 0.002, done * 0.5 + 0.001, 0.246, 0.3515);
      gl.uniform4f(at.H, ROWS[s.task][0], ROWS[s.task][1], h, 0);
      quad(0, euler(r), p, [size * 1.12, size * 1.58], b);
    };
    gl.bindTexture(gl.TEXTURE_2D, paper);
    placed.filter((x) => x.p[2] < 0).forEach(show);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    // The portrait stands at z = 0, cropped like the image it replaces.
    gl.bindTexture(gl.TEXTURE_2D, person);
    gl.uniform4f(at.K, 0, 0, 1, Math.min(1, (face.h / face.w) * (portrait.naturalWidth / portrait.naturalHeight)));
    quad(1, identity, [face.x + face.w / 2, face.y + face.h / 2, 0], [face.w, face.h], [0, 0]);
    piles.forEach((p, i) => {
      if (placed.some((x) => x.s.task === i && x.done)) quad(3, euler([-1.12, 0, 0]), [p[0], p[1] + 6, p[2]], [size * 2.1, size * 2.6], [0, 0]);
    });
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindTexture(gl.TEXTURE_2D, paper);
    placed.filter((x) => x.p[2] >= 0).forEach(show);
    // The gate opens while sheets go through it.
    const open = calm ? 0 : Math.max(0, ...state.map((st) => (st.at < 0 ? 0 : ease((time - st.at - 0.55) / 0.35) * (1 - ease((time - st.at - 2.6) / 0.4)))));
    if (open > 0) {
      const R = euler([0, -0.62, 0]);
      const [w, h, bar] = [size * 1.62, size * 2.1 * open, 5];
      const part = (x, y, sw, sh) => quad(2, R, [gate[0] + R[0] * x + R[3] * y, gate[1] + R[1] * x + R[4] * y, gate[2] + R[2] * x + R[5] * y], [sw, sh], [0, 0]);
      part(0, -h / 2, w + bar, bar); part(0, h / 2, w + bar, bar); part(-w / 2, 0, bar, h); part(w / 2, 0, bar, h);
    }
  }

  let running = false; let seen = true; let last = 0; let slow = 0; let frames = 0; let spent = 0; let stopped = false;
  function tick(now) {
    if (!running) return;
    const gap = last ? now - last : 16;
    last = now;
    const dt = Math.min(gap, 50) / 1000;
    if (gap < 250) { frames += 1; spent += gap; }
    // Too heavy for this phone: draw fewer pixels, then stop moving.
    slow = clamp(slow + (gap > (quality === 1 ? 26 : 45) && gap < 250 ? 1 : -1), 0, 99);
    if (slow > 24) {
      slow = 0;
      if (quality === 1) { quality = 0.5; measure(); } else { calm = true; }
    }
    time += dt;
    pace = mix(pace, time < calmDown ? 1 : 0, dt * 2);
    drift += dt * pace;
    tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 5);
    tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 5);
    draw();
    const still = pace < 0.02 && state.every(settled) && Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) < 0.002;
    if (still || calm) running = false; else requestAnimationFrame(tick);
  }
  function wake() {
    if (stopped) return;
    if (calm) { draw(); return; }
    if (!running && seen && !document.hidden) { running = true; last = 0; requestAnimationFrame(tick); }
  }

  measure();
  draw();
  // The desk can change height with its text, so follow the canvas itself and not the window.
  const refit = () => {
    const c = canvas.getBoundingClientRect();
    if (!stopped && (Math.abs(c.width - W) > 0.5 || Math.abs(c.height - H) > 0.5)) { measure(); draw(); wake(); }
  };
  if ('ResizeObserver' in window) new ResizeObserver(refit).observe(canvas); else addEventListener('resize', refit);
  document.addEventListener('visibilitychange', () => { if (document.hidden) running = false; else wake(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else running = false; }).observe(canvas);
  if (!calm) {
    // The scene leans with the mouse, or with the scroll on a phone.
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !seen) return;
      tilt.tx = (e.clientX / innerWidth - 0.5) * 0.2; tilt.ty = (0.5 - e.clientY / innerHeight) * 0.08; wake();
    }, { passive: true });
    addEventListener('scroll', () => { if (seen) { tilt.tx = clamp(scrollY / H) * 0.32; wake(); } }, { passive: true });
  }
  canvas.addEventListener('webglcontextlost', () => { stopped = true; running = false; onFail(); });
  wake();
  return {
    run(task) { state[task].at = time; calmDown = Math.max(calmDown, time + 2); wake(); },
    stats: () => ({ frames, fps: spent ? Math.round((frames * 1000) / spent) : 0, quality }),
  };
}
