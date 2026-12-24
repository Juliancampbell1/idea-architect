// The 3D lot. It draws whatever `look()` returns and reports taps and drags. It never changes an idea.
import { PARTS, LOT, BESIDE } from './parts.js';
import { dim, solve, riders, roomOf } from './geometry.js';
import { facing } from './outline.js';

export function createLot(host, labelBox, { look, onTap, onGrab, onDrag, onDrop }) {
  const THREE = window.THREE; if (!THREE) return null;
  let ren; try { ren = new THREE.WebGLRenderer({ antialias: true }); } catch { return null; }
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, lin = c => new THREE.Color(c).convertSRGBToLinear();
  const scene = new THREE.Scene(), BLUE = lin('#2a5bd7'); scene.background = BLUE; scene.fog = new THREE.Fog(BLUE, 40, 95);
  const cam = new THREE.PerspectiveCamera(38, 1, .1, 200), cv = ren.domElement;
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.outputEncoding = THREE.sRGBEncoding; host.prepend(cv);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8fa6e6', .8));
  const sun = new THREE.DirectionalLight('#fff3dc', .95); sun.position.set(-11, 20, 12); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 60 }); sun.shadow.bias = -.0014; scene.add(sun);
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshBasicMaterial({ color: BLUE })); flat.rotation.x = -Math.PI / 2; flat.position.y = -.03; scene.add(flat);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(LOT * 2, LOT * 2), new THREE.MeshLambertMaterial({ color: lin('#5583ee') })); lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true; scene.add(lawn);
  const grid = (s, n, o, y) => { const g = new THREE.GridHelper(s, n, '#ffffff', '#ffffff'); g.material.transparent = true; g.material.opacity = o; g.position.y = y; scene.add(g); };
  grid(LOT * 2, LOT * 2, .26, .01); grid(168, 42, .08, -.02);

  // ---- shapes, one merged mesh per part so a big build stays smooth
  const B = (w, h, d, x, y, z, c, glass) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return [g, c, glass]; };
  const cyl = (a, b, h, y, c, k = 20) => { const g = new THREE.CylinderGeometry(a, b, h, k); g.translate(0, y + h / 2, 0); return [g, c]; };
  const gable = (w, d, h, y) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, y, -d / 2); };
  const facet = g => { g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
  const SHAPE = {
    slab: d => [B(9, .32, d, 0, 0, 0, '#d9cbb3'), B(8.8, .08, d - .2, 0, .32, 0, '#efe5d3')],
    room: () => [B(1.96, .1, 1.96, 0, 0, 0, '#fff1e4'), B(1.96, 1.1, .12, 0, .1, -.92, '#ff7a5c'), B(.12, 1.1, 1.72, -.92, .1, 0, '#ff9076'), B(.12, 1.1, 1.72, .92, .1, 0, '#ff9076'), B(1.96, .4, .12, 0, .1, .92, '#ff7a5c'), B(.8, .3, .5, -.3, .1, -.45, '#ffffff'), B(.8, .3, .14, -.3, .4, -.63, '#ffe1d6')],
    post: () => [B(.8, .14, .8, 0, 0, 0, '#c3cce6'), cyl(.24, .28, .92, .14, '#e8edfa'), B(.8, .14, .8, 0, 1.06, 0, '#c3cce6')],
    door: () => [B(.14, 1.2, .24, -.42, 0, 0, '#fff'), B(.14, 1.2, .24, .42, 0, 0, '#fff'), B(.7, .14, .24, 0, 1.06, 0, '#fff'), (() => { const a = B(.68, 1.04, .08, .34, .01, 0, '#ffc928'); a[0].rotateY(-.6); a[0].translate(-.35, 0, 0); return a; })()],
    pane: () => [B(.98, .4, .24, 0, 0, 0, '#fff'), B(.12, .8, .24, -.43, .4, 0, '#fff'), B(.12, .8, .24, .43, .4, 0, '#fff'), B(.74, .12, .24, 0, 1.08, 0, '#fff'), B(.06, .68, .1, 0, .4, 0, '#fff'), B(1.08, .07, .4, 0, .36, .05, '#62cdf2'), B(.74, .68, .05, 0, .4, 0, '#62cdf2', 1)],
    cap: () => [B(2.04, .08, 2.04, 0, 0, 0, '#fff'), [gable(2.12, 2.12, .6, .08), '#f08a3c']],
    roof: () => [B(4.1, .12, 3.1, 0, 0, 0, '#fff'), [gable(4.2, 3.2, .98, .12), '#e8452f'], B(.4, .55, .4, 1.1, .5, -.6, '#fff')],
    who: () => [cyl(.17, .27, .62, .06, '#b05fd0'), cyl(.38, .38, .06, 0, '#fff', 28), [new THREE.SphereGeometry(.22, 20, 14).translate(0, .9, 0), '#ffd9b8']],
    tree: () => [cyl(.08, .11, .5, 0, '#8b5a34', 8), [facet(new THREE.IcosahedronGeometry(.46, 1)).translate(0, .88, 0), '#3fae5a'], [facet(new THREE.IcosahedronGeometry(.3, 1)).translate(.2, 1.2, .05), '#63cb74']]
  };
  function merge(list) {
    const P = [], N = [], C = [];
    for (const [g0, c] of list) { const g = g0.index ? g0.toNonIndexed() : g0, k = lin(c), p = g.attributes.position; P.push(...p.array); N.push(...g.attributes.normal.array); for (let i = 0; i < p.count; i++) C.push(k.r, k.g, k.b); }
    const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); return g;
  }
  const cache = {};
  const geo = (p, d) => cache[p + d] ||= (() => {
    const s = SHAPE[p](d), solid = merge(s.filter(a => !a[2])), gl = s.filter(a => a[2]), E = []; s.forEach(a => E.push(...new THREE.EdgesGeometry(a[0], 28).attributes.position.array));
    const lines = new THREE.BufferGeometry(); lines.setAttribute('position', new THREE.Float32BufferAttribute(E, 3)); return { solid, glass: gl.length ? merge(gl) : null, lines };
  })();
  // Parts under construction get hazard stripes, drawn in world space so every shape stripes the same way.
  const striped = m => { m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat st=step(.68,fract((vW.x+vW.y*1.2+vW.z)*1.1));diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(1.,.6,.05),.18),vec3(.02,.03,.09),st*.88);');
  }; m.customProgramCacheKey = () => 'striped'; return m; };
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, ...o });
  const M = { solid: std(), stripe: striped(std()), glass: std({ transparent: true, opacity: .65 }), thin: std({ transparent: true, opacity: .1, depthWrite: false }), thinStripe: striped(std({ transparent: true, opacity: .45, depthWrite: false })),
    ghost: std({ transparent: true, opacity: .13, depthWrite: false }), line: new THREE.LineBasicMaterial({ color: '#ffffff' }), faint: new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55 }), lit: new THREE.LineBasicMaterial({ color: '#ffe28a' }) };

  const view = new Map(), ghosts = new Map(); let L = { at: {}, order: [] }, S = null, wake = 60, roofs = [];
  const poke = (n = 60) => { wake = Math.max(wake, n); };
  function make(p, d, id) {
    const g = new THREE.Group(), so = new THREE.Group(), G = geo(p, d), a = new THREE.Mesh(G.solid, M.solid); a.castShadow = a.receiveShadow = true; a.userData.id = id; so.add(a);
    if (G.glass) { const b = new THREE.Mesh(G.glass, M.glass); b.userData.id = id; so.add(b); }
    const wi = new THREE.LineSegments(G.lines, M.line); g.add(so, wi); scene.add(g); return { g, so, wi, p, d };
  }
  const ring = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#10204a', depthTest: false, transparent: true })); ring.renderOrder = 9; scene.add(ring);
  const spin = i => { const r = i.room && S.idea.items.find(k => k.id === i.room), f = r && BESIDE.includes(i.p) ? facing(i, r) : 0; return f * Math.PI / 2 - i.r * Math.PI / 2; };

  function sync(first) {
    S = look(); L = solve(S.idea); const ids = new Set();
    for (const i of S.idea.items) {
      if (!i.p) continue; ids.add(i.id); const d = i.p === 'slab' ? i.d || 6 : 0; let v = view.get(i.id);
      if (!v || v.p !== i.p || v.d !== d) { if (v) scene.remove(v.g); v = make(i.p, d, i.id); const [w, dd] = dim(i); v.g.position.set(i.x + w / 2, L.at[i.id].y + (still || first ? 0 : 1.6), i.z + dd / 2); v.age = still || first ? 1 : 0; v.rot = spin(i); view.set(i.id, v); }
      const bad = S.striped.has(i.id); v.so.children[0].material = S.plan ? bad ? M.thinStripe : M.thin : bad ? M.stripe : M.solid; v.so.children[0].castShadow = !S.plan; if (v.so.children[1]) v.so.children[1].visible = !S.plan;
    }
    for (const [k, v] of view) if (!ids.has(k)) { scene.remove(v.g); view.delete(k); }
    const want = new Set();
    for (const o of S.watch ? [] : S.outline) {
      const k = [o.key, o.p, o.d].join(); want.add(k); let v = ghosts.get(k);
      if (!v) { v = make(o.p, o.p === 'slab' ? o.d : 0, null); v.so.children.forEach(m => { m.material = M.ghost; m.castShadow = m.receiveShadow = false; }); if (v.so.children[1]) v.so.children[1].visible = false; ghosts.set(k, v); }
      v.wi.material = S.arm && S.arm.p === o.p ? M.lit : M.faint; v.g.position.set(o.x + o.w / 2, o.y, o.z + o.d / 2); v.g.rotation.y = o.rx && BESIDE.includes(o.p) ? facing(o, o.rx) * Math.PI / 2 : 0; v.o = o;
    }
    for (const [k, v] of ghosts) if (!want.has(k)) { scene.remove(v.g); ghosts.delete(k); }
    lawn.material.color.copy(lin(S.plan ? '#2a5bd7' : S.idea.moved ? '#4fa866' : '#5583ee')); poke(90);
  }

  // ---- camera
  const T0 = { th: .62, ph: .98, r: 25, x: 0, y: .6, z: 0 }, C = { ...T0 }, G = { ...T0 }; let before = null, planOn = false;
  function center(now) {
    const a = [...S.idea.items.filter(i => i.p).map(i => { const [w, d] = dim(i); return { x: i.x, z: i.z, w, d }; }), ...S.outline]; if (!a.length) a.push({ x: -4, z: -3, w: 9, d: 6 });
    const x0 = Math.min(...a.map(b => b.x)), x1 = Math.max(...a.map(b => b.x + b.w)), z0 = Math.min(...a.map(b => b.z)), z1 = Math.max(...a.map(b => b.z + b.d));
    Object.assign(G, T0, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.max(12, Math.min(52, Math.hypot(x1 - x0, z1 - z0) * 1.6 / Math.min(1, cam.aspect * .92))) });
    if (S.plan) { before = { ph: T0.ph, th: T0.th }; G.ph = .06; G.th = 0; } if (now) Object.assign(C, G); poke();
  }
  function setPlan(on) { if (on === planOn) return; planOn = on; if (on) before = { ph: G.ph, th: G.th }; G.ph = on ? .06 : before.ph; G.th = on ? 0 : before.th; poke(); }
  function focus(id) { const v = view.get(id); if (v) { G.x = v.g.position.x; G.z = v.g.position.z; G.r = Math.min(G.r, 17); poke(); } }
  function size() { const b = host.getBoundingClientRect(); if (!b.width || !b.height) return; ren.setPixelRatio(Math.min(2, devicePixelRatio || 1)); ren.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; cam.setViewOffset(b.width, b.height, 0, -Math.min(34, b.height * .08), b.width, b.height); draw(); poke(); }
  const ro = new ResizeObserver(size); ro.observe(host);
  const ease = t => { t = Math.max(0, Math.min(1, t)); return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; };

  // ---- labels never cover each other: the closest one wins, the rest wait
  const LD = new Map(), V = new THREE.Vector3();
  function labels() {
    const b = cv.getBoundingClientRect(), W = b.width, H = b.height, LW = W < 500 ? 118 : 136, seen = new Set(), used = [], list = [];
    const push = (id, t, c, cls, pos, up, pri, rank) => { V.copy(pos); V.y += up; const d = V.distanceTo(cam.position); V.project(cam); if (V.z < 1) list.push({ id, t, c, cls, x: (V.x + 1) * W / 2, y: (1 - V.y) * H / 2, d: pri ? -999 : d - (rank || 0) }); };
    for (const i of L.order) { const v = view.get(i.id); if (!v || !v.g.visible || !(S.labels || i.id === S.sel)) continue; const on = i.id === S.sel || S.watch?.now === i.id;
      if (i.p === 'slab') { V.copy(v.g.position); V.z += dim(i)[1] / 2; push(i.id, i.t, PARTS.slab.c, on ? 'on' : S.striped.has(i.id) ? 'bad' : '', V.clone(), .3, on, 200); } else push(i.id, i.link ? 'House inside: ' + i.t : i.t, PARTS[i.p].c, on ? 'on' : S.striped.has(i.id) ? 'bad' : '', v.g.position, dim(i)[2] + .15, on, i.p === 'roof' ? 300 : i.p === 'room' ? 100 : 0); }
    if (S.labels) for (const [k, v] of ghosts) if (v.o.p === 'room') push('g' + k, v.o.name, '#ffffff', 'faint', v.g.position, 1.3, false, 100);
    for (const o of list.sort((a, b) => a.d - b.d)) {
      const x = Math.max(6, Math.min(W - LW - 6, o.x - LW / 2)), y = o.y - 46; if (y < 108 || y > H - 146 || o.x < -40 || o.x > W + 40) continue;
      if (used.some(u => Math.abs(u[0] - x) < LW + 4 && Math.abs(u[1] - y) < 50)) continue; used.push([x, y]);
      let e = LD.get(o.id); if (!e) { e = document.createElement('div'); e.append(document.createElement('span')); labelBox.append(e); LD.set(o.id, e); }
      if (e.textContent !== o.t) e.firstChild.textContent = o.t; e.style.setProperty('--c', o.c); e.className = o.cls; e.style.transform = `translate(${x}px,${y}px)`; e.hidden = false; seen.add(o.id);
    }
    for (const [k, e] of LD) if (!seen.has(k)) { if (view.has(k) || [...ghosts.keys()].some(g => 'g' + g === k)) e.hidden = true; else { e.remove(); LD.delete(k); } }
  }
  const draw = () => { if (S) { ren.render(scene, cam); labels(); } };
  let last = 0;
  function tick(ms) {
    requestAnimationFrame(tick); const dt = Math.min(.05, (ms - last) / 1000); last = ms; if (!S) return;
    if (S.watch) { S.watch.tick(dt); poke(2); } if (wake-- <= 0) { wake = 0; return; }
    const k = still ? 1 : 1 - Math.exp(-dt * 9); if (S.watch && !still && !S.watch.hold) G.th += dt * .12;
    let move = 0; for (const q in C) { const d = (G[q] - C[q]) * k; C[q] += d; move += Math.abs(d); }
    cam.position.set(C.x + C.r * Math.sin(C.ph) * Math.sin(C.th), C.y + C.r * Math.cos(C.ph), C.z + C.r * Math.sin(C.ph) * Math.cos(C.th)); cam.lookAt(C.x, C.y, C.z);
    for (const i of L.order) {
      const v = view.get(i.id); if (!v) continue; const [w, d] = dim(i), idx = S.watch ? S.watch.ids.indexOf(i.id) : -1; v.g.visible = !S.watch || idx <= S.watch.k; if (!v.g.visible) { v.age = 0; continue; }
      if (v.age < 1) move = 1; v.age = still ? 1 : Math.min(1, v.age + dt * (S.watch ? .8 : 1.9)); const a = v.age, p = v.g.position, tx = i.x + w / 2, tz = i.z + d / 2, ty = L.at[i.id].y, tr = spin(i);
      move += Math.abs(tx - p.x) + Math.abs(tz - p.z) + Math.abs(ty - p.y) + Math.abs(tr - v.rot) > .004 ? 1 : 0;
      p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; p.y += (ty - p.y) * k; v.rot += (tr - v.rot) * k; v.g.rotation.y = v.rot;
      v.wi.visible = S.plan || a < 1; v.wi.scale.y = Math.max(.01, Math.min(1, a * 2)); v.so.visible = a > .45 || S.plan; v.so.scale.y = S.plan ? 1 : Math.max(.01, ease((a - .45) / .55));
    }
    if (move > .002) poke(8);
    const si = S.sel && !S.watch && S.idea.items.find(i => i.id === S.sel && i.p); ring.visible = !!si;
    if (si) { const [w, d, h] = dim(si), p = view.get(S.sel).g.position; ring.position.set(p.x, p.y + h / 2, p.z); ring.scale.set(w + .12, h + .12, d + .12); ring.material.color.set(S.plan ? '#ffc928' : '#10204a'); }
    draw();
  }

  // ---- touch and mouse
  const rc = new THREE.Raycaster(), ptr = new Map(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); let dn = null, gap = 0, mid = null;
  const ray = e => { const b = cv.getBoundingClientRect(); rc.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam); };
  const pickAt = e => { ray(e); const h = rc.intersectObjects([...view.values()].filter(v => v.g.visible).map(v => v.so), true)[0]; return h ? h.object.userData.id : null; };
  const ground = (e, y) => { ray(e); pl.constant = -y; return rc.ray.intersectPlane(pl, new THREE.Vector3()); };
  const ghostAt = (e, p) => { ray(e); const h = rc.intersectObjects([...ghosts.values()].filter(v => v.o.p === p).map(v => v.so.children[0]), false)[0]; return h ? [...ghosts.values()].find(v => v.so.children[0] === h.object).o : null; };
  const two = () => { const [a, b] = [...ptr.values()]; return [Math.hypot(a.x - b.x, a.y - b.y), (a.x + b.x) / 2, (a.y + b.y) / 2]; };
  const pan = (dx, dy) => { const s = G.r * .0016, m = LOT; G.x = Math.max(-m, Math.min(m, G.x - (dx * Math.cos(C.th) + dy * Math.sin(C.th)) * s)); G.z = Math.max(-m, Math.min(m, G.z + (dx * Math.sin(C.th) - dy * Math.cos(C.th)) * s)); poke(); };
  const zoom = f => { G.r = Math.max(7, Math.min(60, G.r * f)); poke(); };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 2) { [gap, ...mid] = two(); if (dn) dn.moved = true; return; } if (ptr.size > 2) return;
    const id = S.watch ? null : pickAt(e); dn = { x: e.clientX, y: e.clientY, id, moved: false, pan: e.button === 2 || e.shiftKey };
    if (id && id === S.sel && !S.arm && !S.locked) { const i = S.idea.items.find(k => k.id === id), y = L.at[id].y, p = ground(e, y); if (p) dn.grab = { i, y, ox: p.x - i.x, oz: p.z - i.z }; } };
  cv.onpointermove = e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptr.size === 2) { const [d, x, y] = two(); if (gap && d) zoom(gap / d); pan(x - mid[0], y - mid[1]); gap = d; mid = [x, y]; return; }
    if (!dn || ptr.size > 1) return; if (!dn.moved && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) < 7) return;
    if (!dn.moved) { dn.moved = true; if (dn.grab) onGrab(dn.grab.i.id); }
    if (dn.grab) { const q = ground(e, dn.grab.y); if (!q) return; onDrag(dn.grab.i.id, Math.round(q.x - dn.grab.ox), Math.round(q.z - dn.grab.oz)); L = solve(look().idea); poke(); }
    else if (dn.pan) pan(dx, dy); else { G.th -= dx * .007; G.ph = Math.max(.05, Math.min(1.42, G.ph - dy * .006)); poke(); } };
  cv.onpointerup = e => { ptr.delete(e.pointerId); const d = dn; if (ptr.size) return; dn = null; if (!d) return; if (d.moved) { if (d.grab) onDrop(d.grab.i.id); return; } if (S.watch) return;
    if (S.arm) { const o = ghostAt(e, S.arm.p); if (o) return onTap({ x: o.x + o.w / 2, z: o.z + o.d / 2, slot: o.key }); const q = ground(e, d.id ? L.at[d.id].top : 0); if (q) onTap({ x: q.x, z: q.z, id: d.id }); return; }
    onTap({ id: d.id }); };
  cv.onpointercancel = e => { ptr.delete(e.pointerId); if (dn?.grab && dn.moved) onDrop(dn.grab.i.id); dn = null; };
  cv.oncontextmenu = e => e.preventDefault(); cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); host.dispatchEvent(new Event('lost3d')); });
  requestAnimationFrame(tick);
  // `project` tells tests and the walkthrough where a spot on the lot is on screen.
  const project = (x, y, z) => { const b = cv.getBoundingClientRect(); V.set(x, y, z).project(cam); return { x: b.left + (V.x + 1) * b.width / 2, y: b.top + (1 - V.y) * b.height / 2 }; };
  return { sync, center, setPlan, focus, size, project, drop: () => view.forEach(v => { v.age = 1; }), restart: () => view.forEach(v => { v.age = 0; }), idle: () => wake <= 0, canvas: cv };
}
