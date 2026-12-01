/* Roti kopi 3D di hero: kubah roti mulus dengan kerak kopi mengilap yang meleleh ke pinggir.
   Butuh vendor/three.min.js (dimuat sebelum file ini). */
(function () {
  const stage = document.getElementById("roti3d");
  if (!stage || !window.THREE) return;
  const T = window.THREE;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  stage.appendChild(renderer.domElement);
  stage.classList.add("is-live");

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 2.1, 7.2);
  camera.lookAt(0, 0.2, 0);

  // --- lingkungan studio hangat untuk pantulan yang lembut ---
  const pmrem = new T.PMREMGenerator(renderer);
  const env = new T.Scene();
  env.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.MeshBasicMaterial({ color: 0x3a2418, side: T.BackSide })));
  const panel = (c, x, y, z, w, h) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  panel(0xfff3e0, -4, 6, 4, 6, 3);   // softbox kiri atas
  panel(0xffd6b0, 6, 2, -2, 3, 6);   // pantulan peach kanan
  panel(0xffffff, 0, 8, 0, 4, 4);    // atas
  scene.environment = pmrem.fromScene(env, 0.04).texture;

  const key = new T.DirectionalLight(0xfff0dc, 1.1);
  key.position.set(-3, 6, 4);
  scene.add(key);
  scene.add(new T.HemisphereLight(0xfff4e6, 0x6b3a1c, 0.35));

  const lin = (hex) => new T.Color(hex).convertSRGBToLinear();
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // bentuk roti: kubah bulat, bawah agak rata
  const R = 1.45;
  function bunPoint(lat, phi, out, grow) {
    const sy = 1.08 + (0.42 - 1.08) * smooth(1.25, 2.0, lat);
    const r = R * Math.sin(lat) * (1 + grow);
    out.set(r * Math.cos(phi), Math.cos(lat) * sy * (1 + grow) + grow * 0.3, r * Math.sin(phi));
    return out;
  }
  // garis tepi lelehan kerak, halus (beberapa gelombang lembut)
  const rimLat = (phi) =>
    Math.PI * 0.47 + 0.06 * Math.sin(phi * 5 + 0.4) + 0.04 * Math.sin(phi * 9 + 1.7) + 0.02 * Math.sin(phi * 14 + 0.9);

  function surface(latFn, segU, segV, grow, colorFn) {
    const pos = [], col = [], uv = [], idx = [];
    const p = new T.Vector3(), c = new T.Color();
    for (let j = 0; j <= segV; j++) {
      for (let i = 0; i <= segU; i++) {
        const u = i / segU, v = j / segV;
        const phi = u * Math.PI * 2;
        const lat = latFn(v, phi);
        bunPoint(lat, phi, p, grow(v, phi));
        pos.push(p.x, p.y, p.z);
        colorFn(v, phi, lat, c);
        col.push(c.r, c.g, c.b);
        uv.push(u, v);
      }
    }
    for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
      const a = j * (segU + 1) + i, b = a + segU + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // --- roti (bagian bawah keemasan) ---
  const gold = lin(0xe7b06a), goldDeep = lin(0xc9853f), goldPale = lin(0xf2cf96);
  const bread = surface(
    (v) => v * Math.PI,
    192, 96,
    () => 0,
    (v, phi, lat, c) => {
      const rim = rimLat(phi);
      c.copy(gold).lerp(goldPale, smooth(rim, rim + 0.35, lat) * 0.6);
      c.lerp(goldDeep, (1 - smooth(rim - 0.02, rim + 0.18, lat)) * 0.7); // bayangan di bawah tepi kerak
      c.lerp(goldDeep, smooth(2.4, 3.1, lat) * 0.5); // dasar lebih gelap
    }
  );
  const bun = new T.Group();
  scene.add(bun);
  bun.add(new T.Mesh(bread, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 0.6, sheenColor: lin(0xffe2b0), sheenRoughness: 0.6 })));

  // tekstur retak halus kerak (canvas, dipakai sebagai bump map tipis)
  const tex = document.createElement("canvas");
  tex.width = 1024; tex.height = 512;
  const tx = tex.getContext("2d");
  tx.fillStyle = "#808080"; tx.fillRect(0, 0, 1024, 512);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  tx.strokeStyle = "rgba(60,60,60,0.35)"; tx.lineCap = "round";
  for (let k = 0; k < 500; k++) {
    let x = rnd() * 1024, y = rnd() * 512, a = rnd() * Math.PI * 2;
    tx.lineWidth = 1.5 + rnd() * 2.5;
    tx.beginPath(); tx.moveTo(x, y);
    for (let s = 0; s < 4; s++) { a += (rnd() - 0.5) * 1.4; x += Math.cos(a) * 9; y += Math.sin(a) * 9; tx.lineTo(x, y); }
    tx.stroke();
  }
  const bump = new T.CanvasTexture(tex);
  bump.wrapS = T.RepeatWrapping; bump.repeat.set(2, 1);

  // --- kerak kopi ---
  const coffeeTop = lin(0x46200c), coffee = lin(0x633114), caramel = lin(0x8a4f22);
  const crust = surface(
    (v, phi) => v * rimLat(phi),
    256, 128,
    (v) => 0.028 + 0.03 * smooth(0.86, 1.0, v) * (1 - smooth(0.985, 1.0, v) * 0.9), // tepi menebal seperti tetesan
    (v, phi, lat, c) => {
      c.copy(coffeeTop).lerp(coffee, smooth(0.0, 0.6, v)).lerp(caramel, smooth(0.7, 1.0, v));
    }
  );
  bun.add(new T.Mesh(crust, new T.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4,
    bumpMap: bump, bumpScale: 0.0025, envMapIntensity: 0.9,
  })));

  // --- biji kopi kecil, halus ---
  const beanMat = new T.MeshPhysicalMaterial({ color: lin(0x3a1a0a), roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const grooveMat = new T.MeshStandardMaterial({ color: lin(0x140804), roughness: 0.9 });
  const beans = [];
  for (let i = 0; i < 0; i++) {
    const g = new T.Group();
    const body = new T.Mesh(new T.SphereGeometry(1, 48, 32), beanMat);
    body.scale.set(0.15, 0.1, 0.22);
    const line = new T.Mesh(new T.SphereGeometry(1, 24, 16), grooveMat);
    line.scale.set(0.016, 0.02, 0.19);
    line.position.y = 0.088;
    g.add(body, line);
    g.userData = { a: (i / 3) * Math.PI * 2 + 0.5, h: 0.55 + (i % 2) * 0.45, r: 1.95 + (i % 2) * 0.15, spin: 0.5 + i * 0.25 };
    g.rotation.set(i, i * 2, 0);
    scene.add(g);
    beans.push(g);
  }

  // bayangan lembut di bawah
  const sh = document.createElement("canvas");
  sh.width = sh.height = 256;
  const sx = sh.getContext("2d");
  const grd = sx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "rgba(50,20,8,0.5)");
  grd.addColorStop(0.55, "rgba(50,20,8,0.18)");
  grd.addColorStop(1, "rgba(50,20,8,0)");
  sx.fillStyle = grd; sx.fillRect(0, 0, 256, 256);
  const shadow = new T.Mesh(new T.PlaneGeometry(4.2, 4.2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.4;
  scene.add(shadow);

  // --- ukuran ---
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  // --- interaksi: seret untuk putar, klik untuk memantul ---
  let yaw = 0.4, vel = reduce ? 0 : 0.003, drag = false, lastX = 0, tiltX = 0, tiltY = 0, squish = 0;
  let curTX = 0, curTY = 0;
  stage.addEventListener("pointerdown", (e) => { drag = true; lastX = e.clientX; stage.setPointerCapture(e.pointerId); squish = 1; if (reduce) frame(); });
  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    tiltY = ((e.clientX - r.left) / r.width - 0.5) * 0.25;
    tiltX = ((e.clientY - r.top) / r.height - 0.5) * 0.15;
    if (drag) { const dx = e.clientX - lastX; lastX = e.clientX; yaw += dx * 0.01; vel = dx * 0.0012; if (reduce) frame(); }
  });
  const end = () => { drag = false; };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
  stage.addEventListener("pointerleave", () => { tiltX = tiltY = 0; });
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { yaw -= 0.25; frame(); }
    if (e.key === "ArrowRight") { yaw += 0.25; frame(); }
  });

  let visible = true;
  const t0 = performance.now();
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible && !reduce) loop(); }).observe(stage);

  function frame(now) {
    const t = ((now || performance.now()) - t0) / 1000;
    if (!drag && !reduce) { vel += (0.003 - vel) * 0.02; yaw += vel; }
    curTX += (tiltX - curTX) * 0.08;
    curTY += (tiltY - curTY) * 0.08;
    bun.rotation.y = yaw + curTY;
    bun.rotation.x = 0.06 + curTX;
    squish *= 0.92;
    const s = 1 + Math.sin(squish * Math.PI) * 0.05;
    bun.scale.set(s, 1 / s, s);
    bun.position.y = reduce ? 0 : Math.sin(t * 1.2) * 0.035;
    beans.forEach((b) => {
      const d = b.userData;
      const a = d.a + (reduce ? 0 : t * 0.3);
      b.position.set(Math.cos(a) * d.r, d.h + Math.sin(t * 1.1 + d.a) * 0.1, Math.sin(a) * d.r * 0.7);
      if (!reduce) { b.rotation.x += 0.008 * d.spin; b.rotation.y += 0.011 * d.spin; }
    });
    renderer.render(scene, camera);
  }
  let raf = 0;
  function loop(now) {
    cancelAnimationFrame(raf);
    if (!visible) return;
    frame(now);
    raf = requestAnimationFrame(loop);
  }
  if (reduce) frame(); else loop();
})();
