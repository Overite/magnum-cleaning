import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const host = document.getElementById('scene');
if (host) {
  try {
    init(host);
  } catch (err) {
    // No WebGL: hide the scene and let the text carry the hero.
    host.style.display = 'none';
  }
}

// Draws a wood grain texture so no image files are needed.
function woodTexture(base, dark, seed) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 170; i++) {
    const x = rnd() * 512;
    g.strokeStyle = dark;
    g.globalAlpha = 0.05 + rnd() * 0.16;
    g.lineWidth = 0.6 + rnd() * 2.4;
    g.beginPath();
    g.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 64) g.lineTo(x + Math.sin(y * 0.013 + i) * (3 + rnd() * 5), y);
    g.stroke();
  }
  g.globalAlpha = 0.18;
  for (let k = 0; k < 3; k++) {
    const kx = rnd() * 512, ky = rnd() * 512;
    for (let r = 4; r < 26; r += 4) {
      g.strokeStyle = dark; g.lineWidth = 1.2;
      g.beginPath(); g.ellipse(kx, ky, r * 0.7, r * 1.6, 0, 0, Math.PI * 2); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function init(host) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.5, 12.5);

  scene.add(new THREE.AmbientLight(0xffffff, 1.0));
  const key = new THREE.DirectionalLight(0xfff1de, 2.4);
  key.position.set(4, 7, 8);
  scene.add(key);
  const rim = new THREE.PointLight(0x5cf2c0, 55, 26);
  rim.position.set(-6, 1, 3);
  scene.add(rim);

  const rig = new THREE.Group();
  scene.add(rig);
  rig.scale.setScalar(1.25);

  const W = 3.4, H = 4.6, D = 1.5, T = 0.1;
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture('#b9854f', '#3f2412', 1234), roughness: 0.55, metalness: 0.02 });
  const woodDoor = new THREE.MeshStandardMaterial({ map: woodTexture('#b97444', '#4a2a15', 987), roughness: 0.5, metalness: 0.02 });
  const inside = new THREE.MeshStandardMaterial({ map: woodTexture('#7c4a28', '#2c180b', 555), roughness: 0.8 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x5cf2c0, roughness: 0.3, metalness: 0.6 });

  const box = (w, h, d, mat, x, y, z, parent = rig) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // Spray bottle
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x5cf2c0, roughness: 0.15, metalness: 0.0, transparent: true, opacity: 0.55, clearcoat: 1 });
  const liquid = new THREE.MeshStandardMaterial({ color: 0x1fc79a, roughness: 0.25, transparent: true, opacity: 0.9 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f7f6, roughness: 0.35 });
  const cyl = (rt, rb, h, mat, y, seg = 40) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(0, y, 0);
    rig.add(m);
    return m;
  };
  cyl(0.72, 0.72, 2.1, glass, -0.85);          // body
  cyl(0.64, 0.64, 1.35, liquid, -1.2);         // liquid
  cyl(0.38, 0.72, 0.45, glass, 0.43);          // shoulder
  cyl(0.24, 0.24, 0.3, white, 0.82, 32);       // neck collar
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.42, 0.5, 4, 0.1), white);
  head.position.set(0.12, 1.15, 0);
  rig.add(head);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.34, 20), metal);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(0.55, 1.18, 0);
  rig.add(nozzle);
  const trigger = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.55, 0.22, 3, 0.04), metal);
  trigger.position.set(0.42, 0.7, 0);
  trigger.rotation.z = -0.35;
  rig.add(trigger);
  const label = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.7, 0.05, 3, 0.02), white);
  label.position.set(0, -0.6, 0.73);
  rig.add(label);
  const stripe = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.12, 0.06, 2, 0.02), metal);
  stripe.position.set(0, -0.6, 0.755);
  rig.add(stripe);

  // Floating bubbles
  const bubbleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32 });
  const bubbles = [];
  for (let i = 0; i < 16; i++) {
    const r = 0.1 + Math.random() * 0.26;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), bubbleMat);
    const bx = 0.8 + Math.random() * 1.15;
    m.position.set(bx, -1.5 + Math.random() * 3.6, (Math.random() - 0.5) * 1.6);
    m.userData = { sp: 0.25 + Math.random() * 0.45, ph: Math.random() * 6.28, bx };
    rig.add(m);
    bubbles.push(m);
  }

  // Floor shadow
  const sc = document.createElement('canvas');
  sc.width = sc.height = 256;
  const sg = sc.getContext('2d');
  const grad = sg.createRadialGradient(128, 128, 10, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = grad; sg.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -1.93, 0);
  rig.add(shadow);

  // Drifting sawdust
  const N = 70;
  const pos = new Float32Array(N * 3);
  const seeds = [];
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 8;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 6;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 4 + 1;
    seeds.push({ sp: 0.1 + Math.random() * 0.25, ph: Math.random() * 6.28 });
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xbffbea, size: 0.07, transparent: true, opacity: 0.8, depthWrite: false }));
  scene.add(dust);

  const pointer = { x: 0, y: 0 };
  window.addEventListener('pointermove', (ev) => {
    pointer.x = (ev.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (ev.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  const ease = (x) => x * x * (3 - 2 * x);
  // 9 second loop: closed, open, hold, close.
  function openAmount(t) {
    const p = t % 9;
    if (p < 1.5) return 0;
    if (p < 3) return ease((p - 1.5) / 1.5);
    if (p < 6.2) return 1;
    if (p < 7.7) return 1 - ease((p - 6.2) / 1.5);
    return 0;
  }

  const clock = new THREE.Clock();
  let visible = true, raf = 0;

  function frame() {
    const t = clock.getElapsedTime();
    bubbles.forEach((m) => {
      const u = m.userData;
      m.position.y += u.sp * 0.012;
      if (m.position.y > 2.2) { m.position.y = -1.6; }
      m.position.x = u.bx + Math.sin(t * 0.8 + u.ph) * 0.12;
    });
    trigger.rotation.z = -0.35 + Math.max(0, Math.sin(t * 1.6)) * 0.18;

    const scrollTurn = Math.min(window.scrollY, 1400) * 0.0042;
    rig.rotation.y += ((-0.5 + scrollTurn + Math.sin(t * 0.45) * 0.14 + pointer.x * 0.22) - rig.rotation.y) * 0.08;
    rig.rotation.x += ((pointer.y * 0.06) - rig.rotation.x) * 0.05;
    rig.position.y = 0.55 + Math.sin(t * 0.9) * 0.08;

    const p = dust.geometry.attributes.position;
    for (let i = 0; i < N; i++) {
      let y = p.getY(i) - seeds[i].sp * 0.012;
      if (y < -3) y = 3;
      p.setY(i, y);
      p.setX(i, p.getX(i) + Math.sin(t * 0.6 + seeds[i].ph) * 0.002);
    }
    p.needsUpdate = true;

    renderer.render(scene, camera);
    if (visible && !reduce) raf = requestAnimationFrame(frame);
  }

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible && !reduce) {
      cancelAnimationFrame(raf);
      clock.start();
      raf = requestAnimationFrame(frame);
    }
  }).observe(host);

  frame();
}
