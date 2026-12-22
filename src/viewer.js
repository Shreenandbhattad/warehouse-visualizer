import { setupDimensions } from "./dimensions.js";
import { createInterior } from "./interior.js";
import { createCrew } from "./crew.js";
import "./rent.js";
import { setupDock } from "./controls.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const $ = (id) => document.getElementById(id),
  root = new T.Scene(),
  cam = new T.OrthographicCamera(-50, 50, 30, -30, 0.1, 650),
  r = new T.WebGLRenderer({ antialias: true, alpha: true });
r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
r.toneMapping = T.AgXToneMapping;
r.toneMappingExposure = 1.16;
r.shadowMap.enabled = true;
r.shadowMap.autoUpdate = false;
r.shadowMap.type = T.PCFShadowMap;
r.localClippingEnabled = true;
document.body.appendChild(r.domElement);
const controls = new OrbitControls(cam, r.domElement);
controls.maxPolarAngle = Math.PI * 0.499;
controls.minZoom = 0.25;
controls.maxZoom = 100;
controls.zoomToCursor = true;
const light = new T.DirectionalLight(0xffeed6, 2.52);
light.position.set(85, 83, 22);
light.target.position.set(34, 0, -20);
light.castShadow = true;
light.shadow.mapSize.set(2048, 2048);
Object.assign(light.shadow.camera, {
  left: -62,
  right: 62,
  top: 51,
  bottom: -51,
  near: 0.5,
  far: 204,
});
light.shadow.normalBias = 0.032;
light.shadow.bias = -0.00014;
light.shadow.radius = 2;
root.add(light, light.target, new T.HemisphereLight(0xe9f4ff, 0xe6dad0, 2.05));
const ground = new T.Mesh(
  new T.PlaneGeometry(300, 300),
  new T.ShadowMaterial({ opacity: 0.14 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(34, -0.36, -20);
ground.receiveShadow = true;
root.add(ground);
const heightPlane = new T.Plane(new T.Vector3(0, -1, 0), 16);
const cut = new T.Plane(new T.Vector3(-1, 0, 0), 69);
function surfaceDetail() {
  const matList = new Set();
  model.traverse((o) => {
    if (o.isMesh === undefined) return;
    let m = o.material;
    if (
      [
        "Slab",
        "Yard",
        "Fairface",
        "Render",
        "Dado",
        "Timber",
        "Wood",
        "Kraft",
        "Kraft2",
        "Kraft3",
        "Shutter",
        "Rail",
        "Upright",
        "Roof",
        "Cladding",
        "Wrap",
        "Rubber",
        "Blue",
        "Bin",
      ].includes(m.name)
    )
      matList.add(m);
  });
  for (const m of matList) {
    const floor = m.name === "Slab",
      paper =
        m.name.startsWith("Kraft") || m.name === "Wood" || m.name === "Timber",
      wall = m.name === "Fairface" || m.name === "Render" || m.name === "Dado";
    m.customProgramCacheKey = () => m.name + "detail";
    m.onBeforeCompile = (s) => {
      s.vertexShader =
        "varying vec3 vSpace;\n" +
        s.vertexShader.replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\n vSpace=(modelMatrix*vec4(transformed,1.)).xyz;",
        );
      s.fragmentShader =
        "varying vec3 vSpace;\n" +
        s.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
   float hashv(vec3 p){p=fract(p*.1031);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
   float nv(vec3 p){vec3 f=fract(p);f=f*f*(3.-2.*f);vec3 a=floor(p);vec3 b=vec3(0,1,0);
   return mix(mix(mix(hashv(a),hashv(a+b.yxx),f.x),mix(hashv(a+b),hashv(a+b.yyx),f.x),f.y),mix(mix(hashv(a+b.xxy),hashv(a+b.yxy),f.x),mix(hashv(a+b.xyy),hashv(a+vec3(1)),f.x),f.y),f.z);}
   `,
          )
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
    vec3 pt=vSpace*${paper ? "vec3(14.,45.,5.)" : wall ? "vec3(3.,.48,3.)" : "vec3(1.7)"};
    float grade=nv(pt)*.48+nv(pt*3.5)*.30+nv(pt*13.)*.22;
    diffuseColor.rgb*=1.+(grade-.56)*${floor ? "0.72" : wall ? "0.51" : paper ? "0.64" : "0.31"};
    ${floor ? `float side=min(min(vSpace.x,68.4158-vSpace.x),min(-vSpace.z,39.91+vSpace.z));diffuseColor.rgb*=mix(.48,1.,smoothstep(.0,1.8,side));` : ""}
    ${wall ? `diffuseColor.rgb*=mix(.66,1.,smoothstep(.0,2.4,vSpace.y-.6));` : ""}
   `,
          );
    };
    m.needsUpdate = true;
  }
}
const ambientShades = new T.Group();
root.add(ambientShades);
const grd = document.createElement("canvas");
grd.width = grd.height = 128;
const ctx = grd.getContext("2d");
const radial = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
radial.addColorStop(0, "#000e");
radial.addColorStop(0.55, "#0009");
radial.addColorStop(1, "#0000");
ctx.fillStyle = radial;
ctx.fillRect(0, 0, 128, 128);
const shadow = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(grd),
  transparent: true,
  depthWrite: false,
  opacity: 0.39,
  clippingPlanes: [cut, heightPlane],
});
function pool(x, y, l, w) {
  const m = new T.Mesh(new T.PlaneGeometry(l, w), shadow);
  m.rotation.x = -Math.PI * 0.5;
  m.position.set(x, 0.616, -y);
  ambientShades.add(m);
}
for (const y of [7.6, 14.15, 25.8, 32.35])
  for (const x of [7.6, 37.2])
    for (let i = 0; i < 8; i++) pool(x + 1.42 + i * 2.85, y, 6.9, 4.84);
for (const [x, y] of [
  [56.38, 18.73],
  [33.53, 34.5],
])
  pool(x, y, 4.6, 2.38);
for (const [x, y] of [
  [16, 2.64],
  [31, 2.65],
  [39.7, 2.65],
  [46, 37.4],
  [53, 2.5],
])
  pool(x + 2.4, y + 0.4, 6.75, 2.93);

const settings = [
  [[37.2, 4.9, -18], [0.78, 0.67, 1], 128, 87, []],
  [[34, 7.3, -20], [1, 0.0001, 0], 50, 23, ["site", "props"]],
  [[34, 5, -20], [0.49, 1.15, 1], 95, 70, ["roof", "purl", "props", "site"]],
  [
    [34, 0, -20],
    [0, 1, 0.00001],
    79,
    54,
    ["roof", "purl", "truss", "site", "props"],
  ],
  [
    [2.1, 1.01, -4.25],
    [0.29, 1, 0.001],
    12.3,
    7.8,
    ["roof", "purl", "truss", "site", "props"],
  ],
  [[44, 0, -17], [0, 1, 0.00001], 144, 84, []],
  null,
  [[0, 0, 0], [0, 1, 0.00001], 1240, 1160, []],
  [[-10, 6, 8], [0.77, 0.79, -0.7], 210, 176, []],
];
import origin from "./site.json";
let trees;
const markers = [
  ["Warehouse A", -10, -8, 17, 0],
  ["NH 160", 65, -195, -4, 1],
  ["Zingtech India", 206, 144, 15, 2],
  ["Farm plots", -197, 31, 2, 3],
  ["Caves County", 92, -249, -4, 4],
  ["Access road", -20, 61, 3, 5],
  ["Shreenath Engineering", -367, 37, 9, 6],
];
let regionGroup,
  geoMode = false,
  regional = false,
  requested = false;
const tagbox = $("tags"),
  circle = new T.Group(),
  treeGroup = new T.Group(),
  geo = new T.Group();
