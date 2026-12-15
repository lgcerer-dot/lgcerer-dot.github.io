// 共用：真人網格衛教模型（BodyParts3D）
window.EDU = (() => {
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const C = {bone: '#f3e7c9', disc: '#1fb5ff', nerve: '#ffd400', dura: '#ff8a00', red: '#ff2a2a', joint: '#ffb070', cart: '#9fe3ff', gray: '#8a8a8a'};
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .55, metalness: 0}, o));
  const glow = (c, o = {}) => mat(c, Object.assign({emissive: c, emissiveIntensity: .35, roughness: .35}, o));
  const tubeGeo = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(30, pts.length * 20), r, 14, false);
  const sph = new THREE.SphereGeometry(1, 40, 24);
  function setup(stage) {
    const renderer = new THREE.WebGLRenderer({antialias: true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
    stage.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#241a14');
    const camera = new THREE.PerspectiveCamera(32, 1, 2, 5000);
    const controls = new THREE.OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.dampingFactor = .08;
    scene.add(new THREE.HemisphereLight(0xfff4e6, 0x3a2a20, .75));
    [[-300, 400, -500, .9], [400, 100, 400, .5], [0, -200, 600, .35]].forEach(a => { const l = new THREE.DirectionalLight(0xffffff, a[3]); l.position.set(a[0], a[1], a[2]); scene.add(l); });
    const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    addEventListener('resize', resize); resize();
    return {renderer, scene, camera, controls};
  }
  async function loadPack(dir) {
    const man = await (await fetch(dir + 'anatomy.json')).json();
    const txt = await (await fetch(dir + 'anatomy-mesh.txt')).text();
    const raw = atob(txt.trim()), u = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
    const geos = {};
    for (const m of man.meshes) {
      const q = new Int16Array(u.buffer, m.off, m.nv * 3), pos = new Float32Array(q.length);
      for (let i = 0; i < q.length; i++) pos[i] = q[i] * man.scale;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(u.buffer, m.ioff, m.nt * 3), 1));
      g.computeVertexNormals(); g.computeBoundingBox(); let key = m.id; while (geos[key]) key += '_'; m.key = key; geos[key] = g;
    }
    return {man, geos};
  }
  // 取某高度範圍內 x 最大／最小的頂點
  function extreme(g, y0, y1, dir) {
    const p = g.attributes.position; let best = null;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0 || y > y1) continue; const x = p.getX(i) * dir;
      if (!best || x > best.k) best = {k: x, v: v3(p.getX(i), y, p.getZ(i))}; }
    return best && best.v;
  }
  const tweens = new Set();
  function tween(obj, to, dur = .9) { obj._tw = {from: Object.assign({}, ...Object.keys(to).map(k => ({[k]: obj[k]}))), to, t: 0, dur}; tweens.add(obj); }
  function stepTweens(dt) { for (const o of tweens) { const w = o._tw; w.t = Math.min(1, w.t + dt / w.dur); const e = w.t < .5 ? 2 * w.t * w.t : 1 - Math.pow(-2 * w.t + 2, 2) / 2;
    for (const k in w.to) o[k] = w.from[k] + (w.to[k] - w.from[k]) * e; if (w.t >= 1) tweens.delete(o); } }
  function clicker(renderer, camera, list, cb) {
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
    renderer.domElement.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
    renderer.domElement.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(typeof list === 'function' ? list() : list, false)[0]; if (hit) cb(hit.object);
    });
  }
  return {v3, C, mat, glow, tubeGeo, sph, setup, loadPack, extreme, tween, stepTweens, clicker};
})();
