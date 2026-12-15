// 共用：四肢關節衛教模型（以戴醫師注射模型的網格包為基底）
// 每個頁面只要提供 cfg：主題、病理階段與說明文字。
window.JOINT = async function (cfg) {
  const {v3, C, mat, glow, tubeGeo, sph, setup, loadPack, extreme, tween, stepTweens, clicker} = EDU;
  const $ = s => document.querySelector(s);
  const {renderer, scene, camera, controls} = setup($('#stage'));
  renderer.localClippingEnabled = true;
  const LIG = '#19d9b0', MEN = '#3fb4ff', RET = '#7af0d8', BUR = '#ffd9a0', TEN = '#efe3cf', MUS = '#c8475e', SPL = '#f4eee0';
  const B = {}, M = {}, Z = {}, NV = {}, T = {}, clickables = [], S = {};
  let cur = null, pulseT = 0;
  const OVER = {
    lig: {label: '韌帶肌腱全覽', text: ['韌帶與肌腱全覽', '綠色是韌帶、淺綠是支持帶、白色是肌腱（真實網格）。點任一條看名稱與功能。']},
    nv: {label: '神經血管', text: ['周邊神經與血管', '黃色是神經、紅色是動脈、藍色是靜脈（Z-Anatomy 真實網格）。注射時要避開這些構造。點任一條看名稱。']},
    mus: {label: '肌肉肌腱', text: ['周邊肌肉與肌腱', '真實肌肉網格（BodyParts3D）：紅色是肌腹，淺色是靠近關節的肌腱段。點任一條看名稱。']}
  };
  const order = [...cfg.order, ...Object.keys(OVER)];
  $('#bar').innerHTML = order.map(k => `<button data-k="${k}">${(cfg.topics[k] || OVER[k]).label}</button>`).join('') + '<button id="reset">恢復正常</button>';
  const info = a => { $('#info').innerHTML = `<h4>${a[0]}</h4><p>${a[1]}</p>`; };
  const col = (m, c) => { m.material.color.set(c); if (m.material.emissive) m.material.emissive.set(c); };
  const tag = (o, k) => { o.userData.k = k; if (!clickables.includes(o)) clickables.push(o); return o; };
  const needle = (tip, dir, len = 80) => { const n = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, len, 10), mat('#d9d9e0', {metalness: .8, roughness: .25})); dir = dir.clone().normalize(); n.position.copy(tip).addScaledVector(dir, len / 2); n.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); n.visible = false; scene.add(n); return n; };
  const cones = (pts, r = 3.2, h = 10) => pts.map(([p, d]) => { const s = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), mat(C.bone)); s.position.copy(p); s.quaternion.setFromUnitVectors(v3(0, 1, 0), d.clone().normalize()); s.scale.setScalar(.01); scene.add(s); return s; });
  const drop = (p, r = 6, c = '#7fe6ff') => { const d = new THREE.Mesh(sph, glow(c, {transparent: true, opacity: .55, emissiveIntensity: .5, depthWrite: false})); d.position.copy(p); d.scale.setScalar(.01); d.userData.r = r; scene.add(d); return d; };
  const grow = (o, on, r) => { o.visible = true; tween(o.scale, on ? {x: r || o.userData.r, y: r || o.userData.r, z: r || o.userData.r} : {x: .01, y: .01, z: .01}); };
  const sc = (o, x, y = x, z = x) => tween(o.scale, {x, y, z});
  const paint = (o, c, ei) => { o.material.color.set(c); if (o.material.emissive) { o.material.emissive.set(c); if (ei != null) o.material.emissiveIntensity = ei; } };
  const lesion = (p, s, c, k) => { const m = new THREE.Mesh(sph, glow(c, {transparent: true, opacity: .8})); m.position.copy(p); m.scale.set(...s); m.userData.s0 = s.slice(); scene.add(m); if (k) tag(m, k); return m; };
  const center = g => { const c = g.boundingBox.getCenter(v3()); g.translate(-c.x, -c.y, -c.z); g.computeBoundingBox(); return c; };
  function tearable(mesh, gap = 2.5) {
    const p = mesh.geometry.attributes.position, c = mesh.position, far = from => { let b = null, bd = -1; for (let i = 0; i < p.count; i++) { const v = v3(p.getX(i), p.getY(i), p.getZ(i)).add(c); const d = v.distanceTo(from); if (d > bd) { bd = d; b = v; } } return b; };
    const a = far(c.clone()), b = far(a), ax = b.clone().sub(a).normalize(), mid = a.clone().lerp(b, .5);
    return [1, -1].map(sg => { const n = ax.clone().multiplyScalar(sg), pl = new THREE.Plane(); pl.setFromNormalAndCoplanarPoint(n, mid.clone().addScaledVector(n, 1.2));
      const m = new THREE.Mesh(mesh.geometry, glow(C.red, {side: THREE.DoubleSide, clippingPlanes: [pl]})); m.position.copy(c).addScaledVector(n, gap); m.visible = false; m.userData.k = mesh.userData.k; scene.add(m); clickables.push(m); return m; });
  }
  // 依 y 值把肌肉著色：靠近關節為肌腱色
  const tc = new THREE.Color(TEN), mc = new THREE.Color(MUS);
  function shadeMuscle(g, zone) {
    const p = g.attributes.position, colr = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { let t = 1; if (zone) { const d = Math.abs(p.getY(i) - (zone[2] || 0)); t = Math.max(0, Math.min(1, (d - zone[0]) / (zone[1] - zone[0]))); } const cc = tc.clone().lerp(mc, t); colr.set([cc.r, cc.g, cc.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  }
  const {man, geos} = await loadPack(cfg.pack || './');
  const POI = man.POI || {}, P = k => v3(...POI[k]);
  for (const m of man.meshes) {
    const g = geos[m.key || m.id], id = m.key || m.id, zh = (m.zh || '').replace(/^.*：/, '');
    if (m.kind === 'muscle') {
      const tendon = (cfg.tendonMuscles || []).includes(id);
      if (!tendon) shadeMuscle(g, (cfg.muscleZone || {})[id] || cfg.defaultZone);
      const mm = new THREE.Mesh(g, tendon ? mat(SPL, {roughness: .35, side: THREE.DoubleSide}) : mat('#ffffff', {vertexColors: true, side: THREE.DoubleSide, roughness: .6}));
      mm.userData = {k: 'name', name: (cfg.names || {})[id] || id, txt: tendon ? '真實肌腱網格（BodyParts3D）。' : '真實肌肉網格（BodyParts3D）。紅色是肌腹，淺色是肌腱段。'};
      mm.visible = false; scene.add(mm); M[id] = mm; clickables.push(mm);
    } else if (['zl', 'zs', 'zn', 'zv', 'spl'].includes(m.kind)) {
      const c = center(g);
      const color = m.kind === 'zs' ? BUR : m.kind === 'zn' ? C.nerve : m.kind === 'zv' ? (/動脈/.test(m.zh) ? '#ff2a2a' : '#2f6bff') : m.kind === 'spl' ? SPL : /半月板|盂唇|關節盤/.test(m.zh) ? MEN : /支持帶|腱膜|筋膜/.test(m.zh) ? RET : LIG;
      const mm = new THREE.Mesh(g, m.kind === 'spl' ? mat(color, {roughness: .35, side: THREE.DoubleSide}) : glow(color, {emissiveIntensity: m.kind === 'zl' ? .15 : .3, side: THREE.DoubleSide})); mm.position.copy(c);
      mm.userData = {k: 'name', name: zh || id, txt: (m.text || '') + (m.kind === 'spl' ? '（SPL Knee Atlas 真實肌腱網格）' : '（Z-Anatomy 真實網格）'), base: color, kind: m.kind};
      scene.add(mm); clickables.push(mm);
      if (m.kind === 'zn' || m.kind === 'zv') { NV[id] = mm; mm.visible = false; } else if (m.kind === 'spl') T[id] = mm; else { Z[id] = mm; if (m.kind === 'zs') mm.visible = false; }
    } else { B[id] = new THREE.Mesh(g, mat(C.bone, {side: THREE.DoubleSide, transparent: true, opacity: 1})); B[id].userData.kind = m.kind; scene.add(B[id]); }
  }
  const ctx = {v3, C, mat, glow, tubeGeo, sph, extreme, tween, scene, B, M, Z, NV, T, geos, POI, P, tag, needle, cones, tearable, col, BUR, LIG, SPL, center, drop, grow, sc, paint, lesion, sph};
  for (const k of cfg.order) { const t = cfg.topics[k]; S[k] = Object.assign({stage: 0}, t.build(ctx, k)); }
  for (const k in OVER) S[k] = {stage: 0, at: v3(...(cfg.overAt || [0, 0, 0])), cam: v3(...(cfg.overCam || [300, 80, 260]))};
  $('#status').style.display = 'none';

  function setStage(k, st) {
    const t = cfg.topics[k]; if (!t) return; const s = S[k]; s.stage = st;
    t.apply(s, st, ctx);
    if (k === cur) info(t.stages[st]);
  }
  let fly = null;
  function focus(k, doFly = true) {
    for (const o of cfg.order) if (o !== k && S[o].stage) setStage(o, 0);
    for (const o of cfg.order) (S[o].extra || []).forEach(m => m.visible = o === k);
    cur = k; const t = cfg.topics[k] || {}, s = S[k];
    document.querySelectorAll('#bar [data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === k));
    info(t.stages ? t.stages[s.stage] : OVER[k].text);
    const sh = t.show || {};
    for (const id in M) { const mm = M[id], gh = (t.ghost || []).includes(id); mm.visible = k === 'mus' || (sh.mus || []).includes(id) || gh; mm.material.transparent = gh; mm.material.opacity = gh ? .35 : 1; mm.material.depthWrite = !gh; }
    for (const id in NV) NV[id].visible = k === 'nv' || (sh.nv || []).includes(id);
    for (const id in Z) { const z = Z[id]; z.visible = z.userData.kind === 'zs' ? (sh.zs || []).includes(id) : t.onlyZ ? t.onlyZ.includes(id) : !(cfg.hideZ || []).includes(id) || k === 'lig'; }
    for (const id in T) T[id].visible = !t.onlyZ;
    for (const id in B) { const thin = (t.thin || []).includes(id); B[id].material.opacity = thin ? .3 : 1; B[id].material.depthWrite = !thin; B[id].visible = !(t.hide || []).includes(id); }
    if (t.onFocus) t.onFocus(s, ctx);
    const at = s.at || v3(...t.at), cam = s.cam || v3(...t.cam), pos = at.clone().add(cam);
    if (doFly) fly = {p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: at.clone(), t: 0}; else { camera.position.copy(pos); controls.target.copy(at); }
  }
  // 只讓目前主題的構造可以點
  const pickable = () => cur === 'lig' ? [...Object.values(Z).filter(o => o.visible && o.userData.kind === 'zl'), ...Object.values(T)] : cur === 'nv' ? Object.values(NV) : cur === 'mus' ? Object.values(M) : clickables.filter(o => o.visible && o.userData.k === cur);
  clicker(renderer, camera, pickable, o => {
    const k = o.userData.k;
    if (OVER[cur] || !cfg.topics[k]) { info([o.userData.name, o.userData.txt]); return; }
    setStage(k, (S[k].stage + 1) % cfg.topics[k].stages.length);
  });
  document.querySelectorAll('#bar [data-k]').forEach(b => b.onclick = () => focus(b.dataset.k));
  $('#reset').onclick = () => cfg.order.forEach(k => setStage(k, 0));
  window.__model = {setStage, focus, S};
  const q = new URLSearchParams(location.search).get('s'); focus(S[q] ? q : cfg.order[0], false);
  const clock = new THREE.Clock();
  (function tick() {
    const dt = Math.min(clock.getDelta(), .05); pulseT += dt; stepTweens(dt);
    if (fly) { fly.t = Math.min(1, fly.t + dt / 1.1); const e = 1 - Math.pow(1 - fly.t, 3); camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e); if (fly.t >= 1) fly = null; }
    const I = .25 + .5 * (.55 + .45 * Math.sin(pulseT * 5));
    for (const k of cfg.order) { const s = S[k]; if (s.stage === 1 && s.glow) s.glow.forEach(m => { if (m.material.emissive) m.material.emissiveIntensity = I; }); }
    controls.update(); renderer.render(scene, camera); requestAnimationFrame(tick);
  })();
};