root.add(geo);
geo.add(circle, treeGroup);
geo.visible = false;
const avg = (a, b) => a + (b - a) * 0.5;
function addRing(pts, color, opacity) {
  const g = new T.BufferGeometry().setFromPoints(pts);
  const o = new T.LineLoop(
    g,
    new T.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthTest: false,
    }),
  );
  o.renderOrder = 60;
  circle.add(o);
}
addRing(
  Array.from(
    { length: 256 },
    (_, i) =>
      new T.Vector3(
        500 * Math.cos((i * Math.PI) / 128),
        1,
        -500 * Math.sin((i * Math.PI) / 128),
      ),
  ),
  0xd46824,
  0.88,
);
const rangeRing = new T.Mesh(
  new T.RingGeometry(498.35, 501.65, 240),
  new T.MeshBasicMaterial({
    color: 0xff6d1e,
    transparent: true,
    opacity: 0.87,
    depthTest: false,
    side: T.DoubleSide,
  }),
);
rangeRing.rotation.x = -Math.PI / 2;
rangeRing.renderOrder = 61;
circle.add(rangeRing);
const boundary = origin.plot.map(([x, y]) => new T.Vector3(x, 0.1, -y));
addRing(boundary, 0xff812d, 1);
for (let i = 0; i < 4; i++) {
  const a = boundary[i],
    b = boundary[(i + 1) % 4],
    d = a.distanceTo(b),
    line = new T.Mesh(
      new T.BoxGeometry(d, 1.15, 1.15),
      new T.MeshBasicMaterial({
        color: 0xff8a33,
        depthTest: false,
        transparent: true,
        opacity: 0.88,
      }),
    );
  line.position.lerpVectors(a, b, 0.5);
  line.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
  line.renderOrder = 61;
  circle.add(line);
}
const pin = new T.Mesh(
  new T.SphereGeometry(3.3, 18, 12),
  new T.MeshBasicMaterial({
    color: 0xe45c28,
    depthTest: false,
    transparent: true,
  }),
);
pin.position.set(0, 1, 0);
pin.renderOrder = 63;
circle.add(pin);
const pointButtons = markers.map(([text, x, y, z, k]) => {
  let o = document.createElement("button");
  o.textContent = text;
  o.dataset.place = k;
  tagbox.appendChild(o);
  o.onclick = () => {
    if (k === 0) {
      view(8);
      return;
    }
    controls.target.set(x, z / 2, -y);
    cam.position.set(x + 80, 256, z - 182 - y);
    cam.zoom = 4.9;
    controls.update();
    draw();
  };
  return o;
});
function project() {
  if (geoMode === false) return;
  for (let i = 0; i < markers.length; i++) {
    const [text, x, y, z] = markers[i],
      o = pointButtons[i],
      v = new T.Vector3(x, z, -y).project(cam),
      a = (v.x + 1) * innerWidth * 0.5,
      b = (1 - v.y) * innerHeight * 0.5;
    o.style.left = a + "px";
    o.style.top = b + "px";
    o.hidden =
      (i === 0 && (regional === false || cam.zoom > 6)) ||
      a < 40 ||
      a > innerWidth - 38 ||
      b < 103 ||
      b > innerHeight - 94 ||
      $("labels").checked === false ||
      (i === 5 && regional && cam.zoom < 2);
  }
  const a = cam.position.clone().sub(controls.target);
  $("compass").style.transform = "rotate(" + Math.atan2(a.x, a.z) + "rad)";
  $("span").textContent =
    Math.round(((cam.right - cam.left) * 100) / (innerWidth * cam.zoom)) + " m";
}
function forest() {
  let rng = 287;
  const rnd = () =>
    (rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296;
  const ob = new T.Object3D();
  // Openwork leaf clusters on three crossed planes above branched wood.
  const v = [],
    uv = [],
    color = [],
    faces = [];
  function tri(a, b, c) {
    faces.push(a, b, c);
  }
  function card(x, y, z, angle, w, h, tilt, lum) {
    let j = v.length / 3;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      v.push(
        x + a * w * Math.cos(angle) - b * Math.sin(angle) * tilt * h,
        y + b * h * Math.sqrt(1 - tilt * tilt),
        z + a * w * Math.sin(angle) + b * Math.cos(angle) * tilt * h,
      );
      uv.push(0.5 + 0.5 * a, 0.5 + 0.5 * b);
      let f = lum * (b > 0 ? 1.17 : 0.69);
      color.push(f, f, f);
    }
    tri(j, j + 1, j + 2);
    tri(j, j + 2, j + 3);
  }
  function branch(x, y, z, X, Y, Z, r0, r1) {
    let j = v.length / 3;
    for (const [a, b, c, w] of [
      [x, y, z, r0],
      [X, Y, Z, r1],
    ]) {
      for (let i = 0; i < 5; i++) {
        let t = i * 1.257;
        v.push(a + w * Math.cos(t), b, c + w * Math.sin(t));
        color.push(0.43, 0.29, 0.19);
      }
    }
    for (let i = 0; i < 5; i++) {
      let a = j + i,
        b = j + ((i + 1) % 5);
      tri(a, a + 5, b);
      tri(a + 5, b + 5, b);
    }
  }
  function makeTree() {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    const c = cv.getContext("2d");
    for (let k = 0; k < 98; k++) {
      const a = rnd() * 6.283,
        dist = Math.sqrt(rnd()) * 99,
        x = 128 + Math.cos(a) * dist,
        y = 128 + Math.sin(a) * dist;
      const brightness = 0.78 + rnd() * 0.47 - (dist / 115) * 0.21;
      for (let j = 0; j < 95; j++) {
        const t = rnd() * 6.283,
          rr = rnd() * 26,
          px = x + rr * Math.cos(t),
          py = y + rr * Math.sin(t);
        const l = Math.round(
          (136 + 91 * rnd()) * brightness * (1 + (y - py) * 0.012),
        );
        c.fillStyle = "rgb(" + l + "," + l + "," + Math.floor(l * 0.91) + ")";
        c.beginPath();
        c.ellipse(px, py, 1.7 + rnd() * 2, 1.6 + rnd() * 5, t, 0, 6.284);
        c.fill();
      }
    }
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }
  function install(material, foliage) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
    if (uv.length) g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(Array.from(faces));
    g.computeVertexNormals();
    const mesh = new T.InstancedMesh(g, material, trees.length);
    trees.forEach(([x, y, z, s, k], i) => {
      ob.position.set(x, z - 0.08, -y);
      ob.rotation.y = i * 2.39;
      ob.scale.set(
        s * (0.94 + 0.19 * Math.cos(i)),
        s * (1 + 0.21 * Math.sin(i * 5)),
        s * (1 + 0.23 * Math.sin(i)),
      );
      ob.updateMatrix();
      mesh.setMatrixAt(i, ob.matrix);
      if (foliage)
        mesh.setColorAt(
          i,
          new T.Color(
            [0x90a751, 0x6b893b, 0xada44e, 0x698a48][k],
          ).multiplyScalar(0.73 + rnd() * 0.58),
        );
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    treeGroup.add(mesh);
    v.length = uv.length = color.length = faces.length = 0;
  }
  branch(0, -0.32, 0, 0.17, 4.8, -0.21, 0.19, 0.085);
  const ends = [];
  for (let k = 0; k < 8; k++) {
    const t = k * 2.4,
      d = 1.97 - 0.21 * k,
      x = d * Math.cos(t),
      z = d * Math.sin(t),
      y = 3.92 + 0.405 * k + rnd() * 0.42;
    branch(0.08, 2.31 + k * 0.32, -0.13, x, y, z, 0.091, 0.028);
    ends.push([x, y, z]);
  }
  install(
    new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      color: 0x8b7757,
    }),
    false,
  );
  ends.forEach(([x, y, z], i) => {
    const size = 1.48 + rnd() * 0.75;
    for (let j = 0; j < 3; j++)
      card(
        x,
        y,
        z,
        i * 2.4 + j * 1.04,
        size,
        size * 0.94,
        [-0.18, 0.39, 0.948][j],
        0.79 + i * 0.038,
      );
  });
  install(
    new T.MeshLambertMaterial({
      map: makeTree(),
      side: T.DoubleSide,
      vertexColors: true,
      alphaTest: 0.24,
      alphaToCoverage: true,
    }),
    true,
  );
}
async function loadModel(url) {
  const response = await fetch(url);
  if (response.ok === false)
    throw new Error("Model request failed, HTTP " + response.status);
  const stream =
    response.headers.get("content-encoding") === "gzip"
      ? response.body
      : response.body.pipeThrough(new DecompressionStream("gzip"));
  const data = await new Response(stream).arrayBuffer();
  return new GLTFLoader().parseAsync(data, "");
}
async function loadSite() {
  if (requested) return;
  requested = true;
  $("geostatus").textContent = "Loading terrain";
  try {
    const [g, points] = await Promise.all([
      loadModel("./assets/site.glb.gz"),
      fetch("./assets/trees.json").then((response) => response.json()),
    ]);
    trees = points;
    forest();
    regionGroup = g.scene;
    regionGroup.traverse((o) => {
      if (o.isMesh) {
        o.receiveShadow = true;
        o.castShadow = o.name.startsWith("27");
        o.material.side = T.DoubleSide;
      }
    });
    geo.add(regionGroup);
    addStreetLighting();
    $("geostatus").textContent = "";
    sky();
  } catch (e) {
    requested = false;
    $("geostatus").textContent = "Reopen the map to retry.";
    console.error(e);
  }
}
function orient(i) {
  geoMode = i >= 7;
  regional = i === 7;
  $("extent").checked = regional;
  circle.visible = regional;
  rangeRing.visible = regional;
  pin.visible = regional;
  geo.visible = geoMode;
  ground.visible = geoMode === false;
  document.body.classList.toggle("geographic", geoMode);
  cam.far = geoMode ? 3300 : 650;
  if (model == null) return;
  if (geoMode) {
    loadSite();
    model.rotation.y = origin.rot;
    model.position.set(origin.origin[0], 0, -origin.origin[1]);
    $("siteTitle").textContent = regional
      ? "500 m surroundings"
      : "Warehouse site";
    $("sub").textContent = "19.935818° N   ·   73.729230° E";
    light.position.set(235, 490, 157);
    light.target.position.set(0, 0, 0);
  } else {
    model.position.set(0, 0, 0);
    model.rotation.y = 0;
    $("siteTitle").textContent = "Warehouse A";
    $("sub").textContent = "68.42 × 39.91 m   ·   10.55° double pitch";
    light.position.set(85, 83, 22);
    light.target.position.set(34, 0, -20);
  }
  const s = regional ? 560 : geoMode ? 163 : 85;
  Object.assign(light.shadow.camera, {
    left: -s,
    right: s,
    top: s,
    bottom: -s,
    far: geoMode ? 1500 : 204,
  });
  light.shadow.camera.updateProjectionMatrix();
}
for (const id of ["labels", "extent", "veg"])
  $(id).onchange = () => {
    treeGroup.visible = $("veg").checked;
    circle.visible = $("extent").checked;
    r.shadowMap.needsUpdate = true;
    draw();
  };

let selection = 0,
  model;
const ids = ["roof", "purl", "truss", "shell", "wash", "site", "props"],
  buttons = Array.from(document.querySelectorAll("nav button"));
const eye = new T.PerspectiveCamera(68, 1, 0.035, 300);
let walking = false,
  theta = 0,
  phi = 0,
  pressed = {},
  drag = null,
  raf = 0,
  prev = 0;
const lamps = [];
for (const x of [12, 34, 56])
  for (const z of [-9, -20, -31]) {
    const l = new T.PointLight(0xfff3e0, 61, 23, 1.6);
    l.position.set(x, 10, z);
    root.add(l);
    lamps.push(l);
    l.visible = false;
  }
const stops = [
  [66.1, 2.43, -16.67, 47, 4.01, -20.65],
  [32.4, 2.38, -10.96, 12, 3.54, -10.9],
  [62.1, 2.41, -4.53, 54, 1.88, -2.55],
  [32.5, 2.4, -21.67, 33, 4, -34],
  [12.93, 2.4, -19.6, 46, 3.2, -20],
];
function stopAt(i) {
  if (driving) setDriving(false, false);
  const [x, y, z, a, b, c] = stops[i];
  eye.position.set(x, y, z);
  theta = Math.atan2(a - x, z - c);
  phi = Math.atan2(b - y, Math.hypot(a - x, c - z));
  document
    .querySelectorAll("#walkbar button")
    .forEach((k, j) => k.classList.toggle("active", i === j));
  look();
}
function look() {
  updatePrompt();
  eye.rotation.order = "YXZ";
  eye.rotation.set(phi, -theta, 0);
  draw();
}
function can(x, y) {
  if (
    x < 0.63 ||
    x > 67.75 ||
    y < 0.62 ||
    y > 39.26 ||
    (x < 4.3 && (y < 8.83 || y > 31.1))
  )
    return false;
  if ($("fit").checked === false) return true;
  if (
    ((x > 7.18 && x < 30.86) || (x > 36.73 && x < 60.47)) &&
    [7.6, 14.15, 25.8, 32.35].some((t) => Math.abs(y - t) < 1.47)
  )
    return false;
  if (walkClear(x, y) === false) return false;
  if (
    [
      [16, 2.64],
      [31, 2.65],
      [39.7, 2.65],
      [46, 37.4],
      [53, 2.5],
    ].some(
      ([u, v]) => x > u - 0.28 && x < u + 5 && y > v - 0.24 && y < v + 1.25,
    )
  )
    return false;
  return true;
}
function move(time) {
  const dt = Math.min(0.08, (time - prev) / 1000);
  prev = time;
  raf = 0;
  if (
    driving ||
    walking === false ||
    Object.values(pressed).some(Boolean) === false
  )
    return;
  const a =
      (pressed.w || pressed.arrowup ? 1 : 0) -
      (pressed.s || pressed.arrowdown ? 1 : 0),
    b = (pressed.d ? 1 : 0) - (pressed.a ? 1 : 0);
  theta +=
    ((pressed.arrowright ? 1 : 0) - (pressed.arrowleft ? 1 : 0)) * dt * 1.42;
  const d = dt * (pressed.shift ? 7 : 3.6),
    p = eye.position,
    x = p.x + (Math.sin(theta) * a + Math.cos(theta) * b) * d,
    z = p.z + (-Math.cos(theta) * a + Math.sin(theta) * b) * d;
  if (can(x, -p.z)) p.x = x;
  if (can(p.x, -z)) p.z = z;
  look();
  raf = requestAnimationFrame(move);
}
function key(k, v) {
  if (driving) {
    if (v) driverKeys.add(k);
    else driverKeys.delete(k);
    return;
  }
  pressed[k] = v;
  if (raf === 0 && walking) {
    prev = performance.now();
    raf = requestAnimationFrame(move);
  }
}
window.addEventListener("keydown", (e) => {
  if (walking === false || /INPUT|SELECT/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === "escape") view(0);
  else if (
    [
      "w",
      "a",
      "s",
      "d",
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
      "shift",
    ].includes(k)
  ) {
    e.preventDefault();
    key(k, true);
  }
});
window.addEventListener("keyup", (e) => key(e.key.toLowerCase(), false));
window.addEventListener("blur", () => (pressed = {}));
r.domElement.addEventListener("pointerdown", (e) => {
  if (walking && driving === false) {
    drag = [e.clientX, e.clientY];
    r.domElement.setPointerCapture(e.pointerId);
  }
});
r.domElement.addEventListener("pointermove", (e) => {
  if (drag && walking && driving === false) {
    theta -= (e.clientX - drag[0]) * 0.004;
    phi = Math.min(1.4, Math.max(-1.4, phi + (e.clientY - drag[1]) * 0.004));
    drag = [e.clientX, e.clientY];
    look();
  }
});
r.domElement.addEventListener("lostpointercapture", () => (drag = null));
r.domElement.addEventListener(
  "wheel",
  (e) => {
    if (walking) {
      eye.fov = T.MathUtils.clamp(eye.fov + e.deltaY * 0.035, 35, 90);
      eye.updateProjectionMatrix();
      draw();
    }
  },
  { passive: true },
);
document
  .querySelectorAll("#walkbar button")
  .forEach((b, i) => (b.onclick = () => stopAt(i)));
document.querySelectorAll("#pad button").forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    key(b.dataset.key, true);
  };
  b.onlostpointercapture = () => key(b.dataset.key, false);
});
function toggleMode(i) {
  walking = i === 6;
  controls.enabled = walking === false;
  pressed = {};
  eye.fov = 68;
  eye.updateProjectionMatrix();
  document.body.classList.toggle("inside", walking);
  document.querySelector("footer").textContent = walking
    ? "Drag to look around · WASD to walk · Scroll to zoom · Esc to exit"
    : "Drag to orbit · Scroll to zoom · Right-drag to pan";
  for (const l of lamps) l.visible = walking;
  light.intensity = walking ? 0.36 : 2.52;
  if (walking) stopAt(0);
}
$("stock").onclick = () => {
  $("fit").checked = $("fit").checked === false;
  update();
};

