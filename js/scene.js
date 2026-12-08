/* =====================================================================
   3D SCENE — "Pip", an original little robot, plus website pieces
   that assemble. Pip walks between spots, hops, waves and talks.
   (Three.js r149)
   ===================================================================== */
(function () {
  const canvas = document.getElementById('scene');
  if (!canvas || !window.THREE) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lerp = THREE.MathUtils.lerp;

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { canvas.remove(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  /* ---------- light ---------- */
  scene.add(new THREE.HemisphereLight(0xe6eeff, 0x0a0f18, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.45);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 30 });
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x4d9fff, 1.7); rim.position.set(5, 2, -4); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0x8cc2ff, 0.45); rim2.position.set(-6, -1, -3); scene.add(rim2);

  /* ---------- textures: panel seams + screws (color + bump) ---------- */
  function panelTex(rings, cols, bump) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = bump ? '#fff' : '#eef1f5'; g.fillRect(0, 0, 512, 256);
    if (!bump) { // soft brushed variation
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '160,175,195'},${Math.random() * 0.05})`; g.fillRect(Math.random() * 512, Math.random() * 256, 30 + Math.random() * 60, 1); }
    }
    g.strokeStyle = bump ? '#000' : 'rgba(40,55,80,.55)'; g.lineWidth = bump ? 5 : 2.5;
    rings.forEach(v => { g.beginPath(); g.moveTo(0, v * 256); g.lineTo(512, v * 256); g.stroke(); });
    cols.forEach(u => { g.beginPath(); g.moveTo(u * 512, 0); g.lineTo(u * 512, 256); g.stroke(); });
    // screws next to seams
    g.fillStyle = bump ? '#000' : 'rgba(40,55,80,.6)';
    rings.forEach(v => cols.forEach(u => [-1, 1].forEach(sx => { g.beginPath(); g.arc(u * 512 + sx * 16, v * 256 + 12, bump ? 4 : 3, 0, 6.283); g.fill(); })));
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; if (!bump) t.encoding = THREE.sRGBEncoding; return t;
  }
  // a subtle blue rim (fresnel) so the silhouette reads against the dark page
  function rimify(mat, color = 0x6ab4ff, power = 2.4, strength = 0.5) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uRim = { value: new THREE.Color(color) }; sh.uniforms.uRimS = { value: strength }; sh.uniforms.uRimP = { value: power };
      sh.fragmentShader = 'uniform vec3 uRim; uniform float uRimS; uniform float uRimP;\n' + sh.fragmentShader.replace('#include <dithering_fragment>',
        'float fr = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), uRimP);\n gl_FragColor.rgb += uRim * fr * uRimS;\n#include <dithering_fragment>');
    };
    return mat;
  }

  /* ---------- materials ---------- */
  const M = (c, r = 0.55, m = 0, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e || 0x000000 });
  const shellBody = rimify(new THREE.MeshStandardMaterial({ color: 0xffffff, map: panelTex([0.36, 0.64], [0.25, 0.75]), bumpMap: panelTex([0.36, 0.64], [0.25, 0.75], true), bumpScale: 0.012, roughness: 0.36, metalness: 0.08 }));
  const shellHead = rimify(new THREE.MeshStandardMaterial({ color: 0xffffff, map: panelTex([0.5], [0.5, 0.0]), bumpMap: panelTex([0.5], [0.5, 0.0], true), bumpScale: 0.012, roughness: 0.34, metalness: 0.08 }));
  const cream = rimify(M(0xe9edf3, 0.38, 0.1));
  const graphite = rimify(M(0x1a202a, 0.42, 0.55), 0x4d9fff, 2.6, 0.35);
  const terra = M(0x2f7cf6, 0.35, 0.2, 0x0d3a8a), ink = M(0x0c1016, 0.2, 0.4), olive = M(0x4d9fff, 0.4, 0, 0x1d4ed8),
        paper2 = M(0x1f2733, 0.5, 0.2), mute = M(0x5b6778, 0.6);
  const visor = rimify(new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: 0.12, metalness: 0.7 }), 0x8cc2ff, 3, 0.55);
  const glow = new THREE.MeshStandardMaterial({ color: 0x1d5fd6, emissive: 0x49a2ff, emissiveIntensity: 1.05, roughness: 0.3 });
  const led = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, emissive: 0x4d9fff, emissiveIntensity: 2, roughness: 0.4 });
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x02040a, side: THREE.BackSide });

  /* ---------- character ---------- */
  const char = new THREE.Group(); scene.add(char);
  const rig = new THREE.Group(); char.add(rig);           // bob / hop happens on rig
  const shadowed = [];
  function part(geo, mat, parent, outline = 0.028) {
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); shadowed.push(m);
    if (outline) { geo.computeBoundingSphere(); const o = new THREE.Mesh(geo, outlineMat); o.scale.setScalar(1 + outline / Math.max(0.05, geo.boundingSphere.radius)); m.add(o); }
    return m;
  }

  // torso
  const body = part(new THREE.CapsuleGeometry(0.58, 0.62, 12, 32), shellBody, rig); body.position.y = 0.15;
  const belt = part(new THREE.TorusGeometry(0.59, 0.05, 12, 48), graphite, rig, 0); belt.rotation.x = Math.PI / 2; belt.position.y = -0.05;
  const beltLed = part(new THREE.TorusGeometry(0.6, 0.012, 8, 64), led, rig, 0); beltLed.rotation.x = Math.PI / 2; beltLed.position.y = -0.05;
  // chest screen with status bars
  const chest = part(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 32), visor, rig, 0.02); chest.rotation.x = Math.PI / 2; chest.position.set(0, 0.42, 0.56);
  const chestLed = part(new THREE.TorusGeometry(0.2, 0.014, 8, 40), led, rig, 0); chestLed.position.set(0, 0.42, 0.59);
  const bars = [];
  [-0.08, 0, 0.08].forEach((x, i) => { const b = part(new THREE.BoxGeometry(0.035, 0.12, 0.02), led, rig, 0); b.position.set(x, 0.42, 0.6); bars.push(b); });
  // shoulders
  const shL = part(new THREE.SphereGeometry(0.16, 20, 14), graphite, rig, 0.02), shR = part(new THREE.SphereGeometry(0.16, 20, 14), graphite, rig, 0.02);
  shL.position.set(-0.64, 0.6, 0); shR.position.set(0.64, 0.6, 0);

  // head
  const head = new THREE.Group(); head.position.y = 1.38; rig.add(head);
  const neck = part(new THREE.CylinderGeometry(0.16, 0.2, 0.2, 20), graphite, rig, 0); neck.position.y = 0.88;
  const skull = part(new THREE.SphereGeometry(0.7, 48, 36), shellHead, head, 0.03); skull.scale.set(1.18, 0.94, 1);
  const face = part(new THREE.SphereGeometry(0.6, 48, 36), visor, head, 0); face.scale.set(1.1, 0.7, 0.62); face.position.z = 0.37;
  const eyeGeo = new THREE.CapsuleGeometry(0.085, 0.17, 8, 16);
  const eyeL = new THREE.Mesh(eyeGeo, glow), eyeR = new THREE.Mesh(eyeGeo, glow);
  eyeL.position.set(-0.24, 0.05, 0.74); eyeR.position.set(0.24, 0.05, 0.74); head.add(eyeL, eyeR);
  // eye glow halos (fade with blinks so a blink is easy to see)
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(140,200,255,.7)'); r.addColorStop(0.35, 'rgba(77,159,255,.25)'); r.addColorStop(1, 'rgba(77,159,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const haloMat = new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const haloL = new THREE.Sprite(haloMat), haloR = new THREE.Sprite(haloMat);
  haloL.scale.set(0.34, 0.42, 1); haloR.scale.copy(haloL.scale); haloL.position.set(-0.24, 0.05, 0.82); haloR.position.set(0.24, 0.05, 0.82); head.add(haloL, haloR);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 8, 20, Math.PI), glow); smile.rotation.z = Math.PI; smile.position.set(0, -0.19, 0.76); smile.scale.setScalar(0.001); head.add(smile);
  const earGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.14, 28);
  const earL = part(earGeo, graphite, head, 0.02), earR = part(earGeo, graphite, head, 0.02);
  earL.rotation.z = earR.rotation.z = Math.PI / 2; earL.position.x = -0.84; earR.position.x = 0.84;
  const earLedL = part(new THREE.TorusGeometry(0.11, 0.014, 8, 32), led, head, 0), earLedR = part(new THREE.TorusGeometry(0.11, 0.014, 8, 32), led, head, 0);
  earLedL.rotation.y = earLedR.rotation.y = Math.PI / 2; earLedL.position.x = -0.92; earLedR.position.x = 0.92;
  const antenna = new THREE.Group(); antenna.position.y = 0.62; head.add(antenna);
  const stalk = part(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 10), graphite, antenna, 0); stalk.position.y = 0.18;
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, emissive: 0x4d9fff, emissiveIntensity: 1.6, roughness: 0.3 });
  const bulb = part(new THREE.SphereGeometry(0.09, 20, 16), bulbMat, antenna, 0.015); bulb.position.y = 0.4;

  // limbs
  function limb(len, r, mat) { const g = new THREE.Group(); const m = part(new THREE.CapsuleGeometry(r, len, 8, 16), mat, g, 0.022); m.position.y = -len / 2 - r * 0.6; return g; }
  const armL = limb(0.5, 0.12, cream), armR = limb(0.5, 0.12, cream);
  armL.position.set(-0.68, 0.6, 0); armR.position.set(0.68, 0.6, 0); armL.rotation.z = -0.25; armR.rotation.z = 0.25; rig.add(armL, armR);
  const handL = part(new THREE.SphereGeometry(0.15, 20, 14), graphite, armL, 0.018); handL.position.y = -0.82;
  const handR = part(new THREE.SphereGeometry(0.15, 20, 14), graphite, armR, 0.018); handR.position.y = -0.82;
  const legL = limb(0.22, 0.13, graphite), legR = limb(0.22, 0.13, graphite);
  legL.position.set(-0.26, -0.7, 0); legR.position.set(0.26, -0.7, 0); rig.add(legL, legR);
  const footGeo = new THREE.SphereGeometry(0.17, 22, 14);
  const footL = part(footGeo, cream, legL, 0.02), footR = part(footGeo, cream, legR, 0.02);
  footL.scale.set(1, 0.6, 1.35); footR.scale.copy(footL.scale); footL.position.set(0, -0.48, 0.06); footR.position.set(0, -0.48, 0.06);

  // soft contact shadow + hologram ring
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sg = sc.getContext('2d'); const grd = sg.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(0,0,0,.7)'); grd.addColorStop(0.35, 'rgba(20,50,110,.35)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); sg.fillStyle = grd; sg.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.33; char.add(shadow);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.014, 8, 72), new THREE.MeshBasicMaterial({ color: 0x4d9fff, transparent: true, opacity: 0.7 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = -1.31; char.add(ring);

  /* ---------- website kit (pieces that assemble) ---------- */
  function rrect(w, h, r, d, mat) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 8 });
    g.translate(0, 0, -d / 2); return new THREE.Mesh(g, mat);
  }
  function rrectGeo(w, h, d, r) {
    const s2 = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
    s2.moveTo(x + r, y); s2.lineTo(x + w - r, y); s2.quadraticCurveTo(x + w, y, x + w, y + r); s2.lineTo(x + w, y + h - r);
    s2.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s2.lineTo(x + r, y + h); s2.quadraticCurveTo(x, y + h, x, y + h - r);
    s2.lineTo(x, y + r); s2.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s2, { depth: d, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 8 });
    g.translate(0, 0, -d / 2); return g;
  }
  /* ---------- handover backdrop: glow, orbit rings with satellites, floor pulses and rising sparks around Pip (closing section) ---------- */
  const hfx = new THREE.Group(); hfx.visible = false; scene.add(hfx);
  const fxMats = [];
  const fxMat = (color, op, add) => { const mt = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); fxMats.push([mt, op]); return mt; };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(110,175,255,.95)'); gr.addColorStop(0.35, 'rgba(77,159,255,.38)'); gr.addColorStop(1, 'rgba(77,159,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const fxGlowMat = fxMat(0xffffff, 0.55, true); fxGlowMat.map = glowTex;
  const fxGlow = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.4), fxGlowMat); fxGlow.position.set(0, 0.35, -1.6); hfx.add(fxGlow);
  const fxRings = [[1.45, 1.15, 0.25, 0.5, 0.6], [1.75, 1.32, -0.4, -0.34, 0.42], [2.05, 1.05, 0.1, 0.22, 0.3]].map(([r, tx, tz, sp, op], i) => {
    const g = new THREE.Group(); g.rotation.set(tx, 0, tz); g.position.y = 0.25; hfx.add(g);
    const spinG = new THREE.Group(); g.add(spinG);
    spinG.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 120), fxMat(0x3d8fff, op)));
    for (let k = 0; k < 2 + i; k++) { const a = k / (2 + i) * Math.PI * 2 + i;
      const sat = new THREE.Mesh(k % 2 ? new THREE.BoxGeometry(0.09, 0.09, 0.09) : new THREE.SphereGeometry(0.055, 14, 10), fxMat(k % 2 ? 0x8cc2ff : 0x4d9fff, 0.95));
      sat.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); spinG.add(sat); }
    return { spinG, sp };
  });
  const fxPulse = [0, 1, 2].map(() => { const mt = fxMat(0x4d9fff, 1, true); const me = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 72), mt); me.rotation.x = -Math.PI / 2; me.position.y = -1.3; hfx.add(me); return me; });
  const FXN = 54, fxPos = new Float32Array(FXN * 3), fxSeed = [];
  for (let i = 0; i < FXN; i++) { const a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * 2.2; fxSeed.push([Math.cos(a) * r, Math.random() * 4.6, -0.3 - Math.random() * 1.6 + Math.sin(a) * 0.5, 0.25 + Math.random() * 0.55]); }
  const fxGeo = new THREE.BufferGeometry(); fxGeo.setAttribute('position', new THREE.BufferAttribute(fxPos, 3));
  const fxPtMat = new THREE.PointsMaterial({ color: 0x8cc2ff, size: 0.11, map: glowTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); fxMats.push([fxPtMat, 0.95]);
  hfx.add(new THREE.Points(fxGeo, fxPtMat));

  const kit = new THREE.Group(); scene.add(kit);
  const P = [];
  function piece(mesh, x, y, z) {
    mesh.userData.home = new THREE.Vector3(x, y, z);
    const a = Math.random() * Math.PI * 2, b = (Math.random() - 0.5) * Math.PI, rr = 1.6 + Math.random() * 1.2;
    mesh.userData.far = new THREE.Vector3(Math.cos(a) * Math.cos(b) * rr * 1.25, Math.sin(b) * rr, Math.sin(a) * Math.cos(b) * rr - 0.5);
    mesh.userData.farRot = new THREE.Euler((Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.8, (Math.random() - 0.5) * 2);
    mesh.userData.spin = (Math.random() - 0.5) * 0.6; mesh.userData.ph = Math.random() * 6.28;
    kit.add(mesh); P.push(mesh); return mesh;
  }
  piece(rrect(4, 2.6, 0.16, 0.06, M(0x111720, 0.35, 0.3)), 0, 0, 0);
  piece(rrect(4, 0.28, 0.12, 0.04, M(0x1d2532, 0.4, 0.2)), 0, 1.16, 0.06);
  [-1.78, -1.6, -1.42].forEach((x, i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), i ? cream : terra); piece(d, x, 1.16, 0.11); });
  piece(rrect(1.7, 1.02, 0.1, 0.05, terra), -0.95, 0.33, 0.07);
  piece(rrect(1.5, 0.15, 0.07, 0.04, cream), 0.95, 0.66, 0.07);
  piece(rrect(1.1, 0.15, 0.07, 0.04, cream), 0.75, 0.43, 0.07);
  piece(rrect(1.5, 0.06, 0.03, 0.03, mute), 0.95, 0.22, 0.07);
  piece(rrect(1.3, 0.06, 0.03, 0.03, mute), 0.85, 0.11, 0.07);
  piece(rrect(0.62, 0.2, 0.1, 0.05, terra), 0.51, -0.13, 0.08);
  [-1.3, 0, 1.3].forEach(x => { piece(rrect(1.15, 0.62, 0.08, 0.04, paper2), x, -0.76, 0.07); piece(rrect(0.2, 0.2, 0.05, 0.04, olive), x - 0.36, -0.66, 0.11); });

  /* =====================================================================
     STUDIO (hero): Pip on a gaming chair at a desk, typing on a keyboard
     and moving a mouse; a lightly tilted monitor shows live code building
     a website; 3D feature icons float around the screen.
     All of it lives in `studio`, which follows the #studio box in the page.
     ===================================================================== */
  const studioEl = document.getElementById('studio');
  const studio = new THREE.Group(); scene.add(studio);
  studio.rotation.x = 0.16;                       // look down on the desk a little
  const rf = new THREE.Group(); studio.add(rf);   // Pip's frame: Pip faces +z (towards the monitor)
  rf.rotation.y = Math.PI - 0.46;                 // seen from behind-right so the screen faces us
  const seat = new THREE.Object3D(); seat.position.set(0, -0.3, 0); rf.add(seat);   // where Pip's origin sits
  const sPart = (geo, mat, parent, outline = 0.02) => { const m = part(geo, mat, parent, outline); return m; };
  const rubber = M(0x07090d, 0.7, 0.1), chrome = M(0x8a96a8, 0.25, 0.85), deskMat = rimify(M(0x0c1118, 0.4, 0.4), 0x4d9fff, 2.6, 0.3);
  const chairMat = rimify(M(0x080b11, 0.55, 0.25), 0x4d9fff, 2.4, 0.4), chairAcc = M(0x2f7cf6, 0.4, 0.2, 0x1546a8);

  // --- gaming chair ---
  const chair = new THREE.Group(); rf.add(chair);
  sPart(rrectGeo(1.2, 1.05, 0.22, 0.2), chairMat, chair).geometry.rotateX(-Math.PI / 2);
  chair.children[0].position.set(0, -1.12, 0.05);
  const back = sPart(rrectGeo(1.18, 1.75, 0.3, 0.2), chairMat, chair); back.position.set(0, -0.15, -0.62); back.rotation.x = -0.12;
  const stripeL = sPart(new THREE.BoxGeometry(0.1, 1.55, 0.02), chairAcc, back, 0); stripeL.position.set(-0.3, -0.05, -0.11);
  const stripeR = stripeL.clone(); stripeR.position.x = 0.3; back.add(stripeR);
  const wingL = sPart(rrectGeo(0.22, 1.2, 0.08, 0.26), chairMat, back); wingL.position.set(-0.64, -0.1, 0.06); wingL.rotation.y = 0.35;
  const wingR = sPart(rrectGeo(0.22, 1.2, 0.08, 0.26), chairMat, back); wingR.position.set(0.64, -0.1, 0.06); wingR.rotation.y = -0.35;
  const pillow = sPart(rrectGeo(0.62, 0.26, 0.12, 0.14), chairAcc, back); pillow.position.set(0, 0.62, 0.16);
  [-0.68, 0.68].forEach(x => { const a = sPart(rrectGeo(0.16, 0.08, 0.04, 0.6), rubber, chair); a.geometry.rotateX(-Math.PI / 2); a.position.set(x, -0.62, 0.05);
    const p = sPart(new THREE.BoxGeometry(0.06, 0.42, 0.06), rubber, chair, 0); p.position.set(x, -0.85, 0.05); });
  const lift = sPart(new THREE.CylinderGeometry(0.07, 0.07, 0.75, 16), chrome, chair, 0); lift.position.set(0, -1.6, 0.05);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, leg = sPart(new THREE.BoxGeometry(0.1, 0.07, 0.7), rubber, chair, 0);
    leg.position.set(Math.sin(a) * 0.35, -1.98, 0.05 + Math.cos(a) * 0.35); leg.rotation.y = a;
    const w = sPart(new THREE.SphereGeometry(0.08, 12, 10), rubber, chair, 0); w.position.set(Math.sin(a) * 0.68, -2.06, 0.05 + Math.cos(a) * 0.68);
  }

  // --- desk ---
  const desk = new THREE.Group(); rf.add(desk);
  const top = sPart(new THREE.BoxGeometry(4.4, 0.1, 1.75), deskMat, desk); top.position.set(0.15, -0.45, 1.45);
  const edge = sPart(new THREE.BoxGeometry(4.4, 0.015, 0.015), led, desk, 0); edge.position.set(0.15, -0.5, 0.58);
  [[-1.95, 0.7], [2.25, 0.7], [-1.95, 2.2], [2.25, 2.2]].forEach(([x, z]) => { const l = sPart(new THREE.BoxGeometry(0.1, 1.6, 0.1), rubber, desk, 0); l.position.set(x, -1.3, z); });
  // keyboard with a key grid
  const kbTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#0d1219'; g.fillRect(0, 0, 512, 160);
    for (let r = 0; r < 5; r++) for (let k = 0; k < 15; k++) { g.fillStyle = (r + k) % 7 ? '#1f2835' : '#2f7cf6'; g.fillRect(10 + k * 33, 10 + r * 29, 28, 24); }
    g.fillStyle = '#1f2835'; g.fillRect(110, 155 - 30, 290, 22); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
  const kb = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.48), [rubber, rubber, new THREE.MeshStandardMaterial({ map: kbTex, roughness: 0.5, emissive: 0x0a1f40, emissiveMap: kbTex, emissiveIntensity: 0.6 }), rubber, rubber, rubber]);
  kb.castShadow = kb.receiveShadow = true; kb.position.set(-0.15, -0.37, 0.85); desk.add(kb);
  const kbGlow = sPart(new THREE.BoxGeometry(1.52, 0.012, 0.5), led, desk, 0); kbGlow.position.set(-0.15, -0.395, 0.85);
  const pad = sPart(new THREE.BoxGeometry(0.75, 0.012, 0.6), rubber, desk, 0); pad.position.set(1.0, -0.395, 0.85);
  const mouseObj = sPart(new THREE.SphereGeometry(0.11, 20, 14), cream, desk, 0.012); mouseObj.scale.set(0.8, 0.45, 1.25); mouseObj.position.set(1.0, -0.35, 0.82);
  const mouseLed = sPart(new THREE.BoxGeometry(0.02, 0.01, 0.1), led, mouseObj, 0); mouseLed.position.set(0, 0.11, 0.02);
  // PC tower with glowing fans behind the glass
  const tower = new THREE.Group(); tower.position.set(1.85, 0.1, 1.75); tower.rotation.y = -0.25; desk.add(tower);
  sPart(new THREE.BoxGeometry(0.6, 1.0, 1.0), rimify(M(0x0e131a, 0.3, 0.6), 0x4d9fff, 2.5, 0.35), tower);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshStandardMaterial({ color: 0x0b1a2e, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55 }));
  glass.rotation.y = -Math.PI / 2; glass.position.x = -0.305; tower.add(glass);
  const fans = [];
  [0.25, -0.05, -0.33].forEach((y, i) => { const f = sPart(new THREE.TorusGeometry(0.11, 0.018, 8, 32), led, tower, 0); f.rotation.y = Math.PI / 2; f.position.set(-0.29, y, i === 2 ? 0.2 : -0.18 + i * 0.36); fans.push(f); });

  // --- monitor: the big screen, lightly tilted ---
  const monitor = new THREE.Group(); monitor.position.set(0.15, 1.42, 2.15); monitor.rotation.set(-0.06, Math.PI - 0.12, 0); rf.add(monitor);
  const SW = 4.6, SH = 2.75;
  sPart(rrectGeo(SW + 0.16, SH + 0.16, 0.1, 0.1), rimify(M(0x0a0d12, 0.3, 0.5), 0x4d9fff, 2.4, 0.45), monitor).position.z = -0.06;
  const scrCanvas = document.createElement('canvas'); scrCanvas.width = 1024; scrCanvas.height = 612;
  const scrTex = new THREE.CanvasTexture(scrCanvas); scrTex.encoding = THREE.sRGBEncoding; scrTex.anisotropy = 4;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }));
  screen.position.z = 0.045; monitor.add(screen);
  const screenGlow = new THREE.Mesh(new THREE.PlaneGeometry(SW * 1.25, SH * 1.35), new THREE.MeshBasicMaterial({ map: halo, color: 0x4d9fff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  screenGlow.position.z = -0.12; monitor.add(screenGlow);
  const mNeck = sPart(new THREE.BoxGeometry(0.16, 1.0, 0.1), chrome, monitor, 0); mNeck.position.set(0, -SH / 2 - 0.42, -0.16);
  const mFoot = sPart(new THREE.BoxGeometry(1.0, 0.04, 0.5), chrome, monitor, 0); mFoot.position.set(0, -SH / 2 - 0.9, -0.1);

  // --- 3D feature icons around the screen (monitor space: x right, y up, z toward us) ---
  const tileMat = rimify(new THREE.MeshStandardMaterial({ color: 0x101722, roughness: 0.25, metalness: 0.5, emissive: 0x06142a }), 0x6ab4ff, 2, 0.8);
  const white = cream, blue = olive;
  function iconMesh(i) {
    const g = new THREE.Group();
    const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
    switch (i) {
      case 0: // leads into the CRM: tray + envelope
        add(new THREE.BoxGeometry(0.46, 0.06, 0.26), white, 0, -0.12, 0); add(new THREE.BoxGeometry(0.06, 0.14, 0.26), white, -0.2, -0.06, 0); add(new THREE.BoxGeometry(0.06, 0.14, 0.26), white, 0.2, -0.06, 0);
        add(new THREE.BoxGeometry(0.32, 0.22, 0.03), blue, 0, 0.1, 0.06, 0, 0, 0); add(new THREE.BoxGeometry(0.2, 0.025, 0.035), white, -0.07, 0.15, 0.08, 0, 0, -0.6); add(new THREE.BoxGeometry(0.2, 0.025, 0.035), white, 0.07, 0.15, 0.08, 0, 0, 0.6); break;
      case 1: // free edits: pencil
        add(new THREE.CylinderGeometry(0.055, 0.055, 0.38, 6), blue, 0, 0.03, 0, 0, 0, -0.75); add(new THREE.ConeGeometry(0.055, 0.12, 6), white, 0.17, -0.15, 0, 0, 0, -0.75 + Math.PI); add(new THREE.CylinderGeometry(0.057, 0.057, 0.07, 12), graphite, -0.15, 0.17, 0, 0, 0, -0.75); break;
      case 2: // platform: server stack
        [0.13, 0, -0.13].forEach((y, k) => { add(new THREE.BoxGeometry(0.44, 0.1, 0.24), white, 0, y, 0); add(new THREE.SphereGeometry(0.022, 10, 8), k === 1 ? glow : led, -0.15, y, 0.125); add(new THREE.BoxGeometry(0.16, 0.02, 0.01), graphite, 0.08, y, 0.125); }); break;
      case 3: // choose features: sliders
        [0.12, 0, -0.12].forEach((y, k) => { add(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 8), white, 0, y, 0, 0, 0, Math.PI / 2); add(new THREE.SphereGeometry(0.05, 14, 10), blue, [-0.1, 0.12, -0.02][k], y, 0.02); }); break;
      case 4: // mobile-first: phone
        add(rrectGeo(0.26, 0.44, 0.05, 0.04), graphite, 0, 0, 0); add(new THREE.BoxGeometry(0.21, 0.36, 0.01), glow, 0, 0, 0.035); add(new THREE.BoxGeometry(0.06, 0.012, 0.01), white, 0, 0.2, 0.04); break;
      case 5: // tracking: bar chart
        [[-0.13, 0.16], [0, 0.28], [0.13, 0.4]].forEach(([x, h], k) => add(new THREE.BoxGeometry(0.09, h, 0.09), k === 2 ? glow : blue, x, -0.18 + h / 2, 0)); add(new THREE.BoxGeometry(0.42, 0.02, 0.12), white, 0, -0.19, 0); break;
      case 6: // SEO: magnifier
        add(new THREE.TorusGeometry(0.12, 0.032, 12, 32), white, -0.03, 0.04, 0); add(new THREE.CircleGeometry(0.11, 24), glow, -0.03, 0.04, -0.005); add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 10), blue, 0.12, -0.12, 0, 0, 0, 0.78); break;
      default: // you own it: key
        add(new THREE.TorusGeometry(0.08, 0.03, 10, 24), white, -0.12, 0.06, 0); add(new THREE.BoxGeometry(0.28, 0.045, 0.045), blue, 0.06, 0.06, 0); add(new THREE.BoxGeometry(0.03, 0.08, 0.045), blue, 0.16, 0.02, 0); add(new THREE.BoxGeometry(0.03, 0.06, 0.045), blue, 0.1, 0.03, 0);
    }
    return g;
  }
  const FEAT_LABELS = ['Ready for your tools', '60 days of free edits', 'Built where you want', 'Pick what you need', 'Mobile-first design', 'Tracking-ready', 'SEO-friendly', 'You own it'];
  // spots around the screen: [x, y, side]  side = where the connector meets the screen
  const SPOTS = [[-2.0, 2.1, 't'], [-0.68, 2.22, 't'], [0.68, 2.22, 't'], [2.0, 2.1, 't'], [3.15, 1.2, 'r'], [3.25, 0.05, 'r'], [3.2, -1.1, 'r'], [3.05, -2.25, 'r']];
  const ICONS = SPOTS.map((s, i) => {
    const holder = new THREE.Group(); holder.position.set(s[0], s[1], 0.55); monitor.add(holder);
    const tile = new THREE.Mesh(rrectGeo(0.72, 0.72, 0.16, 0.1), tileMat); tile.castShadow = true; holder.add(tile);
    const o = new THREE.Mesh(tile.geometry, outlineMat); o.scale.setScalar(1.04); tile.add(o);
    const ic = iconMesh(i); ic.position.z = 0.12; ic.scale.setScalar(1.15); holder.add(ic);
    const anchor = new THREE.Vector3(s[2] === 't' ? s[0] : (s[2] === 'r' ? SW / 2 : -SW / 2), s[2] === 't' ? SH / 2 : Math.max(-SH / 2 + 0.15, s[1]), 0);
    return { holder, ic, side: s[2], anchor, ph: i * 0.8, label: FEAT_LABELS[i] };
  });

  // --- the code on the screen ---
  const CODE = [
    [['t', '<header'], ['a', ' class='], ['s', '"nav"'], ['t', '>']],
    [['p', '  '], ['t', '<a'], ['a', ' class='], ['s', '"logo"'], ['t', '>'], ['p', 'Your Brand'], ['t', '</a>']],
    [['p', '  '], ['t', '<a'], ['a', ' class='], ['s', '"btn"'], ['t', '>'], ['p', 'Book a call'], ['t', '</a>']],
    [['t', '</header>']],
    [['t', '<section'], ['a', ' class='], ['s', '"hero"'], ['t', '>']],
    [['p', '  '], ['t', '<h1>'], ['p', 'A site that sells'], ['t', '</h1>']],
    [['p', '  '], ['t', '<form'], ['a', ' action='], ['s', '"/crm"'], ['a', ' data-track='], ['s', '"lead"'], ['t', '>']],
    [['t', '</section>']],
    [['c', '/* mobile-first, fast */']],
    [['k', '.hero'], ['p', ' { '], ['a', 'display'], ['p', ': grid; '], ['a', 'gap'], ['p', ': 24px; }']],
    [['k', '.btn'], ['p', '  { '], ['a', 'background'], ['p', ': '], ['s', '#4D9FFF'], ['p', '; }']],
    [['k', 'track'], ['p', '('], ['s', "'form_submit'"], ['p', ', { crm: '], ['k', 'true'], ['p', ' })']],
    [['k', 'seo'], ['p', '.sitemap('], ['s', "'/sitemap.xml'"], ['p', ')']],
    [['c', '// launch ✓']]
  ];
  const COL = { t: '#6ab4ff', a: '#9fb8d9', s: '#7ee2a8', p: '#d7dde7', k: '#c792ea', c: '#5c6b80' };
  const TOTAL = CODE.reduce((n, l) => n + l.reduce((m, s) => m + s[1].length, 0) + 1, 0);
  let typed = 0, holdT = 0, lastDraw = 0;
  function drawScreen(dt) {
    const g = scrCanvas.getContext('2d'), Wc = 1024, Hc = 612;
    if (holdT > 0) { holdT -= dt; if (holdT <= 0) typed = 0; } else { typed += dt * 34; if (typed >= TOTAL) { typed = TOTAL; holdT = 2.8; } }
    const prog = typed / TOTAL;
    g.fillStyle = '#080b10'; g.fillRect(0, 0, Wc, Hc);
    g.fillStyle = '#0f141c'; g.fillRect(0, 0, Wc, 34);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(20 + i * 18, 17, 5.5, 0, 6.283); g.fill(); });
    g.fillStyle = '#5c6b80'; g.font = '500 13px ui-monospace,Menlo,monospace'; g.fillText('index.html — site', 90, 22);
    // editor
    g.fillStyle = '#0b0f16'; g.fillRect(0, 34, 470, Hc - 34);
    let left = typed, y = 64; g.font = '15px ui-monospace,Menlo,Consolas,monospace';
    let curX = 48, curY = 64;
    for (let li = 0; li < CODE.length; li++) {
      g.fillStyle = '#334155'; g.fillText(String(li + 1).padStart(2, ' '), 12, y);
      let x = 48;
      for (const [k, txt] of CODE[li]) {
        if (left <= 0) break;
        const part = txt.slice(0, Math.max(0, Math.floor(left))); left -= txt.length;
        g.fillStyle = COL[k]; g.fillText(part, x, y); x += g.measureText(part).width;
      }
      if (left > -1) { curX = x; curY = y; }
      left -= 1; y += 30; if (left <= 0) { if (left > -1) { curX = x; curY = y - 30; } }
      if (left <= -1 && y > 64 + 30 * (li + 1)) {}
    }
    if (Math.floor(clock * 2) % 2 === 0) { g.fillStyle = '#4D9FFF'; g.fillRect(curX + 2, curY - 13, 8, 17); }
    // build progress
    g.fillStyle = '#121a26'; g.fillRect(16, Hc - 38, 438, 8); g.fillStyle = '#4D9FFF'; g.fillRect(16, Hc - 38, 438 * prog, 8);
    g.fillStyle = '#6c7482'; g.font = '12px ui-monospace,monospace'; g.fillText(prog < 1 ? `building… ${Math.round(prog * 100)}%` : 'deployed ✓', 16, Hc - 46);
    // browser preview
    const bx = 486, bw = Wc - bx - 16;
    g.fillStyle = '#0f141c'; g.fillRect(bx, 48, bw, Hc - 64);
    g.fillStyle = '#172030'; g.fillRect(bx + 12, 58, bw - 24, 22); g.fillStyle = '#6c7482'; g.font = '12px ui-monospace,monospace'; g.fillText('https://yourbusiness.com', bx + 22, 73);
    const show = (p0) => Math.max(0, Math.min(1, (prog - p0) / 0.06));
    const box = (p0, x, yy, w, h, col, r = 6) => { const a = show(p0); if (!a) return; g.globalAlpha = a; g.fillStyle = col; roundRect(g, x, yy + (1 - a) * 10, w, h, r); g.globalAlpha = 1; };
    const X = bx + 24, Wb = bw - 48;
    box(0.04, X, 96, Wb, 30, '#141c28'); box(0.1, X + 10, 104, 70, 14, '#d7dde7', 3); box(0.18, X + Wb - 96, 102, 86, 18, '#4D9FFF', 5);
    box(0.32, X, 144, Wb * 0.62, 26, '#e9ecf1', 5); box(0.38, X, 178, Wb * 0.45, 26, '#e9ecf1', 5);
    box(0.44, X, 216, Wb * 0.55, 10, '#6c7482', 3); box(0.48, X, 234, Wb * 0.4, 10, '#6c7482', 3);
    box(0.5, X, 258, 120, 30, '#4D9FFF', 7); box(0.5, X + Wb * 0.68, 144, Wb * 0.32, 144, '#1d3557', 10);
    [0.62, 0.7, 0.78].forEach((p0, k) => { const cw = (Wb - 24) / 3; box(p0, X + k * (cw + 12), 312, cw, 130, '#141c28', 10); box(p0 + 0.02, X + k * (cw + 12) + 14, 328, 34, 34, '#2f7cf6', 8); box(p0 + 0.03, X + k * (cw + 12) + 14, 378, cw - 40, 10, '#d7dde7', 3); box(p0 + 0.04, X + k * (cw + 12) + 14, 398, cw - 60, 8, '#6c7482', 3); });
    box(0.9, X, 462, Wb, 52, '#0b0f16', 8); box(0.93, X + 16, 482, 140, 10, '#6c7482', 3);
    scrTex.needsUpdate = true;
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }

  // design box of the whole studio (studio space, unscaled) for fitting it into #studio
  studio.updateMatrixWorld(true);
  const sbox = new THREE.Box3().setFromObject(studio);
  const DESIGN = { w: sbox.max.x - sbox.min.x, h: sbox.max.y - sbox.min.y, cx: (sbox.max.x + sbox.min.x) / 2, cy: (sbox.max.y + sbox.min.y) / 2 };

  // overlay: dashed connectors (canvas) + HTML labels
  const links = document.getElementById('links'), lctx = links ? links.getContext('2d') : null;
  const labelsBox = document.getElementById('studioLabels');
  if (labelsBox) labelsBox.innerHTML = ICONS.map(o => `<span class="slab">${o.label}</span>`).join('');
  const labelEls = labelsBox ? [...labelsBox.children] : [];
  const seatPos = new THREE.Vector3(), seatQuat = new THREE.Quaternion(), qStand = new THREE.Quaternion(), eTmp = new THREE.Euler();
  const pA = new THREE.Vector3(), pB = new THREE.Vector3();

  /* ---------- state (set by app.js) ----------
     front 0 = "stage" pose (cx, cy, cs, cry in world units)
     front 1 = companion on the bottom edge: px −1…1 across the screen, fs = scale */
  const S = window.SCENE_STATE = {
    cx: 3.3, cy: -1, cz: 0, cry: -0.4, cs: 1.1, front: 0, px: 0.86, fs: 0.42, sit: 1,
    kx: 3, ky: 0.6, kz: -1, krx: 0.15, kry: -0.4, ks: 0.85, A: 0, kSpin: 0, give: 0
  };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = -(e.clientY / innerHeight * 2 - 1); }, { passive: true });

  let W = 1, H = 1, halfW = 1, halfH = 1, mobile = false;
  function resize() {
    W = innerWidth; H = innerHeight; mobile = W < 760;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z; halfW = halfH * camera.aspect;
  }
  addEventListener('resize', resize); resize();

  /* reactions */
  let hopT = -9, happyT = -9, waveT = -9, spinT = -9, nodT = -9, pointT = -9, giveT = -9, talkUntil = -9, clock = 0;
  let anchorEl = null, anchorMix = 0;
  const api = {
    react(kind) {
      if (kind === 'hop') { hopT = clock; happyT = clock; }
      else if (kind === 'wave') waveT = clock;
      else if (kind === 'spin') { spinT = clock; happyT = clock; }
      else if (kind === 'nod') nodT = clock;
      else if (kind === 'happy') happyT = clock;
      else if (kind === 'point') pointT = clock;
      else if (kind === 'give') { giveT = clock; happyT = clock; }
    },
    talk(sec) { talkUntil = Math.max(talkUntil, clock + sec); },
    anchor(el) { anchorEl = el; },
    anchored: () => anchorMix,
    halfW: () => halfW, halfH: () => halfH, isMobile: () => mobile,
    edge: () => 0.5 * frontScale() + 0.12,
    project(v) { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; },
    headScreen() { const v = new THREE.Vector3(); head.getWorldPosition(v); return api.project(v); }
  };
  const frontScale = () => S.fs * (mobile ? 0.66 : 1) * Math.min(1, H / 760 + 0.12);
  window.SCENE = api;

  /* blink */
  let nextBlink = 1.5, blinkT = -1, doubleBlink = false;

  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  let lastX = null, phase = 0, walkAmt = 0, faceY = -0.4, running = true, ax0 = 0, ay0 = 0, as0 = 1;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { prev = performance.now(); loop(); } });

  const v3 = new THREE.Vector3();
  let prev = performance.now();
  function loop(now = performance.now()) {
    if (!running) return;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now; clock += dt;
    mouse.sx += (mouse.x - mouse.sx) * 0.06; mouse.sy += (mouse.y - mouse.sy) * 0.06;

    // --- studio: fit into the #studio box (scrolls with the page) ---
    let studioOn = false, sk = studio.scale.x;
    if (studioEl) {
      const r = studioEl.getBoundingClientRect();
      if (r.width > 0 && r.bottom > -40 && r.top < H + 40) {
        studioOn = true;
        const wpp = 2 * halfH / H;
        sk = Math.min(r.width * wpp / DESIGN.w, r.height * wpp / DESIGN.h);
        const wx = ((r.left + r.width / 2) / W * 2 - 1) * halfW, wy = -((r.top + r.height / 2) / H * 2 - 1) * halfH;
        studio.scale.setScalar(sk); studio.position.set(wx - DESIGN.cx * sk, wy - DESIGN.cy * sk, 0);
      }
    }
    studio.visible = studioOn;
    if (studioOn) {
      if (now - lastDraw > 33) { drawScreen(Math.min(0.1, (now - lastDraw) / 1000)); lastDraw = now; }
      ICONS.forEach((o, i) => { o.holder.position.z = 0.55 + Math.sin(clock * 1.3 + o.ph) * 0.06; o.holder.rotation.y = Math.sin(clock * 0.7 + o.ph) * 0.35; o.ic.rotation.y = clock * 0.6 + o.ph; o.holder.position.y = SPOTS[i][1] + Math.sin(clock * 1.1 + o.ph) * 0.05; });
      fans.forEach((f, i) => { f.rotation.z = clock * (3 + i); });
      mouseObj.position.x = 1.0 + Math.sin(clock * 1.3) * 0.09; mouseObj.position.z = 0.82 + Math.cos(clock * 0.9) * 0.05;
    }
    studio.updateMatrixWorld(true);
    seat.getWorldPosition(seatPos); seat.getWorldQuaternion(seatQuat);
    const seatScale = sk;

    // --- where Pip stands ---
    const fsc = frontScale(), edge = 0.5 * fsc + 0.12;
    const fx = S.px * (halfW - edge), fy = -halfH + 1.33 * fsc + 0.14;
    const m = mobile ? 0.62 : 1;
    const stX = lerp(S.cx, seatPos.x, S.sit), stY = lerp(S.cy, seatPos.y, S.sit), stS = lerp(S.cs * m, seatScale, S.sit);
    let cx = lerp(stX, fx, S.front), cy = lerp(stY, fy, S.front), sc0 = lerp(stS, fsc, S.front);
    const sitW = S.sit * (1 - S.front);
    cy += Math.sin(S.front * Math.PI) * 1.1;                 // arc: switching pose is a jump, not a slide

    // concierge: stand on the stage element while it is on screen
    let want = 0, ax = 0, ay = 0, as = 1;
    if (anchorEl && S.front > 0.3) {
      const r = anchorEl.getBoundingClientRect();
      if (r.height > 0 && r.top < H * 0.72 && r.bottom > Math.min(H * 0.3, r.height * 0.6 + 40)) {
        want = 1;
        const stageH = r.height / H * 2 * halfH;
        as = Math.min(mobile ? 0.5 : 1.05, stageH * (mobile ? 0.66 : 0.62) / 3.7);
        ax = ((r.left + r.width / 2) / W * 2 - 1) * halfW;
        ay = -((r.bottom - (mobile ? 30 : 58)) / H * 2 - 1) * halfH + 1.33 * as;
      }
    }
    anchorMix += (want - anchorMix) * Math.min(1, dt * 4);
    if (anchorMix > 0.001) {
      if (want) { ax0 = ax; ay0 = ay; as0 = as; }
      cx = lerp(cx, ax0, anchorMix); cy = lerp(cy, ay0, anchorMix);
      sc0 = lerp(sc0, as0, anchorMix);
    }
    // keep fully on screen (not while seated: then Pip scrolls with the desk)
    if (sitW < 0.5) {
      const hw = 0.75 * sc0;
      cx = Math.max(-halfW + hw, Math.min(halfW - hw, cx));
      cy = Math.max(-halfH + 1.33 * sc0 + 0.05, Math.min(halfH - 2.45 * sc0, cy));
    }
    char.position.set(cx, cy, lerp(S.cz, seatPos.z, sitW));
    char.scale.setScalar(sc0);

    // --- walking: leg cycle follows the real distance travelled, so feet don't slide ---
    if (lastX === null) lastX = cx;
    const vx = (cx - lastX) / Math.max(dt, 1e-3); lastX = cx;
    const speed = Math.abs(vx) / Math.max(sc0, 0.2);                    // in body units / s
    walkAmt += ((speed > 0.35 && sitW < 0.3 ? Math.min(1, speed / 1.6) : 0) - walkAmt) * Math.min(1, dt * 9);
    phase += Math.abs(vx) * dt * (Math.PI * 2 / (1.25 * sc0));          // one full stride ≈ 1.25 body units
    const baseFace = S.front > 0.5 ? -Math.sign(S.px) * 0.35 : S.cry;
    const targetFace = walkAmt > 0.2 ? Math.sign(vx) * 1.2 : lerp(baseFace, 0.32, anchorMix) + mouse.sx * 0.25;
    faceY += (targetFace - faceY) * Math.min(1, dt * 7);
    if (sitW > 0.001) { qStand.setFromEuler(eTmp.set(0, faceY, 0)); char.quaternion.copy(qStand).slerp(seatQuat, sitW); }
    else char.rotation.set(0, faceY, 0);

    // light + shadow follow Pip
    key.position.set(cx - 4, cy + 6, 6); key.target.position.set(cx, cy, 0); key.target.updateMatrixWorld();
    const sh = key.shadow.camera, ext = 2.6 * sc0 + 0.4;
    if (Math.abs(sh.right - ext) > 0.05) { sh.left = -ext; sh.right = ext; sh.top = ext; sh.bottom = -ext; sh.updateProjectionMatrix(); }

    // --- body: idle bob, step bob, hop, spin ---
    const hop = clock - hopT < 0.75 ? Math.sin((clock - hopT) / 0.75 * Math.PI) : 0;
    const step = Math.abs(Math.sin(phase)) * 0.08 * walkAmt;
    rig.position.y = (reduce ? 0 : Math.sin(clock * 2.2) * 0.04 * (1 - walkAmt)) + step + hop * 0.8;
    rig.rotation.z = Math.sin(phase) * 0.05 * walkAmt;
    rig.rotation.x = walkAmt * 0.08 - hop * 0.1;
    shadow.material.opacity = (1 - hop * 0.6) * (1 - sitW); shadow.scale.setScalar(1 - hop * 0.35);
    ring.scale.setScalar((1 + Math.sin(clock * 2.2) * 0.05) * (1 - hop * 0.3)); ring.material.opacity = (0.4 + Math.sin(clock * 2.2) * 0.2) * (1 - sitW);
    const spin = clock - spinT < 1.1 ? ease((clock - spinT) / 1.1) * Math.PI * 2 : 0;
    rig.rotation.y = spin;

    // --- legs / arms ---
    const sw = Math.sin(phase) * 0.75 * walkAmt;
    legL.rotation.x = sw; legR.rotation.x = -sw;
    legL.position.y = -0.7 + Math.max(0, -Math.cos(phase)) * 0.06 * walkAmt; legR.position.y = -0.7 + Math.max(0, Math.cos(phase)) * 0.06 * walkAmt;
    armL.rotation.x = -sw * 0.7; armR.rotation.x = sw * 0.7;
    const w = clock - waveT;
    if (w < 2.2) { const k = Math.sin(Math.min(w, 2.2) / 2.2 * Math.PI); armR.rotation.z = 0.25 + k * 2.4; armR.rotation.x = Math.sin(clock * 14) * 0.25 * k; }
    else armR.rotation.z = 0.25 + Math.sin(clock * 1.7) * 0.05 + hop * 1.2;
    const pt = clock - pointT;
    const pk = pt < 1.6 ? Math.sin(Math.min(pt, 1.6) / 1.6 * Math.PI) : 0;
    armL.rotation.z = -0.25 - Math.sin(clock * 1.7 + 1) * 0.05 - hop * 1.2;
    if (pk && w >= 2.2) { armR.rotation.z = 0.25 + pk * 1.45; armR.rotation.x = -pk * 0.45; }

    // --- handover: both arms hold the finished website out in front; every few seconds Pip pushes it towards you ---
    const gv = S.give || 0;
    if (gv > 0.99 && clock - giveT > 5.5 && !reduce) giveT = clock;
    const gp = gv > 0.001 && clock - giveT < 1.1 ? Math.sin((clock - giveT) / 1.1 * Math.PI) : 0;
    if (gv > 0.001) {
      armL.rotation.x = lerp(armL.rotation.x, -0.95 - gp * 0.45, gv); armR.rotation.x = lerp(armR.rotation.x, -0.95 - gp * 0.45, gv);
      armL.rotation.z = lerp(armL.rotation.z, -0.34, gv); armR.rotation.z = lerp(armR.rotation.z, 0.34, gv);
    }

    // --- seated: legs forward, leaning in, typing with one hand and mousing with the other ---
    if (sitW > 0.001) {
      const k = sitW, tap = Math.sin(clock * 17), tap2 = Math.sin(clock * 15 + 1.7), mx2 = Math.sin(clock * 1.3);
      legL.rotation.x = lerp(legL.rotation.x, -1.45, k); legR.rotation.x = lerp(legR.rotation.x, -1.45, k);
      legL.position.y = lerp(legL.position.y, -0.7, k); legR.position.y = lerp(legR.position.y, -0.7, k);
      rig.rotation.x = lerp(rig.rotation.x, 0.14, k); rig.rotation.z = lerp(rig.rotation.z, 0, k);
      rig.position.y = lerp(rig.position.y, Math.sin(clock * 1.6) * 0.015, k);
      armL.rotation.x = lerp(armL.rotation.x, -1.0 + tap * 0.06, k); armL.rotation.z = lerp(armL.rotation.z, 0.12 + tap2 * 0.04, k);
      if (clock - waveT > 2.2) { armR.rotation.x = lerp(armR.rotation.x, -0.95 + mx2 * 0.03, k); armR.rotation.z = lerp(armR.rotation.z, -0.32 - mx2 * 0.1, k); }
      handL.position.y = -0.82 + Math.max(0, tap) * 0.03 * k;
    }

    // --- head: looks at the cursor (and back at you while walking), nods ---
    const nod = clock - nodT < 0.6 ? Math.sin((clock - nodT) / 0.6 * Math.PI * 2) * 0.22 : 0;
    const glance = sitW > 0.5 && (clock % 9) > 7.4 ? 1 : 0;
    const lookY = lerp(mouse.sx * 0.6 - (faceY - baseFace) * 0.45 * walkAmt, glance ? -1.25 : 0.12 + mouse.sx * 0.15, sitW);
    head.rotation.y += (lookY - head.rotation.y) * 0.1;
    head.rotation.x += ((lerp(-mouse.sy * 0.35, 0.12, sitW) + nod) - head.rotation.x) * 0.15;
    antenna.rotation.z = Math.sin(clock * 3) * 0.12 + walkAmt * Math.sin(phase * 2) * 0.18 - hop * 0.4;
    bulbMat.emissiveIntensity = 1.2 + Math.sin(clock * 4) * 0.6;
    bars.forEach((b, i) => { b.scale.y = 0.4 + Math.abs(Math.sin(clock * (2 + i * 0.7) + i)) * 0.8; });

    // --- eyes: clear blinks (eyes squash + glow dims), happy squint ---
    if (clock > nextBlink) { blinkT = clock; doubleBlink = Math.random() < 0.25; nextBlink = clock + (doubleBlink ? 0.32 : 2.2 + Math.random() * 2.6); }
    const bt = clock - blinkT, bl = bt < 0.2 ? 1 - Math.sin(bt / 0.2 * Math.PI) * 0.94 : 1;
    const happy = clock - happyT < 1.6 ? 1 : 0;
    const eyeY = (happy ? 0.42 : 1) * bl;
    eyeL.scale.y += (eyeY - eyeL.scale.y) * 0.5; eyeR.scale.y = eyeL.scale.y;
    haloMat.opacity = 0.15 + eyeL.scale.y * 0.45;
    haloL.scale.y = haloR.scale.y = 0.12 + eyeL.scale.y * 0.3;
    const talking = clock < talkUntil;
    const mouthT = talking ? 0.45 + Math.abs(Math.sin(clock * 15)) * 0.55 : (happy ? 1 : 0.001);
    smile.scale.setScalar(lerp(smile.scale.x, mouthT, talking ? 0.5 : 0.2));
    head.rotation.z += ((talking ? Math.sin(clock * 4.2) * 0.07 : 0) - head.rotation.z) * 0.12;

    // --- handover backdrop (follows Pip, fades in with the handover) ---
    hfx.visible = gv > 0.01;
    if (hfx.visible) {
      hfx.position.set(cx, cy, 0); hfx.scale.setScalar(sc0);
      const tm = reduce ? 0 : clock;
      fxMats.forEach(([mt, op]) => { mt.opacity = op * gv; });
      fxGlowMat.opacity = (0.5 + Math.sin(tm * 1.6) * 0.1 + gp * 0.3) * gv; fxGlow.scale.setScalar(1 + Math.sin(tm * 1.1) * 0.05 + gp * 0.18);
      fxRings.forEach(o => { o.spinG.rotation.z = tm * o.sp; });
      fxPulse.forEach((me, i) => { const t = ((tm * 0.42 + i / 3) % 1 + 1) % 1; me.scale.setScalar(0.85 + t * 1.5); me.material.opacity = (1 - t) * 0.55 * gv; });
      for (let i = 0; i < FXN; i++) { const sd = fxSeed[i], y = (sd[1] + tm * sd[3]) % 4.6;
        fxPos[i * 3] = sd[0] + Math.sin(tm * 0.9 + i) * 0.08; fxPos[i * 3 + 1] = y - 1.3; fxPos[i * 3 + 2] = sd[2]; }
      fxGeo.attributes.position.needsUpdate = true;
    }

    // --- kit ---
    kit.visible = S.ks > 0.02;
    {
      const fwd = (0.74 + gp * 0.95) * sc0;                      // held in front of the chest, pushed forward on the handover
      const hx = cx + Math.sin(faceY) * fwd, hy = cy + (0.1 + gp * 0.28 + rig.position.y) * sc0, hz = Math.cos(faceY) * fwd;
      kit.position.set(lerp(S.kx * (mobile ? 0.55 : 1), hx, gv), lerp(S.ky, hy, gv), lerp(S.kz, hz, gv));
      kit.scale.setScalar(Math.max(0.0001, lerp(S.ks * m, 0.46 * sc0 * (1 + gp * 0.2), gv)));
      kit.rotation.set(lerp(S.krx + mouse.sy * 0.08, -0.16 + gp * 0.1, gv),
        lerp(S.kry + mouse.sx * 0.18 + (reduce ? 0 : Math.sin(clock * 0.4) * 0.08), faceY, gv) + S.kSpin, 0);
    }
    const n = P.length;
    for (let i = 0; i < n; i++) {
      const p = P[i], u = p.userData;
      const a = ease((S.A * (1 + n * 0.045) - i * 0.045));
      const fl = (1 - a) * (reduce ? 0 : 1);
      v3.copy(u.far).lerp(u.home, a);
      v3.y += Math.sin(clock * 0.8 + u.ph) * 0.18 * fl;
      p.position.copy(v3);
      p.rotation.set(u.farRot.x * (1 - a) + Math.sin(clock * 0.5 + u.ph) * 0.2 * fl,
                     u.farRot.y * (1 - a) + clock * u.spin * fl,
                     u.farRot.z * (1 - a));
    }

    // --- overlay: animated dashed connectors from each icon to the screen + labels ---
    if (lctx) {
      if (links.width !== Math.round(W * Math.min(devicePixelRatio || 1, 2))) { const d = Math.min(devicePixelRatio || 1, 2); links.width = W * d; links.height = H * d; lctx.setTransform(d, 0, 0, d, 0, 0); }
      lctx.clearRect(0, 0, W, H);
    }
    labelEls.forEach((el, i) => { el.style.opacity = studioOn ? 1 : 0; });
    if (studioOn && lctx) {
      monitor.updateMatrixWorld(true);
      lctx.lineWidth = 1.4; lctx.lineCap = 'round';
      ICONS.forEach((o, i) => {
        o.holder.getWorldPosition(pA); const a = api.project(pA);
        pB.copy(o.anchor); monitor.localToWorld(pB); const b = api.project(pB);
        const g = lctx.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(0, 'rgba(140,194,255,.9)'); g.addColorStop(1, 'rgba(77,159,255,.25)');
        lctx.strokeStyle = g; lctx.setLineDash([6, 7]); lctx.lineDashOffset = -clock * 26;
        lctx.beginPath(); lctx.moveTo(a.x, a.y); lctx.lineTo(b.x, b.y); lctx.stroke();
        // a data packet travelling into the screen
        const t = ((clock * 0.45 + o.ph * 0.37) % 1), px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t;
        lctx.setLineDash([]); lctx.fillStyle = 'rgba(160,210,255,.95)'; lctx.shadowColor = '#4d9fff'; lctx.shadowBlur = 10;
        lctx.beginPath(); lctx.arc(px, py, 2.4, 0, 6.283); lctx.fill(); lctx.shadowBlur = 0;
        lctx.beginPath(); lctx.arc(b.x, b.y, 2.6, 0, 6.283); lctx.fill();
        const el = labelEls[i];
        if (el) { // top row: label above the tile; right column: label to the left of the tile
          const top = o.side === 't', tp = api.project(pA.set(0, top ? 0.5 : -0.43, 0).applyMatrix4(o.holder.matrixWorld));
          el.style.transform = `translate(${tp.x}px, ${tp.y}px) ${top ? 'translate(-50%, -100%)' : 'translate(-50%, 0)'}`; }
      });
    }

    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  loop();
})();
