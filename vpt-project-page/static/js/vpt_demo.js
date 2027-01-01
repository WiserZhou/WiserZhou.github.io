// Interactive VPT demo: object voxels placed with a chosen pose in the camera frame, a camera frustum with the input
// crop on its image plane, and a slider that sends every voxel to the pixel the network predicts for it.
// Data per example (static/demo/<id>/): meta.json, data.bin, crop.jpg, mask.png.
import * as THREE from './three.min.js';

const FIELD_INFO = {
  gt: { label: 'Ground truth', color: '#8a8f99' },
  single: { label: 'Single head', color: '#e34948' },
  h1: { label: 'Head 1', color: '#2a78d6' },
  h2: { label: 'Head 2', color: '#eb6834' },
  h3: { label: 'Head 3', color: '#1baf7a' },
  h4: { label: 'Head 4', color: '#eda100' },
};
const ORDER = ['single', 'h1', 'h2', 'h3', 'h4', 'gt'];

function circleTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function loadImage(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}

// OpenCV camera frame (x right, y down, z forward, metres) -> three.js (y up, looking down -z)
const cv2gl = (x, y, z, out, i) => { out[i] = x; out[i + 1] = -y; out[i + 2] = -z; };

export function initVptDemo(opts) {
  const root = document.getElementById(opts.rootId);
  const viewerEl = root.querySelector('.demo-viewer');
  const infoEl = root.querySelector('.demo-info');
  const poseBar = root.querySelector('.demo-poses');
  const slider = root.querySelector('.demo-morph');
  const sliderVal = root.querySelector('.demo-morph-val');
  const opacity = root.querySelector('.demo-opacity');
  const emptyToggle = root.querySelector('.demo-empty');
  const ghostToggle = root.querySelector('.demo-ghost');
  const maskToggle = root.querySelector('.demo-mask');
  const thumbs = root.querySelector('.demo-thumbs');
  const loading = root.querySelector('.demo-loading');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  viewerEl.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.005, 20);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  const sprite = circleTexture();

  let ex = null;            // current example
  let field = 'single';     // current pose / field
  let camView = false;      // looking through the data camera
  let anim = null;          // pose-switch animation

  function resize() {
    const w = viewerEl.clientWidth, h = viewerEl.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (camView) setCameraProjection(); else camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(viewerEl);

  // projection of the data camera (crop intrinsics), with the 518 px crop fitted to the canvas height
  function setCameraProjection() {
    const w = viewerEl.clientWidth, h = viewerEl.clientHeight, S = ex.meta.size;
    const s = Math.min(h, w) / S;
    const [fx, fy, cx, cy] = ex.meta.K;
    const fxp = fx * s, fyp = fy * s, cxp = w / 2 + (cx - S / 2) * s, cyp = h / 2 + (cy - S / 2) * s;
    const n = camera.near, f = camera.far;
    camera.projectionMatrix.set(
      2 * fxp / w, 0, 1 - 2 * cxp / w, 0,
      0, 2 * fyp / h, 2 * cyp / h - 1, 0,
      0, 0, -(f + n) / (f - n), -2 * f * n / (f - n),
      0, 0, -1, 0);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  function enterCameraView() {
    if (!ex) return;
    camView = true; controls.enabled = false;
    camera.position.set(0, 0, 0); camera.up.set(0, 1, 0); camera.lookAt(0, 0, -1);
    setCameraProjection();
    root.querySelector('.demo-camview').classList.add('on');
  }
  function leaveCameraView(resetOrbit) {
    if (!ex) return;
    if (!camView && !resetOrbit) return;
    const wasCam = camView;
    camView = false; controls.enabled = true;
    if (resetOrbit || !wasCam) { camera.fov = 40; camera.updateProjectionMatrix(); sideView(); }
    else {
      // keep the camera viewpoint and start orbiting around the object from there
      const h = viewerEl.clientHeight, w = viewerEl.clientWidth, S = ex.meta.size, fy = ex.meta.K[1];
      camera.fov = 2 * Math.atan((S / 2) * (h / Math.min(h, w)) / fy) * 180 / Math.PI;
      camera.updateProjectionMatrix();
      controls.target.set(0, 0, -ex.z0); controls.update();
    }
    root.querySelector('.demo-camview').classList.remove('on');
  }
  function sideView() {
    // frame the image plane and the object together, seen from the side of the viewing ray
    const m = ex.meta, t = m.poses[m.selected].t, [fx, fy, cx, cy] = m.K, S = m.size;
    const obj = new THREE.Vector3(t[0], -t[1], -t[2]);
    const pc = new THREE.Vector3((S / 2 - cx) / fx * ex.zp, -(S / 2 - cy) / fy * ex.zp, -ex.zp);
    const target = obj.clone().add(pc).multiplyScalar(0.5);
    const ray = obj.clone().normalize();
    const side = new THREE.Vector3().crossVectors(ray, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(side, ray).normalize();
    const d = obj.distanceTo(pc) * 1.0 + 1.9 * ex.D;
    const dir = side.multiplyScalar(-0.72).add(up.multiplyScalar(0.3)).add(ray.multiplyScalar(-0.62)).normalize();
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(dir, d);
    camera.up.set(0, 1, 0);
    controls.update();
  }

  function startPositions(key) {
    // voxel centres placed with the pose of `key` (camera frame), converted to three.js coordinates
    const m = ex.meta, P = m.poses[key], R = P.R, t = P.t, N = m.n;
    const out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const X = ex.obj[3 * i], Y = ex.obj[3 * i + 1], Z = ex.obj[3 * i + 2];
      cv2gl(R[0][0] * X + R[0][1] * Y + R[0][2] * Z + t[0],
            R[1][0] * X + R[1][1] * Y + R[1][2] * Z + t[1],
            R[2][0] * X + R[2][1] * Y + R[2][2] * Z + t[2], out, 3 * i);
    }
    return out;
  }
  function targetPositions(key) {
    // predicted pixel of every voxel, placed on the image plane of the frustum
    const m = ex.meta, k = m.fields.indexOf(key), N = m.n, [fx, fy, cx, cy] = m.K, zp = ex.zp * 0.998;
    const uv = ex.uv, base = k * N * 2, out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const u = uv[base + 2 * i] / 100, v = uv[base + 2 * i + 1] / 100;
      cv2gl((u - cx) / fx * zp, (v - cy) / fy * zp, zp, out, 3 * i);
    }
    return out;
  }

  function applyMorph() {
    if (!ex) return;
    const a = ex.start[field], b = ex.target[field], s = parseFloat(slider.value), N = ex.meta.n;
    const e = s * s * (3 - 2 * s);
    const occN = ex.meta.n_occ;
    const pOcc = ex.occPts.geometry.attributes.position.array, pEmp = ex.empPts.geometry.attributes.position.array;
    let from = ex.prevStart;   // pose-switch animation blends the 3D positions
    const blend = anim ? anim.k : 1;
    for (let i = 0; i < N; i++) {
      for (let d = 0; d < 3; d++) {
        let st = a[3 * i + d];
        if (from && blend < 1) st = from[3 * i + d] * (1 - blend) + st * blend;
        const v = st * (1 - e) + b[3 * i + d] * e;
        if (i < occN) pOcc[3 * i + d] = v; else pEmp[3 * (i - occN) + d] = v;
      }
    }
    ex.occPts.geometry.attributes.position.needsUpdate = true;
    ex.empPts.geometry.attributes.position.needsUpdate = true;
    const endLabel = field === 'gt' ? 'ground-truth pixels' : 'predicted pixels';
    sliderVal.textContent = s < 0.02 ? '3D voxels' : s > 0.98 ? endLabel : Math.round(s * 100) + '%';
    slider.setAttribute('aria-valuetext', sliderVal.textContent);
  }

  function updateInfo() {
    const m = ex.meta;
    let html;
    if (field === 'gt') {
      html = '<b>Ground truth.</b> Voxels placed with the annotated pose; at 100% they land on their true pixels.';
    } else {
      const sc = m.field_scale[field], dz = m.depth_err_d[field];
      const magnitude = Math.abs(dz).toFixed(2);
      const depthText = magnitude === '0.00' ? magnitude : (dz < 0 ? '-' : '+') + magnitude;
      const far = dz > 0.02 ? 'too far' : dz < -0.02 ? 'too near' : 'about right';
      const sel = field === m.selected ? ' <span class="demo-badge">selected by VPT</span>' : '';
      html = `<b style="color:${FIELD_INFO[field].color}">${FIELD_INFO[field].label}</b>${sel} · field scale <b>${sc.toFixed(2)}</b> · depth error <b>${depthText}</b> × diameter (${far})`;
    }
    infoEl.innerHTML = html;
    poseBar.querySelectorAll('button').forEach(b => {
      b.classList.toggle('on', b.dataset.k === field);
      b.setAttribute('aria-pressed', b.dataset.k === field);
    });
  }

  function setField(k, animate = true) {
    if (!ex) return;
    if (animate && k !== field) {
      ex.prevStart = ex.start[field].slice();
      anim = { t0: performance.now(), k: 0 };
    }
    field = k;
    ex.ghost.visible = ghostToggle.checked && field !== 'gt';
    updateInfo(); applyMorph();
  }

  function setImage() {
    const t = maskToggle.checked ? ex.texMasked : ex.texPlain;
    ex.plane.material.map = t; ex.plane.material.needsUpdate = true;
  }

  function clearExample() {
    if (!ex) return;
    scene.remove(ex.group);
    ex.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  }

  let pendingLoad;
  async function loadExample(item) {
    pendingLoad?.abort();
    pendingLoad = new AbortController();
    const { signal } = pendingLoad;
    loading.textContent = 'Loading…';
    loading.style.display = 'flex';
    const dir = opts.base + '/' + item.id + '/';
    async function read(file) {
      const response = await fetch(dir + file, { signal });
      if (!response.ok) throw new Error(file + ' returned ' + response.status);
      return response;
    }
    try {
      const [meta, buf, img, mask] = await Promise.all([
        read('meta.json').then(r => r.json()),
        read('data.bin').then(r => r.arrayBuffer()),
        loadImage(dir + 'crop.jpg'), loadImage(dir + 'mask.png')]);
      // Image loads can still finish after a more recent selection.
      if (signal.aborted) return;
      showExample(item, meta, buf, img, mask);
      loading.style.display = 'none';
    } catch (error) {
      if (signal.aborted) return;
      loading.textContent = 'Could not load this example. Select a thumbnail to try again.';
      console.error(error);
    }
  }

  function showExample(item, meta, buf, img, mask) {
    const N = meta.n, off = 3 * N + ((4 - (3 * N) % 4) % 4);
    const ijk = new Uint8Array(buf, 0, 3 * N), uv = new Uint16Array(buf, off, 6 * N * 2);
    const obj = new Float32Array(3 * N), col = new Float32Array(3 * N);
    for (let i = 0; i < 3 * N; i++) {
      const x = ijk[i] / 64 - 0.5;                       // normalized object coordinate in [-0.5, 0.5]
      obj[i] = x * meta.scale_m + meta.center_m[i % 3];
      col[i] = Math.min(1, Math.max(0, x + 0.5));
    }
    const z0 = meta.poses[meta.selected].t[2];
    const D = meta.diameter_m;
    const e = { meta, uv, obj, z0, D, zp: Math.max(z0 * 0.3, z0 - 1.6 * D), start: {}, target: {}, group: new THREE.Group() };
    clearExample();
    ex = e;  // startPositions/targetPositions read `ex`
    for (const k of meta.fields) { e.start[k] = startPositions(k); e.target[k] = targetPositions(k); }

    // points: occupied voxels (solid) and the sparse empty-voxel sample (faint)
    const vox = meta.scale_m / 64;
    const mk = (a, b, size, opacityV) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((b - a) * 3), 3));
      g.setAttribute('color', new THREE.BufferAttribute(col.slice(3 * a, 3 * b), 3));
      // all points are in the transparent pass so that the image plane (renderOrder -1) is always drawn underneath
      const m = new THREE.PointsMaterial({ size, vertexColors: true, map: sprite, alphaTest: 0.5, transparent: true, opacity: opacityV, sizeAttenuation: true, depthWrite: opacityV >= 1 });
      const pts = new THREE.Points(g, m); pts.renderOrder = 1; return pts;
    };
    e.occPts = mk(0, meta.n_occ, vox * 1.5, 1);
    e.empPts = mk(meta.n_occ, N, vox * 1.8, 0.35);
    e.empPts.visible = emptyToggle.checked;
    // ghost: occupied voxels at the GT pose
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.BufferAttribute(e.start.gt.slice(0, 3 * meta.n_occ), 3));
    e.ghost = new THREE.Points(gg, new THREE.PointsMaterial({ size: vox * 1.1, color: 0x9aa0aa, map: sprite, alphaTest: 0.5, transparent: true, opacity: 0.35, depthWrite: false }));

    // frustum with the input crop on its image plane
    const S = meta.size, [fx, fy, cx, cy] = meta.K, zp = e.zp;
    const corner = (u, v) => { const a = new Float32Array(3); cv2gl((u - cx) / fx * zp, (v - cy) / fy * zp, zp, a, 0); return new THREE.Vector3(a[0], a[1], a[2]); };
    const C = [corner(0, 0), corner(S, 0), corner(S, S), corner(0, S)];
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(), C[0], new THREE.Vector3(), C[1], new THREE.Vector3(), C[2], new THREE.Vector3(), C[3],
      C[0], C[1], C[1], C[2], C[2], C[3], C[3], C[0]]);
    e.frustum = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0x6250d6, transparent: true, opacity: 0.8 }));
    const planeGeo = new THREE.BufferGeometry();
    planeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...C[0].toArray(), ...C[1].toArray(), ...C[2].toArray(), ...C[3].toArray()]), 3));
    planeGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]), 2));
    planeGeo.setIndex([0, 2, 1, 0, 3, 2]);
    const cnv = (darken) => {
      const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      g.drawImage(img, 0, 0, S, S);
      if (darken) {
        const m = document.createElement('canvas'); m.width = m.height = S; const mg = m.getContext('2d');
        mg.drawImage(mask, 0, 0, S, S);
        const md = mg.getImageData(0, 0, S, S).data, id = g.getImageData(0, 0, S, S), d = id.data;
        for (let p = 0; p < S * S; p++) if (md[4 * p] < 128) { d[4 * p] *= 0.35; d[4 * p + 1] *= 0.35; d[4 * p + 2] *= 0.35; }
        g.putImageData(id, 0, 0);
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    e.texPlain = cnv(false); e.texMasked = cnv(true);
    e.plane = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: e.texPlain, side: THREE.DoubleSide, transparent: true, opacity: parseFloat(opacity.value), depthWrite: false }));
    e.plane.renderOrder = -1;

    for (const o of [e.occPts, e.empPts, e.ghost]) o.userData.size = o.material.size;
    e.ghost.renderOrder = 0;
    e.group.add(e.plane, e.frustum, e.ghost, e.empPts, e.occPts);
    scene.add(e.group);

    // pose buttons for this example (selected head marked)
    poseBar.innerHTML = '';
    for (const k of ORDER) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k;
      b.innerHTML = `<i style="background:${FIELD_INFO[k].color}"></i>${FIELD_INFO[k].label}${k === meta.selected ? ' ★' : ''}`;
      b.title = k === meta.selected ? 'Head chosen by VPT\'s render-based selection' : '';
      b.addEventListener('click', () => setField(k));
      poseBar.appendChild(b);
    }
    root.querySelector('.demo-caption').textContent = `${meta.dataset} test image · object ${meta.obj} · CNOS mask`;
    anim = null; ex.prevStart = null;
    setField(meta.selected, false);
    setImage();
    if (camView) setCameraProjection(); else sideView();
    thumbs.querySelectorAll('button').forEach(b => {
      b.classList.toggle('on', +b.dataset.id === item.id);
      b.setAttribute('aria-pressed', +b.dataset.id === item.id);
    });
  }

  // thumbnails
  for (const item of opts.examples) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.id = item.id; b.title = item.label;
    b.innerHTML = `<img src="${opts.base}/${item.id}/crop.jpg" alt="${item.label}" loading="lazy"><span>${item.label}</span>`;
    b.addEventListener('click', () => loadExample(item));
    thumbs.appendChild(b);
  }

  let playFrame;
  slider.addEventListener('input', () => {
    cancelAnimationFrame(playFrame);
    applyMorph();
  });
  opacity.addEventListener('input', () => { if (ex) ex.plane.material.opacity = parseFloat(opacity.value); });
  emptyToggle.addEventListener('change', () => { if (ex) ex.empPts.visible = emptyToggle.checked; });
  ghostToggle.addEventListener('change', () => { if (ex) ex.ghost.visible = ghostToggle.checked && field !== 'gt'; });
  maskToggle.addEventListener('change', () => { if (ex) setImage(); });
  root.querySelector('.demo-camview').addEventListener('click', () => camView ? leaveCameraView(true) : enterCameraView());
  root.querySelector('.demo-reset').addEventListener('click', () => leaveCameraView(true));
  root.querySelector('.demo-play').addEventListener('click', () => {
    if (!ex) return;
    cancelAnimationFrame(playFrame);
    const from = parseFloat(slider.value), to = from > 0.5 ? 0 : 1, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 1400);
      slider.value = from + (to - from) * k; applyMorph();
      if (k < 1) playFrame = requestAnimationFrame(step);
    };
    playFrame = requestAnimationFrame(step);
  });
  renderer.domElement.addEventListener('dblclick', () => camView ? leaveCameraView(true) : enterCameraView());
  renderer.domElement.addEventListener('pointerdown', () => { if (camView) leaveCameraView(false); });

  function loop(now) {
    if (anim) {
      anim.k = Math.min(1, (now - anim.t0) / 450);
      applyMorph();
      if (anim.k >= 1) { anim = null; ex.prevStart = null; }
    }
    if (!camView) controls.update();
    if (ex) {
      // three.js attenuates point size by depth only; scale by the focal term so points keep their physical size
      const f = camera.projectionMatrix.elements[5];
      for (const o of [ex.occPts, ex.empPts, ex.ghost]) { o.material.size = o.userData.size * f; }
    }
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  resize();
  loadExample(opts.examples[0]);
  requestAnimationFrame(loop);
}