function draw() {
  project();
  navDraw();
  r.render(root, walking ? eye : cam);
  renderDimensions(buildActive ? null : selection);
}
function renderScale() {
  const ratio = Math.min(devicePixelRatio, 1.5);
  if (walking === false) return ratio;
  return Math.min(ratio, Math.sqrt(1600000 / (innerWidth * innerHeight)));
}
function size() {
  let a = innerWidth / innerHeight,
    v = settings[selection] || settings[0],
    h = Math.max(v[2] / a, v[3] * (innerWidth < 700 ? 1.5 : 1.13));
  const ratio = renderScale();
  if (Math.abs(r.getPixelRatio() - ratio) > 0.01) r.setPixelRatio(ratio);
  r.setSize(innerWidth, innerHeight);
  Object.assign(cam, {
    left: (-a * h) / 2,
    right: (a * h) / 2,
    top: h / 2,
    bottom: -h / 2,
  });
  cam.updateProjectionMatrix();
  eye.aspect = a;
  eye.updateProjectionMatrix();
  draw();
}
import wallData from "./cut.json";
const fill = new T.Mesh(
  new T.BufferGeometry(),
  new T.MeshBasicMaterial({ color: 0x394853, side: T.DoubleSide }),
);
root.add(fill);
function fillWalls(h, s) {
  let a = [];
  for (const [k, x, X, y, Y, z, Z] of wallData) {
    if ($(k === 2 ? "shell" : "wash").checked === false || x >= s || z >= h)
      continue;
    let u = Math.min(X, s),
      v = Math.min(h, Z);
    if (h < Z)
      a.push(x, h, -y, u, h, -y, u, h, -Y, x, h, -y, u, h, -Y, x, h, -Y);
    if (s < X)
      a.push(s, z, -y, s, v, -y, s, v, -Y, s, z, -y, s, v, -Y, s, z, -Y);
  }
  fill.geometry.dispose();
  fill.geometry = new T.BufferGeometry();
  fill.geometry.setAttribute("position", new T.Float32BufferAttribute(a, 3));
  fill.visible = a.length > 0;
}
function update() {
  if (model == null) return;
  let val = +$("cut").value;
  cut.constant = val >= 69 ? 150 : val;
  let h = +$("level").value;
  heightPlane.constant = h;
  $("height").textContent = h >= 16 ? "Off" : h.toFixed(1) + " m";
  $("metres").textContent = val >= 69 ? "Off" : val.toFixed(1) + " m";
  fillWalls(h, cut.constant);
  ambientShades.visible = $("fit").checked && geoMode === false;
  $("stock").textContent = $("fit").checked ? "Clear floor" : "Show fit-out";
  $("stock").style.display = [1, 4, 5, 7, 8].includes(selection)
    ? "none"
    : "block";

  for (const n of model.children) {
    let k = Number(n.name.substring(0, 2)),
      key =
        k >= 19
          ? "fit"
          : {
              7: "roof",
              8: "truss",
              9: "purl",
              10: "wash",
              11: "wash",
              12: "site",
              15: "props",
            }[k] || "shell";
    n.visible = k === 1 || ($(key).checked && (geoMode === false || k < 19));
  }
  syncActivity();
  if (walking && refreshInterior == null)
    refreshInterior = createInterior(model, root);
  if (refreshInterior) refreshInterior(walking);
  updatePrompt();
  sky();
}
function view(i) {
  if (driving) setDriving(false, false);
  selection = i;
  orient(i);
  mapMode(i);
  toggleMode(i);
  let [target, vec, , , hidden] = settings[i] || settings[0];
  buttons.forEach((b, j) => b.classList.toggle("active", i === j));
  ids.forEach((k) => ($(k).checked = hidden.includes(k) === false));
  $("cut").value = i === 4 ? 5.3 : 69;
  $("level").value = i === 4 ? 1.54 : i === 3 ? 1.9 : 16;
  light.shadow.intensity = [3, 4].includes(i) ? 0.35 : 1;
  controls.target.fromArray(target);
  cam.position
    .copy(controls.target)
    .addScaledVector(
      new T.Vector3().fromArray(vec).normalize(),
      geoMode ? 1480 : 135,
    );
  cam.zoom = 1;
  cam.up.set(0, 1, 0);
  controls.update();
  size();
  update();
}
buttons.forEach((b, i) => (b.onclick = () => view(i)));
$("reset").onclick = () => view(0);
for (const n of document.querySelectorAll(".tools input")) n.oninput = update;
controls.addEventListener("change", draw);
window.onresize = () => {
  size();
  if (buildActive) frameBuild(elapsed);
};
function mapMode() {
  controls.mouseButtons.LEFT = T.MOUSE.ROTATE;
  controls.mouseButtons.RIGHT = T.MOUSE.PAN;
  controls.touches.ONE = T.TOUCH.ROTATE;
  controls.minZoom = geoMode ? 0.71 : 0.25;
  controls.maxZoom = geoMode ? 64 : 100;
  controls.screenSpacePanning = geoMode === false;
}
function navDraw() {
  if (geoMode === false) return;
  $("zslider").value = Math.log2(cam.zoom);
  $("zscale").textContent = Number(cam.zoom.toFixed(1)) + "×";
  $("minipin").style.left =
    clamp(50 + (100 * controls.target.x) / 1030, 0, 100) + "%";
  $("minipin").style.top =
    clamp(50 + (100 * controls.target.z) / 1030, 0, 100) + "%";
  const meter = ((cam.right - cam.left) * 100) / (innerWidth * cam.zoom);
  $("span").textContent =
    (meter > 10 ? meter.toFixed(0) : meter.toFixed(1)) + " m";
}
function zoomTo(z) {
  cam.zoom = clamp(z, controls.minZoom, controls.maxZoom);
  cam.updateProjectionMatrix();
  controls.update();
  draw();
}
function mapFocus(point, factor = 1) {
  const to = point.clone().sub(controls.target);
  cam.position.add(to);
  controls.target.copy(point);
  zoomTo(cam.zoom * factor);
}
function orientNorth() {
  cam.position.copy(controls.target).add(new T.Vector3(0, 1480, 0.002));
  controls.update();
  draw();
}
$("home").onclick = () => view(7);
$("north").onclick = orientNorth;

$("zslider").oninput = (e) => zoomTo(2 ** Number(e.target.value));
$("zplus").onclick = () => zoomTo(cam.zoom * 1.55);
$("zminus").onclick = () => zoomTo(cam.zoom / 1.55);
const mini = $("minibox");
function jump(e) {
  const box = mini.getBoundingClientRect(),
    x = clamp((e.clientX - box.left) / box.width, 0, 1) * 1030 - 515,
    z = clamp((e.clientY - box.top) / box.height, 0, 1) * 1030 - 515;
  mapFocus(
    new T.Vector3(x, 0, z),
    cam.zoom < 2.5 && regional ? 2.5 / cam.zoom : 1,
  );
}
mini.onpointerdown = (e) => {
  mini.setPointerCapture(e.pointerId);
  jump(e);
};
mini.onpointermove = (e) => {
  if (mini.hasPointerCapture(e.pointerId)) jump(e);
};
const ray = new T.Raycaster();
r.domElement.addEventListener("dblclick", (e) => {
  if (geoMode === false) return;
  ray.setFromCamera(
    new T.Vector2(
      (2 * e.clientX) / innerWidth - 1,
      1 - (2 * e.clientY) / innerHeight,
    ),
    cam,
  );
  let h = regionGroup && ray.intersectObject(regionGroup, true)[0]?.point;
  if (h == null)
    h = ray.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), 0),
      new T.Vector3(),
    );
  if (h) mapFocus(h, 2);
});
window.addEventListener("keydown", (e) => {
  if (geoMode === false || /INPUT|SELECT/.test(e.target.tagName)) return;
  if (e.key === "+" || e.key === "=") zoomTo(cam.zoom * 1.31);
  else if (e.key === "-") zoomTo(cam.zoom / 1.31);
  else if (e.key === "Home") view(7);
  else if (e.key.startsWith("Arrow")) {
    const angle = Math.atan2(
      cam.position.x - controls.target.x,
      cam.position.z - controls.target.z,
    );
    const dir = {
      ArrowUp: [0, -1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowDown: [0, 1],
    }[e.key];
    const step =
      ((cam.top - cam.bottom) / cam.zoom) * (e.shiftKey ? 0.21 : 0.047);
    mapFocus(
      controls.target
        .clone()
        .add(
          new T.Vector3(dir[0], 0, dir[1])
            .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
            .multiplyScalar(step),
        ),
    );
  } else return;
  e.preventDefault();
});
import SunCalc from "suncalc";
const hs = root.children.find((n) => n.isHemisphereLight);
const day = $("day"),
  dial = $("clockslide"),
  clock = $("clock"),
  clamp = T.MathUtils.clamp;
const around = new T.Group();
root.add(around);
const nightFill = [],
  emitter = new T.Group();
root.add(emitter);
const streetGlow = new T.Group();
geo.add(streetGlow);
function addStreetLighting() {
  const cols = {};
  regionGroup.traverse((o) => {
    if (
      o.isMesh === undefined ||
      o.material == null ||
      o.name.startsWith("25") === false
    )
      return;
    if ((o.material.name === "Site Ivory") === false) return;
    const pos = o.geometry.getAttribute("position");
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j),
        y = pos.getY(j),
        z = pos.getZ(j);
      const id = Math.round(x / 5) + "," + Math.round(z / 5);
      if (cols[id] == null) cols[id] = new T.Vector4(0, 0, 0, 0);
      const a = cols[id];
      a.x += x;
      a.y += y;
      a.z += z;
      a.w++;
    }
    o.material.emissive.setHex(0xffe4b4);
  });
  let g = new T.PlaneGeometry(17, 17);
  for (const a of Object.values(cols)) {
    const lamp = new T.Mesh(g, around.userData.material);
    lamp.rotation.x = -Math.PI / 2;
    lamp.position.set(a.x / a.w, a.y / a.w - 7.31, a.z / a.w);
    streetGlow.add(lamp);
  }
}

const dayMats = new Map();
let noon, currentTimes;
const timestr = (minutes) =>
  String(Math.floor(minutes / 60)).padStart(2, "0") +
  ":" +
  String(minutes % 60).padStart(2, "0");
function nowIndia() {
  return new Date(Date.now() + 330 * 60000);
}
function solarDate() {
  const time = new Date(day.value + "T12:00:00+05:30");
  if (Number.isFinite(+time) === false) return;
  noon = time;
  currentTimes = SunCalc.getTimes(noon, origin.lat, origin.lon);
  const local = (d) => Math.round((d - noon) / 60000 + 720);
  let u = local(currentTimes.sunrise),
    v = local(currentTimes.sunset);
  $("dawn").textContent = "Sunrise " + timestr(u);
  $("dusk").textContent = "Sunset " + timestr(v);
  $("dawn").onclick = () => {
    dial.value = local(currentTimes.sunrise);
    sky();
  };
  $("dusk").onclick = () => {
    dial.value = local(currentTimes.sunset);
    sky();
  };
  u /= 14.4;
  v /= 14.4;
  dial.style.background =
    "linear-gradient(to right,#263b6c,#546493 " +
    (u - 4) +
    "%,#f1894a " +
    u +
    "%,#f5ce80 " +
    (u + 6) +
    "%,#f9d589 " +
    (v - 6) +
    "%,#ee8542 " +
    v +
    "%,#535487 " +
    (v + 4) +
    "%,#172f55)";
}
day.value = nowIndia().toISOString().slice(0, 10);
solarDate();
function sunlightSetup() {
  model.traverse((o) => {
    if (o.isMesh === undefined) return;
    const m = o.material;
    if (["Glazing", "Tint", "Frost", "Light"].includes(m.name)) {
      dayMats.set(m.name, m);
      if (["Glazing", "Tint", "Frost"].includes(m.name)) {
        o.castShadow = false;
        m.transparent = true;
        m.opacity = 0.72;
        m.depthWrite = false;
        m.side = T.DoubleSide;
      }
    }
  });
  for (const [x, y, z] of [
    [-17, -10, 6.5],
    [-17, 43, 6.5],
    [87, -10, 6.5],
    [86, 45, 6.5],
    [85, 20, 4.2],
    [73, 12, 5],
    [73, 29, 5],
    [13, -3, 5],
    [28, -3, 5],
    [43, -3, 5],
    [58, -3, 5],
  ]) {
    let lamp = new T.PointLight(0xffd39a, 0, 15, 1.72);
    lamp.position.set(x, z, -y);
    emitter.add(lamp);
    nightFill.push(lamp);
  }
  const halo = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(grd),
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    color: 0xffcb91,
  });
  const p = document.createElement("canvas");
  p.width = p.height = 64;
  let c = p.getContext("2d"),
    g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.25, "#fff8");
  g.addColorStop(1, "#fff0");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  halo.map = new T.CanvasTexture(p);
  for (let i = 0; i < 4; i++) {
    let a = [
        [-18, -12],
        [91, -12],
        [88, 47],
        [-18, 45.5],
      ][i],
      b = [
        [91, -12],
        [88, 47],
        [-18, 45.5],
        [-18, -12],
      ][i];
    let count = Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 14);
    for (let k = 1; k < count; k++) {
      const t = k / count,
        x = a[0] + (b[0] - a[0]) * t,
        y = a[1] + (b[1] - a[1]) * t;
      if (i === 1 && y > 11 && y < 29) continue;
      const pool = new T.Mesh(new T.PlaneGeometry(6.1, 6.1), halo);
      pool.rotation.x = -Math.PI * 0.5;
      pool.position.set(x, 0.018, -y);
      around.add(pool);
    }
  }
  around.userData.material = halo;
}
function sky() {
  if (model == null || noon == null) return;
  r.shadowMap.needsUpdate = true;
  const m = +dial.value,
    t = new Date(+noon + (m - 720) * 60000),
    s = SunCalc.getPosition(t, origin.lat, origin.lon);
  const elev = (s.altitude * 180) / Math.PI,
    az = ((s.azimuth * 180) / Math.PI + 540) % 360;
  const dayAmount = T.MathUtils.smoothstep(elev, -7, 8),
    daylight = clamp(Math.sin(s.altitude), 0, 1);
  const lum = T.MathUtils.smoothstep(elev, -0.28, 7),
    warm = T.MathUtils.smoothstep(elev, 0, 32);
  const power = 1 - T.MathUtils.smoothstep(elev, -3, 6);
  const vec = new T.Vector3(
    -Math.sin(s.azimuth) * Math.cos(s.altitude),
    Math.sin(s.altitude),
    Math.cos(s.azimuth) * Math.cos(s.altitude),
  );
  if (geoMode === false)
    vec.applyAxisAngle(new T.Vector3(0, 1, 0), -origin.rot);
  light.target.position.fromArray(geoMode ? [0, 0, 0] : [34, 3, -20]);
  light.position
    .copy(light.target.position)
    .addScaledVector(vec, geoMode ? 1100 : 120);
  light.shadow.camera.far = geoMode ? 2350 : 250;
  light.shadow.camera.updateProjectionMatrix();
  light.intensity = lum * (2.35 + 1.02 * Math.sqrt(daylight));
  light.color.setHex(0xff8834).lerp(new T.Color(0xfff4e0), warm);
  hs.intensity = (walking ? 0.7 : 0.45) + dayAmount * (walking ? 0.62 : 1.28);
  hs.color.setHex(0x829ade).lerp(new T.Color(0xdcedff), dayAmount);
  hs.groundColor.setHex(0x465484).lerp(new T.Color(0xe6dbce), dayAmount);
  ground.material.opacity = 0.17 * dayAmount;
  r.toneMappingExposure = 1.12 + (1 - dayAmount) * 0.29;
  for (const group of [emitter, around]) {
    group.rotation.y = geoMode ? origin.rot : 0;
    group.position.copy(model.position);
  }
  for (const l of nightFill) {
    l.intensity = power * 57;
    l.visible =
      power > 0.01 &&
      regional === false &&
      walking === false &&
      $("site").checked;
  }
  for (const l of lamps) {
    l.visible =
      geoMode === false &&
      (walking || $("roof").checked === false || $("shell").checked === false);
    l.intensity = walking ? 70 + power * 50 : 39 + power * 72;
  }
  streetGlow.visible = power > 0.01;
  around.visible =
    regional === false &&
    $("site").checked &&
    power > 0.01 &&
    walking === false;
  if (around.userData.material) around.userData.material.opacity = 0.34 * power;
  dayMats.forEach((mat, name) => {
    if (name === "Light") {
      mat.emissive.setHex(0xffdfab);
      mat.emissiveIntensity = 0.08 + power * 4 + (walking ? 1 : 0);
    } else {
      mat.emissive.setHex(0xffca89);
      mat.emissiveIntensity = power * (walking ? 0.15 : 1.45);
    }
  });
  if (regionGroup)
    regionGroup.traverse((o) => {
      if (
        o.isMesh &&
        o.name.startsWith("25") &&
        o.material.name === "Site Ivory"
      )
        o.material.emissiveIntensity = power * 4;
      if (o.isMesh && o.material.name === "Site Window") {
        o.material.emissive.setHex(0xffbc75);
        o.material.emissiveIntensity = power * 0.55;
      }
    });
  document.body.classList.toggle("night", dayAmount < 0.43);
  const a = new T.Color(0x10192d).lerp(new T.Color(0xf4f4ef), dayAmount),
    b = new T.Color(0x21304e).lerp(new T.Color(0xd5dfe4), dayAmount);
  if (elev > -7 && elev < 9)
    b.lerp(new T.Color(0xd28065), Math.max(0, 0.61 - 0.074 * Math.abs(elev)));
  document.body.style.background =
    "linear-gradient(160deg,#" +
    a.getHexString() +
    ",#" +
    b.getHexString() +
    ")";
  clock.textContent = timestr(m) + " IST";
  dial.setAttribute("aria-valuetext", clock.textContent);
  $("clockicon").textContent = elev < 0 ? "☾" : "☀";
  $("phase").textContent =
    elev < -6
      ? "Night"
      : elev < 0
        ? t < currentTimes.solarNoon
          ? "Dawn"
          : "Dusk"
        : Math.round(elev) + "° high";
  $("solar").title =
    "Solar azimuth " +
    az.toFixed(1) +
    "° from north · Elevation " +
    elev.toFixed(1) +
    "°";
  draw();
}
day.onchange = () => {
  if (day.value === "") day.value = nowIndia().toISOString().slice(0, 10);
  solarDate();
  sky();
};
let queued = 0;
dial.oninput = () => {
  if (queued === 0)
    queued = requestAnimationFrame(() => {
      queued = 0;
      sky();
    });
};
$("now").onclick = () => {
  const n = nowIndia();
  day.value = n.toISOString().slice(0, 10);
  dial.value = n.getUTCHours() * 60 + n.getUTCMinutes();
  solarDate();
  sky();
};

// Day zero is the undisturbed plot. The right endpoint is the handover milestone.
const stages = [
  [
    0,
    "Survey & site preparation",
    "Set out the footprint, clear the plot and grade the pad.",
  ],
  [7, "Excavation", "Open footing pits along the perimeter grid."],
  [14, "Foundations", "Place reinforcement, pour bases and form pedestals."],
  [
    24,
    "Ground beams & utilities",
    "Tie the foundations, install buried services and backfill.",
  ],
  [
    31,
    "Plinth & floor slab",
    "Compact the fill, lay reinforcement and cast the floor.",
  ],
  [
    40,
    "Columns & ring beams",
    "Raise the perimeter supports and connect the eaves.",
  ],
  [51, "Steel trusses", "Hoist and seat all 13 double-pitched trusses."],
  [
    64,
    "Purlins & bracing",
    "Connect the frames with longitudinal roof members.",
  ],
  [
    70,
    "Walls & gables",
    "Build the enclosure around door and window openings.",
  ],
  [
    78,
    "Roof & cladding",
    "Fix roof sheets, ridge cap, gutters and façade panels.",
  ],
  [
    87,
    "Doors, windows & services",
    "Install shutters, glazing, electrics and plumbing.",
  ],
  [
    95,
    "Interior fit-out",
    "Cutaway view of lighting, washrooms, aisle markings and racks.",
  ],
  [
    105,
    "Paving & boundary",
    "Pour the yard, fit drains and complete the compound wall.",
  ],
  [
    114,
    "Commissioning & handover",
    "Fit the gate, mark the bays, test services and stage stock.",
  ],
];
const phaseAt = (d) => stages.findLastIndex((a) => a[0] <= d);
const endDay = (i) => stages[i + 1]?.[0] ?? 120;
const progress = (d, a, b) => clamp((d - a) / (b - a), 0, 1);
const ease = (d, a, b) => T.MathUtils.smoothstep(d, a, b);
const plotL = 68.4158,
  plotW = 39.9077;
let buildActive = false,
  playing = false,
  follow = true,
  elapsed = 0,
  frameId = 0,
  startTick = 0,
  previousView,
  buildScene;
const worksite = new T.Group(),
  steps = [],
  layers = [],
  originals = [],
  trusses = [];
const timespan = 127; // final seven ticks hold the completed building
const piece = (parent, g, m, x, y, z) => {
  let mesh = new T.Mesh(g, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};
const cube = new T.BoxGeometry(),
  axisY = new T.Vector3(0, 1, 0),
  steelMat = new T.MeshStandardMaterial({ roughness: 0.68 });
const palette = {
  yellow: 0xf3a023,
  dark: 0x263238,
  glass: 0x375d69,
  metal: 0x62767e,
  tyre: 0x202427,
  cement: 0xbebcb0,
  oxide: 0x954729,
  ivory: 0xe7e2d2,
};
function groupIn(p) {
  const g = new T.Group();
  p.add(g);
  return g;
}
function boxes(parent, items) {
  const m = new T.InstancedMesh(cube, steelMat, items.length),
    o = new T.Object3D();
  items.forEach(([x, y, z, w, h, b, col, angle = 0, tilt = 0], i) => {
    o.position.set(x, y, z);
    o.scale.set(w, h, b);
    o.rotation.set(tilt, 0, angle);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, new T.Color(col));
  });
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function strut(p, color, w, h = w) {
  const m = piece(p, cube, new T.MeshStandardMaterial({ color }), 0, 0, 0);
  return (a, b) => {
    const v = new T.Vector3().subVectors(b, a);
    m.position.lerpVectors(a, b, 0.5);
    m.scale.set(w, v.length(), h);
    m.quaternion.setFromUnitVectors(axisY, v.normalize());
  };
}
function pop(g, d, a, b) {
  g.visible = d > a;
  if (g.visible) g.scale.y = Math.max(0.002, ease(d, a, b));
}
function machinery() {
  const {
    yellow: Y,
    dark: D,
    glass: G,
    metal: M,
    tyre: K,
    cement: C,
    ivory: W,
  } = palette;
  const excavator = groupIn(worksite),
    house = groupIn(excavator);
  let pieces = [];
  for (const s of [-1, 1]) {
    pieces.push([0, 0.49, s * 1.12, 4.6, 1.05, 0.71, D]);
    for (let j = -7; j <= 7; j++)
      pieces.push([j * 0.306, 0.52, s * 1.12, 0.13, 1.09, 0.77, K]);
  }
  boxes(excavator, pieces);
  boxes(house, [
    [0, 1.27, 0, 4.5, 0.48, 3, D],
    [-1.24, 1.99, 0, 2.3, 1.16, 3, Y],
    [0.94, 1.76, -0.88, 1.99, 0.66, 1.33, Y],
    [0.94, 2.86, -0.88, 1.85, 1.57, 1.25, G],
    [0.94, 3.68, -0.88, 2.06, 0.15, 1.39, Y],
    [-1.65, 2.61, 0.4, 1.12, 0.18, 1.28, D],
    [-1.9, 2.95, -0.74, 0.13, 0.99, 0.13, M],
    [0.47, 1.99, 0.48, 1.54, 1.09, 1.55, Y],
  ]);
  const boom = strut(house, Y, 0.67, 0.62),
    stick = strut(house, Y, 0.48, 0.48),
    ram = strut(house, M, 0.19),
    bucket = groupIn(house);
  boxes(bucket, [
    [0, 0, 0, 1.24, 0.25, 1.65, D],
    [0.5, 0.5, 0, 0.25, 1, 1.65, D],
    [0, 0.42, 0.72, 1.22, 0.8, 0.13, M],
    [0, 0.42, -0.72, 1.22, 0.8, 0.13, M],
  ]);
  const crane = groupIn(worksite);
  pieces = [
    [0, 1.34, 0, 10.8, 0.73, 2.74, D],
    [0, 1.88, 0, 10.7, 0.5, 2.85, Y],
    [-4.02, 2.8, 0, 2.15, 1.46, 2.6, G],
    [-4.02, 3.59, 0, 2.23, 0.16, 2.71, W],
    [0.55, 2.48, 0.22, 4, 0.81, 3.46, D],
    [0.85, 3.25, -0.79, 3.82, 0.96, 1.6, Y],
    [1.99, 3.44, 1.02, 1.62, 1.47, 1.31, G],
    [2, 4.2, 1.02, 1.76, 0.14, 1.42, Y],
  ];
  for (const s of [-1, 1]) {
    pieces.push([3.35 * s, 1.52, 0, 0.52, 0.5, 6.1, M]);
    for (const side of [-1, 1])
      pieces.push(
        [3.35 * s, 0.84, side * 2.92, 0.38, 1.65, 0.38, Y],
        [3.35 * s, 0.12, side * 2.92, 0.91, 0.24, 0.91, D],
      );
    for (const x of [-3.93, -2.43, 1.15, 2.65, 4.15]) {
      for (const [radius, col, off] of [
        [0.77, K, 1.27],
        [0.37, M, 1.6],
      ]) {
        const tire = piece(
          crane,
          new T.CylinderGeometry(radius, radius, 0.5, 16),
          new T.MeshStandardMaterial({ color: col }),
          x,
          0.79,
          s * off,
        );
        tire.rotation.x = Math.PI / 2;
      }
    }
  }
  boxes(crane, pieces);
  const reach = strut(crane, Y, 0.86),
    tip = strut(crane, M, 0.54),
    line = strut(crane, K, 0.08),
    sling = [strut(crane, D, 0.076), strut(crane, D, 0.076)];
  const hook = boxes(crane, [
    [0, 0, 0, 0.55, 0.85, 0.48, Y],
    [0, -0.47, 0, 0.33, 0.23, 0.33, D],
  ]);
  steps.push((d) => {
    excavator.visible = d > 2 && d < 14.25;
    if (excavator.visible) {
      const q = ease(d, 3, 14.25),
        t = Math.sin(d * 3);
      excavator.position.set(1 + q * 66, -0.04, 6);
      house.rotation.y = 1.1 + 0.57 * Math.sin(d * 2.4);
      const a = new T.Vector3(0.63, 2.13, 0.5),
        b = new T.Vector3(4.4, 4.96 + t * 1.14, 0.5),
        c = new T.Vector3(6.7 + t, 1.51 + t * 1.26, 0.5);
      boom(a, b);
      stick(b, c);
      ram(
        new T.Vector3(1.85, 1.53, 0.5),
        b.clone().add(new T.Vector3(0.12, -0.62, 0)),
      );
      bucket.position.copy(c);
      bucket.rotation.z = 0.55 * t;
    }
    crane.visible = d >= 50 && d < 66;
    if (crane.visible) {
      const q = clamp(d - 51, 0, 12.9999),
        i = Math.floor(q),
        f = q - i;
      const x = 0.44 + ((plotL - 0.88) * (i + ease(f, 0.78, 1))) / 12;
      crane.position.set(Math.min(x, plotL - 0.44), -0.04, 9.08);
      const a = new T.Vector3(0, 3, -0.4),
        b = new T.Vector3(0, 36.7, -29.04);
      const elbow = a.clone().lerp(b, 0.63);
      reach(a, elbow);
      tip(elbow, b);
      const y = 19.2 + (d < 51 ? 3 : lift(f)),
        h = new T.Vector3(0, y, -29.04);
      hook.position.copy(h);
      line(b, h);
      for (let k = 0; k < 2; k++)
        sling[k](h, new T.Vector3(0, y - 4.98, -29.04 + (k ? 1 : -1) * 8));
      crane.children
        .slice(-3, -1)
        .forEach((m) => (m.visible = d >= 51 && d < 64 && f < 0.78));
    }
  });
}
const lift = (f) => 3.6 * (1 - ease(f, 0.04, 0.74));
function groundwork() {
  const L = plotL,
    W = plotW,
    { yellow: Y, cement: C, metal: M, oxide: R, ivory: I, dark: D } = palette;
  // Sampled earth, tyre tracks and aggregate across the retained plot.
  let c = document.createElement("canvas");
  c.width = 1536;
  c.height = 832;
  let g = c.getContext("2d"),
    seed = 159;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  g.fillStyle = "#997456";
  g.fillRect(0, 0, c.width, c.height);
  for (const [n, radius] of [
    [950, 114],
    [8000, 16],
    [185000, 2.4],
  ]) {
    for (let i = 0; i < n; i++) {
      const x = rand() * c.width,
        y = rand() * c.height,
        r = rand() * radius;
      g.fillStyle = [
        "#f9de9e24",
        "#73432926",
        "#3722111d",
        "#d3a57f33",
        "#79594724",
      ][i % 5];
      g.beginPath();
      g.ellipse(x, y, r, r * 0.62, 0.24, 0, Math.PI * 2);
      g.fill();
    }
  }
  for (let i = 0; i < 11; i++) {
    g.save();
    g.translate(rand() * 1510, rand() * 820);
    g.rotate(rand() * 0.8 - 0.4);
    g.strokeStyle = "#37200c32";
    g.lineWidth = 8;
    g.setLineDash([2, 3]);
    for (const y of [-15, 15]) {
      g.beginPath();
      g.moveTo(-325, y);
      g.lineTo(325, y);
      g.stroke();
    }
    g.restore();
  }
  const tx = new T.CanvasTexture(c);
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = 4;
  const pad = [
    [-18.6259, 12.1541],
    [91.8645, 12.3176],
    [88.5983, -47.4986],
    [-18.4863, -45.5983],
  ];
  const floor = new T.BufferGeometry();
  floor.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      pad.flatMap(([x, z]) => [x, -0.055, z]),
      3,
    ),
  );
  floor.setAttribute(
    "uv",
    new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2),
  );
  floor.setIndex([0, 1, 2, 0, 2, 3]);
  floor.computeVertexNormals();
  const soil = piece(
    worksite,
    floor,
    new T.MeshStandardMaterial({ map: tx }),
    0,
    0,
    0,
  );
  let stakes = [],
    strings = [],
    beams = [],
    bars = [],
    poles = [],
    banks = [],
    tubes = [];
  for (const z of [0.9, -W - 0.9])
    strings.push([L / 2, 0.29, z, L + 2, 0.041, 0.041, I]);
  for (const x of [-0.9, L + 0.9])
    strings.push([x, 0.29, -W / 2, 0.041, 0.041, W + 2, I]);
  const pos = [
    0.44,
    6.07,
    9.46,
    17.32,
    22.94,
    29.6,
    33.03,
    39.83,
    45.46,
    52.38,
    56,
    62.35,
    L - 0.44,
  ];
  for (const z of [-0.19, -W + 0.19]) {
    beams.push([L / 2, 0.24, z, L, 0.52, 0.58, C]);
    for (const [i, x] of pos.entries()) {
      stakes.push(
        [x, 0.46, z + (z < -10 ? -1.9 : 1.9), 0.11, 1.06, 0.11, Y],
        [x, 0.97, z + (z < -10 ? -1.9 : 1.9), 0.33, 0.24, 0.18, 0xe44812],
      );
      const pit = groupIn(worksite);
      pit.position.set(x, -0.015, z);
      boxes(pit, [
        [0, 0, 0, 3.59, 0.02, 3.55, 0x63432e],
        [0, 0.018, 0, 2.99, 0.025, 3.06, 0x382924],
      ]);
      let cage = groupIn(pit),
        foot = groupIn(pit),
        pillar = groupIn(worksite);
      const rods = [];
      for (let j = -4; j <= 4; j++) {
        rods.push(
          [j * 0.28, 0.13, 0, 0.052, 0.06, 2.62, R],
          [0, 0.17, j * 0.28, 2.62, 0.05, 0.052, R],
        );
      }
      for (let a of [-1, 1])
        for (let b of [-1, 1])
          rods.push([a * 0.23, 0.58, b * 0.23, 0.052, 1.12, 0.052, R]);
      boxes(cage, rods);
      boxes(foot, [
        [0, 0.22, 0, 2.74, 0.36, 2.74, C],
        [0, 0.48, 0, 0.88, 0.36, 0.88, 0xa9a699],
      ]);
      pillar.position.set(x, 0.59, z);
      boxes(pillar, [
        [0, 5.58, 0, 0.54, 11.16, 0.42, 0xb4b5ae],
        [0, 0.24, 0, 0.69, 0.48, 0.65, M],
        [0, 11.09, 0, 0.75, 0.23, 0.68, M],
      ]);
      steps.push((d) => {
        const shift = i * 0.39;
        pit.visible = d >= 7 + shift && d < 30;
        pit.scale.setScalar(0.06 + 0.94 * ease(d, 7 + shift, 8.8 + shift));
        pop(cage, d, 14 + shift, 15.1 + shift);
        pop(foot, d, 17 + shift, 19.8 + shift);
        if (d > 24) pit.position.y = -0.015 - 0.9 * ease(d, 24, 30);
        else pit.position.y = -0.015;
        pop(pillar, d, 40 + i * 0.52, 42.6 + i * 0.52);
        if (d >= 78) pillar.visible = false;
      });
    }
  }
  for (const x of [0.25, L - 0.25])
    beams.push([x, 0.24, -W / 2, 0.55, 0.52, W, C]);
  for (const z of [-3.3, -W + 3.3])
    tubes.push(
      [38, 0.18, z, 70, 0.29, 0.29, 0x48798c],
      [3.6, 0.18, z, 1, 0.34, 0.78, D],
      [73, 0.13, z, 1, 0.4, 1, D],
    );
  for (let j = 0; j < 88; j++)
    bars.push([0.46 + j * 0.775, 0.553, -W / 2, 0.038, 0.038, W - 0.46, R]);
  for (let j = 0; j < 51; j++)
    bars.push([L / 2, 0.553, -0.48 - j * 0.775, L - 0.5, 0.035, 0.035, R]);
  for (const z of [-0.19, -W + 0.19])
    poles.push([L / 2, 11.68, z, L, 0.55, 0.44, M]);
  for (const x of [0.19, L - 0.19])
    poles.push([x, 11.68, -W / 2, 0.43, 0.55, W, M]);
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 5; k++)
      banks.push([77 + j * 0.59, 0.19 + k * 0.33, -9, 0.47, 0.3, 13, M]);
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 4; k++)
      banks.push([-8, 0.19 + k * 0.35, -j * 9, 0.94, 0.31, 7.4, 0xb88554]);
  const pins = boxes(worksite, stakes.concat(strings)),
    grade = boxes(worksite, beams),
    water = boxes(worksite, tubes),
    mesh = boxes(worksite, bars),
    ring = boxes(worksite, poles),
    stock = boxes(worksite, banks);
  const sand = boxes(worksite, [
    [L / 2, 0.212, -W / 2, L - 0.71, 0.5, W - 0.71, 0xc69660],
  ]);
  const ties = [];
  for (const x of [3.25, 65.15])
    for (const z of [-0.2, -W + 0.2])
      for (const dir of [-1, 1])
        ties.push([x, 6.1, z, 12.33, 0.12, 0.11, 0x745339, dir * 1.102]);
  const braces = boxes(worksite, ties);
  steps.push((d) => {
    braces.visible = d >= 50 && d < 76;
  });
  const deck = boxes(worksite, [
    [L / 2, -0.039, -W / 2, L + 1, 0.024, W + 1, 0xb89773],
  ]);
  steps.push((d) => {
    soil.visible = d < 111;
    deck.visible = d > 2 && d < 31;
    deck.scale.x = Math.max(0.001, ease(d, 2, 7));
    deck.position.x = -0.5 * (1 - deck.scale.x);
    pins.visible = d > 1.3 && d < 31;
    stock.visible = d > 12 && d < 80;
    pop(grade, d, 24, 27);
    grade.visible &&= d < 33;
    pop(water, d, 26, 28);
    water.visible &&= d < 32;
    pop(sand, d, 28.5, 31);
    sand.visible &&= d < 35;
    mesh.visible = d > 33 && d < 40;
    mesh.scale.x = Math.max(0.001, ease(d, 33, 35.7));
    pop(ring, d, 48.3, 51);
    ring.position.y = 11.41 * (1 - ring.scale.y);
    ring.visible &&= d < 78;
  });
}
function planLayers() {
  groundwork();
  machinery();
  root.add(worksite);
  const L = plotL;
  // Two clipping planes per staged mesh match the main viewer's section material layout.
  function schedule(
    o,
    a,
    b,
    axis = "x",
    lo = -0.33,
    hi = L + 0.33,
    section = 0,
  ) {
    const src = o.material,
      m = src.clone(),
      sweep = new T.Plane(
        new T.Vector3(
          axis === "x" ? -1 : 0,
          axis === "y" ? -1 : 0,
          axis === "z" ? 1 : 0,
        ),
        150,
      ),
      cap = new T.Plane(new T.Vector3(0, -1, 0), 16);
    m.onBeforeCompile = src.onBeforeCompile;
    m.customProgramCacheKey = src.customProgramCacheKey;
    m.clippingPlanes = [sweep, cap];
    m.clipShadows = true;
    originals.push([o, src, m]);
    layers.push((d, cutaway) => {
      const p = progress(d, a, b);
      o.visible = p > 0 && (section === 0 || section === 2 || cutaway < 1);
      sweep.constant = p >= 1 ? 150 : lo + (hi - lo) * p;
      cap.constant =
        section === 1
          ? 16 - cutaway * 5.1
          : section === 2
            ? 16 - cutaway * 12.7
            : 16;
    });
  }
  for (const n of model.children) {
    const k = Number(n.name.substring(0, 2)),
      name = n.name;
    const gable = name.match(/Gable_?(\d+)/i),
      rs = name.match(/RS_?(\d+)/i);
    if (k === 8 && gable) {
      const index = Number(gable[1]) - 1;
      const rest = n.position.y;
      trusses.push([n, rest]);
      n.traverse((o) => {
        if (o.isMesh) {
          const m = o.material.clone();
          m.clippingPlanes = [cut, new T.Plane(new T.Vector3(0, -1, 0), 30)];
          originals.push([o, o.material, m]);
        }
      });
      layers.push((d, c) => {
        let f = d - 51 - index;
        n.visible = f >= 0 && c < 0.65;
        n.position.y = rest + lift(f);
      });
      continue;
    }
    n.traverse((o) => {
      if (o.isMesh === undefined) return;
      const mat = o.material.name;
      const x = (a, b, sec = 0) => schedule(o, a, b, "x", -0.65, L + 0.65, sec);
      const y = (a, b, lo, hi, sec = 0) => schedule(o, a, b, "y", lo, hi, sec);
      const yard = (a, b) => schedule(o, a, b, "x", -19, 93);
      switch (k) {
        case 1:
          mat === "Plinth" ? x(31, 34.5) : x(35.4, 40);
          break;
        case 2:
          y(70, 78, 0.58, 15.8, 2);
          break;
        case 3: {
          const a = 87 + (Number(rs?.[1] || 1) - 1) * 0.48;
          y(a, a + 1.1, 0.41, 3.45, 2);
          break;
        }
        case 4:
          x(86, 90);
          break;
        case 5:
          y(88, 94, 1.2, 7.65, 2);
          break;
        case 6:
          x(83, 87, 2);
          break;
        case 7:
          x(78, 86.5, 1);
          break;
        case 8:
          x(92, 96);
          break;
        case 9:
          schedule(o, 64, 70, "z", -0.1, 40.1, 1);
          break;
        case 10:
          y(91, 97, 0.59, 3.5);
          break;
        case 11:
          y(96, 98, 0.59, 3.5);
          break;
        case 12:
          if (name.includes("Frontage")) break;
          if (name.includes("Compound")) yard(107, 114);
          else if (name.includes("sliding")) y(114, 116, -0.16, 3.8);
          else if (name.includes("Perimeter")) yard(110, 115);
          else if (name.includes("Parking")) yard(115, 118);
          else if (name.includes("covers")) yard(111, 114);
          else yard(105, 111);
          break;
        case 13:
          x(name.includes("conduit") ? 89 : 92, 95, 2);
          break;
        case 14:
          x(79, 87, 2);
          break;
        case 15:
          x(116, 119);
          break;
        case 19:
          x(97, 102);
          break;
        case 20:
          x(101, 104);
          break;
        case 21:
          x(95, 98);
          break;
        case 22:
          x(102, 104);
          break;
        case 23:
          x(101, 104);
          break;
      }
    });
  }
  buildScene = true;
}
// Days, horizontal angle, elevation, projected width and height, then camera target.
const shots = [
  [0, 36, 39, 149, 100, 44, 0, -17],
  [13, 26, 45, 110, 79, 34, 0, -17],
  [28, 12, 48, 92, 65, 34, 0, -18],
  [41, 22, 32, 99, 69, 34, 2, -18],
  [55, 36, 28, 124, 94, 34, 10, -17],
  [70, 48, 36, 120, 91, 34, 8, -18],
  [84, 55, 31, 116, 79, 35, 6, -18],
  [92, 42, 26, 107, 70, 36, 5, -18],
  [97, 18, 55, 99, 78, 34, 4, -19],
  [103, 10, 61, 95, 74, 34, 4, -19],
  [111, 26, 39, 142, 91, 42, 3, -17],
  [120, 39, 29, 147, 91, 43, 4, -17],
  [127, 42, 28, 146, 90, 43, 4, -17],
];
function cameraPath(d) {
  let j = Math.max(0, shots.findIndex((s) => s[0] >= d) - 1);
  const a = shots[j],
    b = shots[j + 1],
    f = progress(d, a[0], b[0]),
    t = f * f * (3 - 2 * f),
    p = shots[Math.max(j - 1, 0)],
    q = shots[Math.min(j + 2, shots.length - 1)];
  const [, az, el, w, h, x, y, z] = a.map(
    (n, i) =>
      n +
      (b[i] - n) * t +
      (b[0] - a[0]) *
        f *
        (1 - f) *
        (((1 - f) * (b[i] - p[i])) / (b[0] - p[0]) -
          (f * (q[i] - n)) / (q[0] - a[0])),
  );
  const alpha = (az * Math.PI) / 180,
    beta = (el * Math.PI) / 180;
  controls.target.set(x, y, z);
  cam.position
    .set(
      Math.sin(alpha) * Math.cos(beta),
      Math.sin(beta),
      Math.cos(alpha) * Math.cos(beta),
    )
    .multiplyScalar(153)
    .add(controls.target);
  cam.zoom =
    (cam.top - cam.bottom) / Math.max(h, (w * innerHeight) / innerWidth);
  cam.updateProjectionMatrix();
  cam.lookAt(controls.target);
  cam.updateMatrixWorld();
}
const stageInputs = [],
  rows = [],
  months = Array.from(document.querySelectorAll("#months button"));
const currency = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
function budgetAt(d) {
  let total = 0,
    toDate = 0,
    count = 0;
  stageInputs.forEach((input, i) => {
    const value = Math.max(0, input.valueAsNumber || 0);
    if (input.valueAsNumber >= 0) count++;
    total += value;
    toDate += value * progress(d, stages[i][0], endDay(i));
  });
  $("budget").textContent = count ? currency(total) : "Unpriced";
  $("todate").textContent = count ? currency(toDate) : "Unpriced";
  $("costnote").textContent = count
    ? count +
      " of " +
      stages.length +
      " stages priced. Unpriced work is excluded."
    : "No budgets entered.";
  $("costlive").hidden = count === 0;
  $("costlive").textContent =
    "Planned " +
    currency(toDate) +
    " / " +
    currency(total) +
    (count < stages.length ? " · Partial budget" : "");
}
stages.forEach(([start, title], i) => {
  const row = document.createElement("div"),
    b = document.createElement("button"),
    input = document.createElement("input");
  b.innerHTML = "<span>" + (start + 1) + "–" + endDay(i) + "</span>" + title;
  b.onclick = () => {
    seekBuild(start);
    showPlan(false);
  };
  input.type = "number";
  input.min = "0";
  input.placeholder = "₹";
  input.step = "any";
  input.setAttribute("aria-label", title + " budget in rupees");
  input.oninput = () => budgetAt(Math.min(elapsed, 120));
  input.onchange = () => {
    if (input.valueAsNumber < 0) input.value = "";
    budgetAt(Math.min(elapsed, 120));
  };
  row.append(b, input);
  $("costlines").append(row);
  stageInputs.push(input);
  rows.push(row);
});
function frameBuild(time) {
  elapsed = clamp(time, 0, timespan);
  const d = Math.min(elapsed, 120),
    i = phaseAt(d),
    s = stages[i],
    month = Math.min(4, Math.floor(d / 30) + 1),
    cutaway = ease(d, 93, 96) * (1 - ease(d, 104, 107));
  steps.forEach((fn) => fn(d));
  layers.forEach((fn) => fn(d, cutaway));
  ambientShades.visible = d >= 104;
  $("buildMeta").textContent =
    "MONTH " +
    month +
    " / 4   ·   STAGE " +
    String(i + 1).padStart(2, "0") +
    " / " +
    stages.length;
  $("buildDay").textContent = String(
    d === 0 ? 0 : Math.min(120, Math.floor(d) + 1),
  ).padStart(2, "0");
  $("buildTitle").textContent =
    d >= 120 ? "Warehouse complete" : d < 1.3 ? "Bare site" : s[1];
  $("buildDetail").textContent =
    d >= 120 ? "Four months · Ready for handover" : s[2];
  $("playhead").value = d;
  $("playhead").style.setProperty("--done", d / 1.2 + "%");
  $("playhead").setAttribute(
    "aria-valuetext",
    "Day " + Math.floor(d) + ", " + $("buildTitle").textContent,
  );
  months.forEach((b, j) =>
    b.classList.toggle("current", j === Math.floor(d / 30)),
  );
  rows.forEach((b, j) => b.classList.toggle("current", i === j));
  budgetAt(d);
  if (follow) cameraPath(elapsed);
  r.shadowMap.needsUpdate = true;
  draw();
}
function icons() {
  const text = playing
    ? "Pause construction"
    : elapsed >= 120
      ? "Replay construction"
      : "Play construction";
  for (const btn of [$("run"), $("miniPlay")]) {
    btn.title = text + " (Space)";
    btn.setAttribute("aria-label", text);
    btn.innerHTML =
      '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="' +
      (playing ? "M4 3h4v14H4zM12 3h4v14h-4z" : "M5 2L18 10 5 18Z") +
      '"/></svg>';
  }
}
function stopBuild() {
  playing = false;
  cancelAnimationFrame(frameId);
  icons();
}
function seekBuild(d) {
  stopBuild();
  frameBuild(d);
  icons();
}
function tick(t) {
  if (playing === false) return;
  if (startTick === 0) startTick = t;
  const dt = Math.max(0, t - startTick);
  startTick = t;
  frameBuild(elapsed + (dt * timespan) / (1000 * +$("duration").value));
  if (elapsed >= timespan) stopBuild();
  else frameId = requestAnimationFrame(tick);
}
function playBuild() {
  if (playing) return stopBuild();
  if (elapsed >= 120) frameBuild(0);
  showPlan(false);
  playing = true;
  icons();
  startTick = 0;
  frameId = requestAnimationFrame(tick);
}
function showPlan(v) {
  if (v) stopBuild();
  $("costs").classList.toggle("shown", v);
  $("openCosts").setAttribute("aria-expanded", v);
  if (v)
    rows[phaseAt(Math.min(120, elapsed))].scrollIntoView({ block: "nearest" });
}
function setFollow(v) {
  follow = v;
  $("follow").setAttribute("aria-pressed", v);
  $("follow").textContent = v ? "Auto camera" : "Free orbit";
}
function compact(v) {
  document.body.classList.toggle("clean", v);
  const b = $("cleanView");
  b.title = (v ? "Restore" : "Minimize") + " controls (H)";
  b.setAttribute("aria-label", b.title);
  b.setAttribute("aria-pressed", v);
}
function openBuild() {
  if (model == null || buildActive) return;
  if (driving) setDriving(false);
  previousView = {
    index: selection,
    pos: cam.position.clone(),
    target: controls.target.clone(),
    zoom: cam.zoom,
    time: dial.value,
    toggles: ids
      .concat(["fit", "extent", "veg", "labels"])
      .map((k) => [k, $(k).checked]),
    h: $("level").value,
    s: $("cut").value,
    walk: [eye.position.clone(), theta, phi, eye.fov],
  };
  for (const elem of document.querySelectorAll("details")) elem.open = false;
  buildActive = true;
  document.body.classList.add("building");
  dial.value = 620;
  view(0);
  if (buildScene == null) planLayers();
  for (const [o, src, m] of originals) o.material = m;
  worksite.visible = true;
  setFollow(true);
  frameBuild(0);
  playBuild();
}
function closeBuild() {
  if (buildActive === false) return;
  stopBuild();
  showPlan(false);
  compact(false);
  document.body.classList.remove("building");
  buildActive = false;
  worksite.visible = false;
  for (const [o, src] of originals) {
    o.visible = true;
    o.material = src;
  }
  for (const [n, rest] of trusses) {
    n.visible = true;
    n.position.y = rest;
  }
  const v = previousView;
  dial.value = v.time;
  view(v.index);
  for (const [k, state] of v.toggles) $(k).checked = state;
  $("level").value = v.h;
  $("cut").value = v.s;
  circle.visible = $("extent").checked;
  treeGroup.visible = $("veg").checked;
  cam.zoom = v.zoom;
  cam.updateProjectionMatrix();
  cam.position.copy(v.pos);
  controls.target.copy(v.target);
  controls.update();
  if (walking) {
    eye.position.copy(v.walk[0]);
    theta = v.walk[1];
    phi = v.walk[2];
    eye.fov = v.walk[3];
    eye.updateProjectionMatrix();
    look();
  }
  update();
}
$("buildLaunch").onclick = openBuild;
$("closeBuild").onclick = closeBuild;
$("cleanView").onclick = () =>
  compact(document.body.classList.contains("clean") === false);
$("miniPlay").onclick = $("run").onclick = playBuild;
$("playhead").onpointerdown = stopBuild;
$("playhead").oninput = (e) => seekBuild(+e.target.value);
$("rewind").onclick = () => seekBuild(0);
$("openCosts").onclick = () =>
  showPlan($("costs").classList.contains("shown") === false);
$("closeCosts").onclick = () => showPlan(false);
$("follow").onclick = () => {
  setFollow(follow === false);
  frameBuild(elapsed);
};
months.forEach((btn, i) => (btn.onclick = () => seekBuild(i * 30)));
controls.addEventListener("start", () => {
  if (buildActive) setFollow(false);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && playing) stopBuild();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && buildActive) {
    e.stopPropagation();
    e.preventDefault();
    if ($("costs").classList.contains("shown")) showPlan(false);
    else closeBuild();
    return;
  }
  if (
    /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) &&
    (e.target.type === "range") === false
  )
    return;
  if (e.key.toLowerCase() === "h")
    compact(document.body.classList.contains("clean") === false);
  if (buildActive && e.code === "Space" && e.repeat === false) {
    e.preventDefault();
    playBuild();
  }
});
// The same renderer can sample exact animation times for the offline movie.
if (location.hash === "#render")
  window.sampleBuild = (t) => {
    if (buildActive === false) {
      openBuild();
      stopBuild();
    }
    frameBuild(t);
    return [
      $("buildTitle").textContent,
      $("buildDetail").textContent,
      $("buildMeta").textContent,
      trusses.length,
    ];
  };

setupDock($);
const renderDimensions = setupDimensions(cam, plotL, plotW);
let refreshInterior;
let driving = false;
let nearTruck = false;
function withinReach() {
  if (activity.visible === false || walking === false) return false;
  return flatDistance(eye.position, truck.position) <= 2.5;
}
function updatePrompt() {
  const show = driving === false && withinReach();
  if (nearTruck === show) return;
  nearTruck = show;
  document.body.classList.toggle("nearTruck", show);
}
let activityFrame = 0;
let previousDriveTime = 0;
let liftHeight = 0;
let liftGoal = 0;
let carrying = false;
let deliveries = 0;
let speed = 0;
let steering = 0;
let heading = 0;
let cab = false;
let delivered = false;
let truckReady = false;
let pedestrianTime = 0;

let recentBlock = 0;
const activity = groupIn(root);
activity.visible = false;
const truck = groupIn(activity);
const carriage = groupIn(truck);
const freight = groupIn(activity);
const helpers = groupIn(activity);
const removedParts = [];
const wheels = [];
const workers = [];
const driverKeys = new Set();
const V = T.Vector3;
const dropPoint = new V(33.8, 0, -18.73);
const forkliftShadow = piece(
  activity,
  new T.PlaneGeometry(4, 2.1),
  shadow,
  0,
  0.618,
  0,
);
forkliftShadow.rotation.x = -Math.PI / 2;
forkliftShadow.castShadow = false;
const parkedShadow = ambientShades.children[64];
const staffPositions = [
  [58.3, 16.36],
  [49.6, 23.22],
];
const obstacles = [
  [0, 4.35, 0, 8.9],
  [0, 4.35, 31, 40],
  [30.86, 34.78, 33.8, 35.2],
];
for (const x of [7.4, 37])
  for (const y of [7.6, 14.15, 25.8, 32.35])
    obstacles.push([x, x + 22.85 + 0.4, y - 1.23, y + 1.23]);
for (const [x, y] of [
  [16, 2.64],
  [31, 2.65],
  [39.7, 2.65],
  [46, 37.4],
  [53, 2.5],
])
  obstacles.push([x - 0.1, x + 4.82, y - 0.12, y + 1]);
for (const [x, y] of [
  [64, 7],
  [64, 8.18],
  [64, 12.96],
  [65.4, 12.96],
  [65.4, 14.1],
  [65, 27],
  [14, 18.4],
  [21.55, 2.8],
  [49.9, 3.25],
])
  obstacles.push([x - 0.61, x + 0.61, y - 0.46, y + 0.46]);
for (const [x, y] of [
  [62, 15.18],
  [47.7, 3.74],
  [31.37, 24.34],
  [14.74, 37.86],
])
  obstacles.push([x - 1.29, x + 0.56, y - 0.36, y + 0.36]);
function blocked(x, y, radius) {
  if (
    x < 0.3 + radius ||
    x > 68.1 - radius ||
    y < 0.3 + radius ||
    y > 39.56 - radius
  )
    return true;
  for (const [a, b, c, d] of obstacles) {
    if ((x - clamp(x, a, b)) ** 2 + (y - clamp(y, c, d)) ** 2 < radius * radius)
      return true;
  }
  return staffPositions.some(
    ([a, b]) => Math.hypot(x - a, y - b) < radius + 0.53,
  );
}
function walkClear(x, y) {
  const dx = x - truck.position.x,
    dz = -y - truck.position.z;
  const u = dx * Math.cos(heading) - dz * Math.sin(heading),
    v = dx * Math.sin(heading) + dz * Math.cos(heading);
  if (u > -2.86 && u < 1.48 && Math.abs(v) < 0.9) return false;
  if (Math.hypot(x - freight.position.x, y + freight.position.z) < 1)
    return false;
  return blocked(x, y, 0.24) === false;
}
function splitEquipment() {
  for (const n of model.children) {
    const k = Number(n.name.slice(0, 2));
    if (k < 22 || k > 23) continue;
    n.updateWorldMatrix(true, true);
    n.traverse((o) => {
      if (o.isMesh === undefined) return;
      const g = o.geometry;
      const pos = g.attributes.position;
      const p = new V(),
        q = new V();
      const targets = new Map();
      const keep = [];
      const count = g.index?.count ?? pos.count;
      for (let i = 0; i < count; i += 3) {
        const indices = g.index
          ? [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)]
          : [i, i + 1, i + 2];
        p.set(0, 0, 0);
        for (const index of indices) p.add(q.fromBufferAttribute(pos, index));
        p.multiplyScalar(1 / 3).applyMatrix4(o.matrixWorld);
        let target = null;
        if (
          k === 23 &&
          Math.abs(p.x - 52.95) < 0.67 &&
          Math.abs(p.z + 18.73) < 0.53
        )
          target = freight;
        if (
          k === 22 &&
          Math.abs(p.z + 18.73) < 0.81 &&
          p.x > 53.7 &&
          p.x < 57.7
        ) {
          target = truck;
          const wheel = wheels[(p.x > 56.38 ? 2 : 0) + (p.z > -18.73 ? 1 : 0)];
          const isWheel = indices.every((index) => {
            q.fromBufferAttribute(pos, index).applyMatrix4(o.matrixWorld);
            const dx = q.x - 56.38 - wheel.position.x;
            const dz = q.z + 18.73 - wheel.position.z;
            return Math.abs(dz) < 0.124 && Math.hypot(dx, q.y - 0.927) < 0.317;
          });
          if (isWheel) target = wheel;
          else if (
            indices.every((index) => {
              q.fromBufferAttribute(pos, index).applyMatrix4(o.matrixWorld);
              return q.x < 55.105 && q.y < 1.81;
            })
          )
            target = carriage;
        }
        if (target) {
          if (targets.has(target) === false) targets.set(target, []);
          targets.get(target).push(indices[0], indices[1], indices[2]);
        } else keep.push(indices[0], indices[1], indices[2]);
      }
      if (targets.size === 0) return;
      function subset(indices) {
        const geom = new T.BufferGeometry();
        for (const [key, attr] of Object.entries(g.attributes))
          geom.setAttribute(key, attr);
        geom.setIndex(indices);
        return geom;
      }
      removedParts.push([o, g, subset(keep)]);
      for (const [target, indices] of targets) {
        const mesh = new T.Mesh(subset(indices), o.material);
        mesh.applyMatrix4(o.matrixWorld);
        if (target === freight) mesh.position.sub(new V(52.95, 0.605, -18.73));
        else {
          mesh.position.sub(new V(56.38, 0.61, -18.73));
          if (wheels.includes(target)) mesh.position.sub(target.position);
        }
        mesh.castShadow = mesh.receiveShadow = true;
        target.add(mesh);
      }
    });
  }
}
const ballShape = new T.SphereGeometry(1, 14, 10);
const { part, person } = createCrew({
  piece,
  groupIn,
  activity,
  staffPositions,
  workers,
  cube,
  axisY,
  cut,
  heightPlane,
  shadow,
  ballShape,
});
const goal = groupIn(helpers);
const beacon = groupIn(helpers);
const pulseLight = new T.MeshBasicMaterial({ color: 0xffac28 });
const flash = piece(truck, ballShape, pulseLight, 0.55, 2.322, 0);
flash.scale.set(0.09, 0.09, 0.09);
function createGame() {
  for (const x of [-0.78, 0.65])
    for (const z of [-0.508, 0.508]) {
      const wheel = groupIn(truck);
      wheel.position.set(x, 0.317, z);
      wheels.push(wheel);
      part(
        wheel,
        cube,
        0xe4bc60,
        0,
        0.11,
        z > 0 ? 0.127 : -0.127,
        0.028,
        0.072,
        0.012,
      );
    }
  splitEquipment();
  person(0);
  person(1);
  for (const s of [-1, 1]) {
    part(carriage, cube, 0x34454d, -1.32, 0.62, s * 0.5, 0.08, 1.1, 0.056);
    part(truck, cube, 0x2f3f46, 1.185, 0.87, s * 0.366, 0.012, 0.17, 0.225);
    part(truck, cube, 0xe24731, 1.197, 0.87, s * 0.366, 0.018, 0.105, 0.182);
  }
  const green = new T.MeshBasicMaterial({ color: 0x19cf94 });
  const glass = new T.MeshBasicMaterial({
    color: 0x22cd9f,
    transparent: true,
    opacity: 0.29,
    depthWrite: false,
  });
  const tile = piece(goal, new T.PlaneGeometry(3.3, 3.3), glass, 0, 0, 0);
  tile.rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) {
    piece(goal, cube, green, s * 1.65, 0.012, 0).scale.set(0.088, 0.019, 3.35);
    piece(goal, cube, green, 0, 0.012, s * 1.65).scale.set(3.35, 0.019, 0.088);
  }
  const point = piece(
    beacon,
    new T.ConeGeometry(0.22, 0.38, 6),
    green,
    0,
    0,
    0,
  );
  point.rotation.z = Math.PI;
  const ring = piece(
    beacon,
    new T.TorusGeometry(0.2, 0.036, 8, 28),
    green,
    0,
    0.22,
    0,
  );
  ring.rotation.x = Math.PI / 2;
  truckReady = true;
  resetTruck();
}
function resetTruck() {
  speed = steering = heading = liftHeight = liftGoal = 0;
  driverKeys.clear();
  recentBlock = 0;
  carrying = false;
  delivered = false;
  truck.position.set(56.38, 0.61, -18.73);
  truck.rotation.y = 0;
  freight.position.set(52.95, 0.605, -18.73);
  freight.rotation.y = 0;
  dropPoint.set(33.8, 0, -18.73);
  syncLoad();
}
function forks() {
  return new V(
    truck.position.x - 1.96 * Math.cos(heading),
    0,
    truck.position.z + 1.96 * Math.sin(heading),
  );
}
function syncLoad() {
  carriage.position.y = liftHeight - 0.048;
  if (carrying) {
    freight.position.copy(forks());
    freight.position.y = 0.605 + liftHeight;
    freight.rotation.y = heading;
  }
  forkliftShadow.position.x = truck.position.x;
  forkliftShadow.position.z = truck.position.z;
  forkliftShadow.rotation.order = "YXZ";
  forkliftShadow.rotation.y = heading;
}
function flatDistance(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
function readyToLift() {
  const tip = forks();
  return (
    flatDistance(freight.position, tip) < 0.53 &&
    Math.abs(Math.sin(heading - freight.rotation.y)) < 0.44
  );
}
function action() {
  if (delivered) {
    resetTruck();
    return;
  }
  if (carrying) {
    if (liftGoal === 0) return;
    liftGoal = 0;
    speed = 0;
    return;
  }
  if (liftGoal > 0) {
    liftGoal = 0;
    return;
  }
  if (readyToLift()) {
    carrying = true;
    liftGoal = 0.67;
    speed = 0;
  } else {
    liftGoal = 0.67;
    speed = 0;
  }
}
function allowed(x, z, a) {
  for (const offset of [-2.04, -1.07, -0.16, 0.7]) {
    const px = x + offset * Math.cos(a),
      pz = z - offset * Math.sin(a);
    if (blocked(px, -pz, offset === -2.04 && carrying ? 0.83 : 0.69))
      return false;
    if (carrying === false) {
      const limit = offset === -1.07 ? 0.84 : 1.21;
      const canSlide =
        offset === -2.04 &&
        liftHeight < 0.05 &&
        Math.abs(Math.sin(a - freight.rotation.y)) < 0.44;
      if (
        canSlide === false &&
        Math.hypot(px - freight.position.x, pz - freight.position.z) <
          (offset === -2.04 ? 1.04 : limit)
      )
        return false;
    }
  }
  return true;
}
const cameraAim = new V();
const cameraArm = new V();
let followDistance = 1;
function driveCamera(dt = 1) {
  const loc = truck.position;
  const dx = -Math.cos(heading),
    dz = Math.sin(heading);
  if (cab) {
    eye.position.set(loc.x + dx * 0.22, 2.482, loc.z + dz * 0.22);
    cameraAim.set(loc.x + dx * 7, 1.36, loc.z + dz * 7);
  } else {
    const side = innerWidth < 600 ? 2.3 : 3.06;
    cameraArm.set(dz * side - dx * 4.4, 0, -dx * side - dz * 4.4);
    let clearance = 1;
    for (let i = 1; i <= 36; i++) {
      const x = loc.x + (cameraArm.x * i) / 36;
      const y = -loc.z - (cameraArm.z * i) / 36;
      if (x < 0.45 || x > 67.96 || y < 0.45 || y > 39.45) {
        clearance = (i - 1) / 36;
        break;
      }
      for (let j = 0; j < 11; j++) {
        const [left, right, front, back] = obstacles[j];
        if (
          x > left - 0.2 &&
          x < right + 0.2 &&
          y > front - 0.2 &&
          y < back + 0.2
        ) {
          clearance = (i - 1) / 36;
          break;
        }
      }
      if (clearance < 1) break;
    }
    followDistance = Math.min(clearance, followDistance + dt * 1.25);
    eye.position.copy(loc).addScaledVector(cameraArm, followDistance);
    eye.position.y = 5.46;
    const lead = 1.35 + 1.3 * followDistance;
    cameraAim.set(loc.x + dx * lead, 1.25, loc.z + dz * lead);
  }
  eye.lookAt(cameraAim);
}
function displayText(id, value) {
  const node = $(id);
  if (node.textContent === value) return;
  node.textContent = value;
}
function truckHud(t) {
  const d = flatDistance(forks(), dropPoint);
  let cue;
  if (delivered) cue = "Delivered. Try another run.";
  else if (carrying && liftGoal === 0) cue = "Lowering pallet";
  else if (carrying && d < 1.1) cue = "Lower the pallet in the green bay";
  else if (carrying) cue = "Green bay, " + d.toFixed(1) + " m";
  else if (liftGoal > 0) cue = "Lower the forks before pickup";
  else if (readyToLift()) cue = "Lift the pallet";
  else
    cue =
      "Drive to the pallet, " +
      flatDistance(forks(), freight.position).toFixed(1) +
      " m";
  if (
    t < recentBlock &&
    readyToLift() === false &&
    (carrying || liftGoal === 0)
  )
    cue = "Path blocked. Reverse or steer clear.";
  displayText("taskText", cue);
  displayText("truckStats", "FORKLIFT   /   " + deliveries + " DELIVERED");
  displayText(
    "forkAction",
    delivered ? "Again" : liftGoal > 0 ? "Lower" : "Lift",
  );
  goal.position.copy(dropPoint);
  goal.position.y = 0.626;
  beacon.visible = delivered === false;
  beacon.position.copy(carrying ? dropPoint : freight.position);
  beacon.position.y = 3.35 + Math.sin(t * 0.004) * 0.085;
  pulseLight.color.setHex(t % 950 < 220 ? 0xfff693 : 0xfc8115);
}
function driveFrame(t, dt) {
  const held = (a, b) => Number(driverKeys.has(a) || driverKeys.has(b));
  const gas = held("w", "arrowup") - held("s", "arrowdown");
  const turn = held("a", "arrowleft") - held("d", "arrowright");
  const inBay = carrying && flatDistance(forks(), dropPoint) < 0.7;
  let target = 0;
  if (liftHeight === liftGoal) target = gas * (gas > 0 ? 4.3 : 2.9);
  if (inBay && gas > 0) target = 0;
  if (carrying === false && readyToLift() && gas > 0) target = 0;
  const accel = target === 0 ? 12 : 6;
  speed += clamp(target - speed, -accel * dt, accel * dt);
  steering += clamp(turn - steering, -6 * dt, 6 * dt);
  const dist = speed * dt;
  const angle = heading + steering * dist * 0.39;
  const x = truck.position.x - Math.cos(angle) * dist;
  const z = truck.position.z + Math.sin(angle) * dist;
  if (dist > 0 || dist < 0) {
    if (allowed(x, z, angle)) {
      heading = angle;
      truck.rotation.y = angle;
      truck.position.set(x, 0.61, z);
      for (const wheel of wheels) wheel.rotation.z += dist / 0.316;
      recentBlock = 0;
    } else {
      recentBlock = t + 720;
      speed = 0;
    }
  }
  liftHeight += clamp(liftGoal - liftHeight, -dt * 1.55, dt * 1.55);
  syncLoad();
  if (carrying && liftHeight <= 0) {
    carrying = false;
    if (flatDistance(freight.position, dropPoint) < 1.1) {
      deliveries++;
      delivered = true;
    }
  }
}
function animateInside(t) {
  activityFrame = 0;
  if (activity.visible === false || document.hidden) return;
  const dt = clamp((t - previousDriveTime) / 1000, 0, 0.15);
  if (driving || t - pedestrianTime > 66) {
    for (const animate of workers) animate(t / 1000);
    pedestrianTime = t;
    if (driving) {
      const n = Math.max(1, Math.ceil(dt / 0.016));
      for (let i = 0; i < n; i++) driveFrame(t, dt / n);
      driveCamera(dt);
      truckHud(t);
    }
    previousDriveTime = t;
    if (driving || raf === 0) draw();
  }
  activityFrame = requestAnimationFrame(animateInside);
}
function setDriving(on, stepOut = true) {
  if (on === driving) return;
  driving = on;
  updatePrompt();
  driverKeys.clear();
  pressed = {};
  speed = 0;
  steering = 0;
  drag = null;
  helpers.visible = on;
  document.body.classList.toggle("driving", on);
  eye.fov = on ? 70 : 68;
  eye.updateProjectionMatrix();
  if (on) {
    cab = false;
    previousDriveTime = performance.now();
    driveCamera();
    truckHud(previousDriveTime);
    for (const b of document.querySelectorAll("#walkbar button"))
      b.classList.remove("active");
  } else if (stepOut) {
    const p = truck.position;
    for (const offset of [1.7, -1.7, 2.7, -2.7]) {
      const x = p.x + Math.sin(heading) * offset,
        z = p.z + Math.cos(heading) * offset;
      if (walkClear(x, -z)) {
        eye.position.set(x, 2.38, z);
        theta = Math.atan2(p.x - x, z - p.z);
        phi = -0.19;
        look();
        return;
      }
    }
    stopAt(0);
  }
  draw();
}
function syncActivity() {
  const on = walking && $("fit").checked && buildActive === false;
  document.body.classList.toggle("noStock", $("fit").checked === false);
  if (on === activity.visible) return;
  if (on && truckReady === false) createGame();
  if (driving) setDriving(false, walking);
  if (on === false) resetTruck();
  for (const [o, original, partial] of removedParts)
    o.geometry = on ? partial : original;
  parkedShadow.visible = on === false;
  activity.visible = on;
  helpers.visible = false;
  flash.visible = on;
  cancelAnimationFrame(activityFrame);
  if (on) activityFrame = requestAnimationFrame(animateInside);
}
function toggleTruck() {
  if (driving || withinReach()) setDriving(driving === false);
}
function changeCamera() {
  cab = cab === false;
  driveCamera();
  draw();
}
$("playTruck").onclick = toggleTruck;
$("getOut").onclick = toggleTruck;
$("truckReset").onclick = resetTruck;
$("forkAction").onclick = action;
$("cabBtn").onclick = changeCamera;
document.addEventListener("keydown", (e) => {
  if (
    activity.visible === false ||
    /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)
  )
    return;
  const k = e.key.toLowerCase();
  if (
    (k === "f" && (driving || withinReach())) ||
    (driving && ["escape", "r", "c", " "].includes(k))
  ) {
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (k === "f" || k === "escape") toggleTruck();
    if (k === "r") resetTruck();
    if (k === "c") changeCamera();
    if (k === " ") action();
  }
});
document.addEventListener("visibilitychange", () => {
  driverKeys.clear();
  if (activity.visible && document.hidden === false && activityFrame === 0)
    activityFrame = requestAnimationFrame(animateInside);
});
function releaseDriver() {
  driverKeys.clear();
  speed = 0;
  steering = 0;
  previousDriveTime = performance.now();
}
window.addEventListener("blur", releaseDriver);
document.addEventListener("visibilitychange", releaseDriver);

loadModel("./assets/warehouse.glb.gz")
  .then((g) => {
    model = g.scene;
    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = o.receiveShadow = true;
        o.material.side = T.DoubleSide;
        o.material.clippingPlanes = [cut, heightPlane];
        o.material.clipShadows = true;
        if (o.material.map) o.material.map.anisotropy = 8;
        if (o.material.name === "Yard") o.material.color.setHex(0xbdbbb4);
        if (o.material.name === "Slab") {
          o.material.color.setHex(0xb5bdbe);
          o.material.roughness = 0.48;
        }
        if (o.material.name === "Light") {
          o.material.emissiveIntensity = 2;
        }
        if (o.material.name === "Grass") o.material.color.setHex(0x98d79b);
      }
    });
    root.add(model);
    surfaceDetail();
    sunlightSetup();
    view(location.hash === "#walk" ? 6 : location.hash === "#map" ? 7 : 0);
    $("loading").remove();
    if (location.hash === "#build") openBuild();
  })
  .catch((e) => {
    $("loading").textContent = "Unable to load the warehouse. Reload to retry.";
    console.error(e);
  });
