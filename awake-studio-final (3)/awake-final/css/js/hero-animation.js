/**
 * hero-animation.js
 * ---------------------------------------------------------------------------
 * Premium cinematic Hero Animation for a video-editing agency site.
 *
 * Self-contained ES module. No external GLB/HDRI files are required to run —
 * the cinema camera, lens interior, and floating props are built procedurally
 * with Three.js primitives + PBR materials, so the component works the
 * instant it's imported. Optional hooks are provided if you later want to
 * swap in a real GLTF camera model or an HDRI environment (see
 * `loadRealCameraModel()` / `loadRealEnvironment()` at the bottom).
 *
 * USAGE
 * -----
 *   import HeroAnimation from "./hero-animation.js";
 *
 *   const hero = new HeroAnimation(document.getElementById("hero-root"), {
 *     onRevealStart: () => document.body.classList.add("hero-revealed"),
 *   });
 *
 *   // later, if the section is removed from the DOM:
 *   hero.destroy();
 *
 * DEPENDENCIES (loaded as ES module imports — bundle them or use an
 * importmap, see demo.html):
 *   - three
 *   - three/examples/jsm/postprocessing/EffectComposer.js
 *   - three/examples/jsm/postprocessing/RenderPass.js
 *   - three/examples/jsm/postprocessing/UnrealBloomPass.js
 *   - three/examples/jsm/postprocessing/BokehPass.js
 *   - three/examples/jsm/loaders/GLTFLoader.js       (optional, lazy)
 *   - three/examples/jsm/loaders/DRACOLoader.js       (optional, lazy)
 *   - three/examples/jsm/loaders/RGBELoader.js        (optional, lazy)
 *   - gsap
 * ---------------------------------------------------------------------------
 */

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import gsap from "gsap";

/* ============================================================================
 * DEFAULT CONFIG — every value can be overridden per-instance
 * ==========================================================================*/
const DEFAULT_CONFIG = {
  backgroundColor: 0x050505,
  fogDensity: 0.045,
  fogColor: 0x050505,

  bloomStrength: 0.85,
  bloomRadius: 0.55,
  bloomThreshold: 0.15,

  enableDepthOfField: true,

  dustParticleCount: { desktop: 600, tablet: 300, mobile: 140 },
  floatingObjectCount: { desktop: 9, tablet: 6, mobile: 3 },

  autoStart: true,
  loop: true,

  // Called the instant the aperture starts opening and the hero copy /
  // nav behind the canvas should start becoming visible.
  onRevealStart: null,
  // Called once the full intro sequence has finished and the ambient
  // floating loop has begun.
  onRevealComplete: null,
};

/* ============================================================================
 * SMALL UTILITIES
 * ==========================================================================*/

/** Generates a soft circular sprite texture on the fly (no image asset). */
function makeSoftDiscTexture(size = 128, color = "255,255,255") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(
    size / 2, size / 2, 0,
    size / 2, size / 2, size / 2
  );
  gradient.addColorStop(0, `rgba(${color},1)`);
  gradient.addColorStop(0.4, `rgba(${color},0.6)`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Generates a small canvas-based texture for the "inside the lens" UI reflections. */
function makeEditingUITexture(kind, w = 512, h = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#050607";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(120,190,255,0.9)";
  ctx.fillStyle = "rgba(120,190,255,0.9)";
  ctx.lineWidth = 3;

  if (kind === "timeline") {
    for (let i = 0; i < 6; i++) {
      const y = 60 + i * 70;
      ctx.globalAlpha = 0.5 + Math.random() * 0.5;
      ctx.fillRect(30, y, w - 60, 28);
    }
  } else if (kind === "waveform") {
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    for (let x = 0; x < w; x += 6) {
      const y = h / 2 + Math.sin(x * 0.05) * 60 * Math.random();
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else if (kind === "curves") {
    ctx.beginPath();
    ctx.moveTo(20, h - 20);
    ctx.bezierCurveTo(w * 0.3, h * 0.6, w * 0.6, h * 0.2, w - 20, 20);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,120,120,0.8)";
    ctx.beginPath();
    ctx.moveTo(20, h - 40);
    ctx.bezierCurveTo(w * 0.4, h * 0.75, w * 0.55, h * 0.35, w - 20, 60);
    ctx.stroke();
  } else if (kind === "wheels") {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(90 + i * 170, h / 2, 70, 0, Math.PI * 2);
      const grad = ctx.createConicGradient
        ? ctx.createConicGradient(0, 90 + i * 170, h / 2)
        : null;
      if (grad) {
        grad.addColorStop(0, "#ff5f6d");
        grad.addColorStop(0.33, "#4ac1ff");
        grad.addColorStop(0.66, "#7dff8a");
        grad.addColorStop(1, "#ff5f6d");
        ctx.strokeStyle = grad;
      }
      ctx.lineWidth = 10;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getTier() {
  const w = window.innerWidth;
  if (w <= 640) return "mobile";
  if (w <= 1100) return "tablet";
  return "desktop";
}

/* ============================================================================
 * MAIN CLASS
 * ==========================================================================*/
export default class HeroAnimation {
  constructor(container, userConfig = {}) {
    if (!container) throw new Error("HeroAnimation: a container element is required.");
    this.container = container;
    this.config = { ...DEFAULT_CONFIG, ...userConfig };

    this.tier = getTier();
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.clock = new THREE.Clock();
    this.disposables = []; // geometries/materials/textures to dispose on destroy
    this.mouse = { x: 0, y: 0 };
    this.targetMouse = { x: 0, y: 0 };
    this._raf = null;
    this._destroyed = false;

    this._buildDOM();
    this._initScene();
    this._initPostProcessing();
    this._initLights();
    this._initEnvironment();
    this._buildCinemaCamera();
    this._buildApertureIris();
    this._buildLensInteriorPlanes();
    this._buildDustField();
    this._buildFloatingObjects();
    this._bindEvents();

    if (this.reducedMotion) {
      this._applyReducedMotionPose();
    }

    this._animate = this._animate.bind(this);
    this._raf = requestAnimationFrame(this._animate);

    if (this.config.autoStart && !this.reducedMotion) {
      this.playIntro();
    } else if (this.reducedMotion) {
      this.config.onRevealStart && this.config.onRevealStart();
      this.config.onRevealComplete && this.config.onRevealComplete();
    }
  }

  /* ---------------------------------------------------------------------
   * DOM / RENDERER
   * -------------------------------------------------------------------*/
  _buildDOM() {
    this.container.classList.add("hero-anim-root");
    this.canvas = document.createElement("canvas");
    this.canvas.className = "hero-anim-canvas";
    this.container.appendChild(this.canvas);

    // Static fallback shown instantly for prefers-reduced-motion / no-webgl.
    this.fallback = document.createElement("div");
    this.fallback.className = "hero-anim-fallback";
    this.fallback.setAttribute("aria-hidden", "true");
    this.container.appendChild(this.fallback);
  }

  _initScene() {
    const { clientWidth: w, clientHeight: h } = this.container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.config.backgroundColor);
    this.scene.fog = new THREE.FogExp2(this.config.fogColor, this.config.fogDensity);

    this.camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 100);
    this.camera.position.set(0, 0.15, 6.2);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch (e) {
      this._webglFailed = true;
      return;
    }
    this.renderer = renderer;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.tier === "mobile" ? 1.5 : 2));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  _initPostProcessing() {
    if (!this.renderer) return;
    const { clientWidth: w, clientHeight: h } = this.container;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      this.config.bloomStrength,
      this.config.bloomRadius,
      this.config.bloomThreshold
    );
    this.composer.addPass(this.bloomPass);

    if (this.config.enableDepthOfField && this.tier !== "mobile") {
      this.bokehPass = new BokehPass(this.scene, this.camera, {
        focus: 6.0,
        aperture: 0.00028,
        maxblur: 0.006,
      });
      this.composer.addPass(this.bokehPass);
    }

    this.composer.addPass(new OutputPass());
  }

  _initLights() {
    // Three-point cinematic lighting, cool key + warm rim.
    this.keyLight = new THREE.SpotLight(0xbfd9ff, 12, 20, Math.PI / 7, 0.4, 1.2);
    this.keyLight.position.set(3.2, 3.5, 4);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.PointLight(0x2a3550, 3, 15, 2);
    this.fillLight.position.set(-3.5, 1, 3);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.SpotLight(0xffdcb0, 6, 20, Math.PI / 6, 0.6, 1.4);
    this.rimLight.position.set(-2, 2.2, -4);
    this.scene.add(this.rimLight);

    this.ambient = new THREE.AmbientLight(0x0d1220, 0.6);
    this.scene.add(this.ambient);
  }

  /** Procedural gradient "HDRI" used for PBR reflections (no external file). */
  _initEnvironment() {
    if (!this.renderer) return;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envCanvas = document.createElement("canvas");
    envCanvas.width = 256;
    envCanvas.height = 128;
    const ctx = envCanvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, "#1b2436");
    grad.addColorStop(0.45, "#0a0d14");
    grad.addColorStop(1, "#000000");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    // a couple of soft "practical light" highlights
    ctx.fillStyle = "rgba(180,210,255,0.9)";
    ctx.beginPath(); ctx.ellipse(60, 30, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,210,160,0.6)";
    ctx.beginPath(); ctx.ellipse(190, 45, 20, 8, 0, 0, Math.PI * 2); ctx.fill();

    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;

    const envRT = pmrem.fromEquirectangular(envTex);
    this.scene.environment = envRT.texture;
    this._envTex = envTex;
    this._pmrem = pmrem;
  }

  /* ---------------------------------------------------------------------
   * CINEMA CAMERA (procedural, PBR)
   * -------------------------------------------------------------------*/
  _buildCinemaCamera() {
    const group = new THREE.Group();
    group.name = "cinemaCamera";

    const metal = new THREE.MeshPhysicalMaterial({
      color: 0x1a1c1f,
      metalness: 0.9,
      roughness: 0.35,
      clearcoat: 0.4,
      clearcoatRoughness: 0.3,
    });
    const rubber = new THREE.MeshStandardMaterial({
      color: 0x101010,
      roughness: 0.9,
      metalness: 0.05,
    });
    const accent = new THREE.MeshPhysicalMaterial({
      color: 0xff5a1f,
      metalness: 0.6,
      roughness: 0.4,
      emissive: 0x000000,
    });

    // Body (Sony FX3 / Blackmagic-inspired boxy cinema body)
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 1.15), metal);
    body.castShadow = body.receiveShadow = true;
    group.add(body);

    // Grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.75, 0.65), rubber);
    grip.position.set(0.85, -0.1, 0.1);
    grip.castShadow = true;
    group.add(grip);

    // Record indicator
    const recLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff2020, emissiveIntensity: 2 })
    );
    recLight.position.set(0.45, 0.42, 0.6);
    group.add(recLight);
    this.recLight = recLight;

    // Lens mount ring
    const mount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.08, 48),
      metal
    );
    mount.rotation.x = Math.PI / 2;
    mount.position.set(0, 0.05, 0.62);
    group.add(mount);

    // Lens barrel (multi-segment for realism)
    const lensGroup = new THREE.Group();
    lensGroup.position.set(0, 0.05, 0.66);

    const barrelOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.38, 1.4, 48),
      metal
    );
    barrelOuter.rotation.x = Math.PI / 2;
    barrelOuter.position.z = 0.7;
    barrelOuter.castShadow = true;
    lensGroup.add(barrelOuter);

    // Focus ring (grippy, animated)
    const focusRingGeo = new THREE.CylinderGeometry(0.415, 0.415, 0.22, 48, 1, false);
    const focusRing = new THREE.Mesh(focusRingGeo, rubber);
    focusRing.rotation.x = Math.PI / 2;
    focusRing.position.z = 0.55;
    lensGroup.add(focusRing);
    this.focusRing = focusRing;

    // Aperture ring with orange calibration accent
    const apRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.41, 0.1, 48),
      accent
    );
    apRing.rotation.x = Math.PI / 2;
    apRing.position.z = 0.92;
    lensGroup.add(apRing);
    this.apertureRing = apRing;

    // Front glass element (deep, glossy, reflective)
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.06, 64),
      new THREE.MeshPhysicalMaterial({
        color: 0x030303,
        metalness: 0,
        roughness: 0.05,
        transmission: 0.9,
        thickness: 0.4,
        ior: 1.5,
        clearcoat: 1,
        reflectivity: 1,
      })
    );
    glass.rotation.x = Math.PI / 2;
    glass.position.z = 1.42;
    lensGroup.add(glass);
    this.lensGlass = glass;

    group.add(lensGroup);
    this.lensGroup = lensGroup;

    // Top handle bar
    const handle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.06), metal);
    handle.position.set(0, 0.62, -0.1);
    group.add(handle);
    const handlePost1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 12), metal);
    handlePost1.position.set(-0.4, 0.55, -0.1);
    group.add(handlePost1);
    const handlePost2 = handlePost1.clone();
    handlePost2.position.x = 0.4;
    group.add(handlePost2);

    // Viewfinder / screen
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.4, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x020202, roughness: 0.2, metalness: 0.2 })
    );
    screen.position.set(-0.7, 0.15, 0.5);
    screen.rotation.y = 0.35;
    group.add(screen);

    group.scale.setScalar(1.05);
    group.rotation.y = 0.15;
    this.scene.add(group);
    this.cameraRig = group;

    // subtle initial hidden state — fades in via GSAP
    group.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0;
      }
    });
  }

  /* ---------------------------------------------------------------------
   * APERTURE IRIS (procedural blades, inside the lens barrel opening)
   * -------------------------------------------------------------------*/
  _buildApertureIris() {
    const bladeCount = 9;
    const iris = new THREE.Group();
    iris.position.set(0, 0.05, 1.3);

    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x0a0a0a,
      metalness: 0.7,
      roughness: 0.4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });

    this.blades = [];
    for (let i = 0; i < bladeCount; i++) {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(0.42, 0.08);
      shape.lineTo(0.34, 0.36);
      shape.closePath();
      const geo = new THREE.ShapeGeometry(shape);
      const blade = new THREE.Mesh(geo, bladeMat.clone());
      const angle = (i / bladeCount) * Math.PI * 2;
      blade.rotation.z = angle;
      blade.userData.baseAngle = angle;
      iris.add(blade);
      this.blades.push(blade);
    }

    this.lensGroup.add(iris);
    this.irisGroup = iris;
  }

  /* ---------------------------------------------------------------------
   * "INSIDE THE LENS" EDITING UI — reflective planes glimpsed through glass
   * -------------------------------------------------------------------*/
  _buildLensInteriorPlanes() {
    const kinds = ["timeline", "curves", "waveform", "wheels"];
    this.lensInteriorGroup = new THREE.Group();
    this.lensInteriorGroup.position.set(0, 0.05, 1.0);

    kinds.forEach((kind, i) => {
      const tex = makeEditingUITexture(kind);
      this.disposables.push(tex);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), mat);
      const angle = (i / kinds.length) * Math.PI * 2;
      plane.position.set(Math.cos(angle) * 0.12, Math.sin(angle) * 0.12, i * 0.02);
      plane.lookAt(0, 0, 5);
      this.lensInteriorGroup.add(plane);
    });

    this.lensGroup.add(this.lensInteriorGroup);
  }

  /* ---------------------------------------------------------------------
   * AMBIENT DUST FIELD
   * -------------------------------------------------------------------*/
  _buildDustField() {
    const count = this.config.dustParticleCount[this.tier];
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const tex = makeSoftDiscTexture(64, "160,190,255");
    this.disposables.push(tex, geo);

    const mat = new THREE.PointsMaterial({
      size: 0.02,
      map: tex,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dust = new THREE.Points(geo, mat);
    this.scene.add(this.dust);

    // Emergent "lens burst" particles (hidden until aperture opens)
    const burstCount = Math.floor(count * 0.35);
    const burstPos = new Float32Array(burstCount * 3);
    for (let i = 0; i < burstCount; i++) {
      burstPos[i * 3] = 0;
      burstPos[i * 3 + 1] = 0.05;
      burstPos[i * 3 + 2] = 1.3;
    }
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute("position", new THREE.BufferAttribute(burstPos, 3));
    const burstMat = new THREE.PointsMaterial({
      size: 0.035,
      map: makeSoftDiscTexture(64, "255,255,255"),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.burst = new THREE.Points(burstGeo, burstMat);
    this.burst.userData.velocities = new Array(burstCount).fill(0).map(() => ({
      x: (Math.random() - 0.5) * 0.02,
      y: (Math.random() - 0.5) * 0.02,
      z: 0.01 + Math.random() * 0.03,
    }));
    this.scene.add(this.burst);
  }

  /* ---------------------------------------------------------------------
   * FLOATING BACKGROUND PROPS (film reel, clapperboard, mic, light, etc.)
   * -------------------------------------------------------------------*/
  _buildFloatingObjects() {
    const count = this.config.floatingObjectCount[this.tier];
    const builders = [
      () => this._makeFilmReel(),
      () => this._makeClapperboard(),
      () => this._makeMicrophone(),
      () => this._makeStudioLight(),
      () => this._makeMemoryCard(),
      () => this._makeSSD(),
      () => this._makeVideoFrame(),
      () => this._makeColorWheel(),
      () => this._makeWaveformBar(),
    ];

    // fixed, non-overlapping layout ring around the camera
    const radius = 3.6;
    this.floatingObjects = [];
    for (let i = 0; i < count; i++) {
      const builder = builders[i % builders.length];
      const obj = builder();
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const depth = -1.5 + Math.random() * 3;
      obj.position.set(
        Math.cos(angle) * radius,
        Math.sin(angle * 0.6) * 1.4 + (Math.random() - 0.5),
        Math.sin(angle) * radius * 0.4 + depth
      );
      obj.userData.floatSpeed = 0.15 + Math.random() * 0.2;
      obj.userData.floatOffset = Math.random() * Math.PI * 2;
      obj.userData.rotSpeed = (Math.random() - 0.5) * 0.15;
      obj.traverse((o) => {
        if (o.isMesh) {
          o.material = o.material.clone();
          o.material.transparent = true;
          o.material.opacity = 0;
        }
      });
      this.scene.add(obj);
      this.floatingObjects.push(obj);
    }
  }

  _stdMat(color, extra = {}) {
    return new THREE.MeshStandardMaterial({ color, metalness: 0.4, roughness: 0.5, ...extra });
  }

  _makeFilmReel() {
    const g = new THREE.Group();
    const torus = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 12, 32), this._stdMat(0x1c1c1c, { metalness: 0.8, roughness: 0.3 }));
    g.add(torus);
    for (let i = 0; i < 6; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), this._stdMat(0x2a2a2a));
      spoke.rotation.z = (i / 6) * Math.PI;
      g.add(spoke);
    }
    return g;
  }

  _makeClapperboard() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.38, 0.03), this._stdMat(0x111111, { roughness: 0.6 }));
    g.add(base);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.04), this._stdMat(0xffffff, { roughness: 0.6 }));
    top.position.set(0, 0.22, 0.01);
    top.rotation.z = 0.18;
    g.add(top);
    return g;
  }

  _makeMicrophone() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 4, 12), this._stdMat(0x2b2b2b, { metalness: 0.6, roughness: 0.35 }));
    g.add(body);
    const grille = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), this._stdMat(0x555555, { metalness: 0.8, roughness: 0.2 }));
    grille.position.y = 0.22;
    g.add(grille);
    return g;
  }

  _makeStudioLight() {
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.28, 24, 1, true), this._stdMat(0x1a1a1a, { metalness: 0.6, roughness: 0.4 }));
    head.rotation.x = Math.PI;
    g.add(head);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffdca0, emissiveIntensity: 1.4 })
    );
    bulb.position.y = -0.05;
    g.add(bulb);
    return g;
  }

  _makeMemoryCard() {
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.02), this._stdMat(0x101820, { metalness: 0.5, roughness: 0.4 }));
    const gold = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.005), this._stdMat(0xd4af37, { metalness: 0.9, roughness: 0.25 }));
    gold.position.set(0, 0.06, 0.013);
    card.add(gold);
    return card;
  }

  _makeSSD() {
    return new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.04), this._stdMat(0xe8e8e8, { metalness: 0.5, roughness: 0.3 }));
  }

  _makeVideoFrame() {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshBasicMaterial({
      color: 0x0a0a0a,
      transparent: true,
      opacity: 0.9,
    }));
    g.add(frame);
    const border = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.5, 0.3)),
      new THREE.LineBasicMaterial({ color: 0x6fb8ff })
    );
    g.add(border);
    return g;
  }

  _makeColorWheel() {
    const tex = makeEditingUITexture("wheels", 256, 256);
    this.disposables.push(tex);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 32),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    return disc;
  }

  _makeWaveformBar() {
    const g = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const h = 0.05 + Math.random() * 0.3;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, h, 0.025),
        this._stdMat(0x6fb8ff, { emissive: 0x1c4a80, emissiveIntensity: 0.3 })
      );
      bar.position.x = i * 0.04 - 0.18;
      bar.position.y = h / 2 - 0.15;
      g.add(bar);
    }
    return g;
  }

  /* ---------------------------------------------------------------------
   * GSAP MASTER TIMELINE
   * -------------------------------------------------------------------*/
  playIntro() {
    if (!this.renderer) return;
    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onComplete: () => {
        this._startAmbientLoop();
        this.config.onRevealComplete && this.config.onRevealComplete();
      },
    });
    this.introTimeline = tl;

    // 1. Camera fades into view
    tl.to(this.cameraRig.children.map((c) => c), {}, 0); // no-op anchor
    this.cameraRig.traverse((o) => {
      if (o.isMesh) tl.to(o.material, { opacity: 1, duration: 2.2 }, 0.1);
    });
    tl.to(this.cameraRig.rotation, { y: -0.1, duration: 2.6 }, 0.1);
    tl.to(this.cameraRig.position, { y: 0.05, duration: 2.6 }, 0.1);

    // 2. Lens ring rotates + autofocus micro pulses
    tl.to(this.focusRing.rotation, { z: Math.PI * 1.4, duration: 1.8, ease: "power1.inOut" }, 1.6);
    tl.to(this.camera, {
      duration: 1.8,
      onUpdate: () => { /* autofocus handled via bokeh focus tween below */ },
    }, 1.6);
    if (this.bokehPass) {
      tl.to(this.bokehPass.uniforms.focus, { value: 5.4, duration: 0.5 }, 1.6)
        .to(this.bokehPass.uniforms.focus, { value: 6.6, duration: 0.6 }, 2.2)
        .to(this.bokehPass.uniforms.focus, { value: 6.0, duration: 0.5 }, 2.9);
    }

    // brighten reflections + calibration ring glow
    tl.to(this.apertureRing.material, { emissiveIntensity: 0.6, duration: 0.6 }, 2.4);

    // 3. Aperture closes
    this.blades.forEach((b) => tl.to(b.material, { opacity: 1, duration: 0.3 }, 3.0));
    this.blades.forEach((b, i) =>
      tl.to(b.rotation, { z: b.userData.baseAngle + 0.9, duration: 0.9, ease: "power3.inOut" }, 3.1)
    );

    // 4. Pause (held beat)
    tl.to({}, { duration: 0.9 }, 4.1);

    // 5. Aperture opens slowly, interior UI reflections flash up
    this.blades.forEach((b) =>
      tl.to(b.rotation, { z: b.userData.baseAngle, duration: 1.6, ease: "power2.out" }, 5.0)
    );
    this.blades.forEach((b) => tl.to(b.material, { opacity: 0, duration: 1.0 }, 5.8));
    this.lensInteriorGroup.children.forEach((plane, i) =>
      tl.to(plane.material, { opacity: 0.9, duration: 0.5, yoyo: true, repeat: 1 }, 5.2 + i * 0.15)
    );

    // reveal callback fires right as the iris opens
    tl.call(() => this.config.onRevealStart && this.config.onRevealStart(), null, 5.1);

    // 6. Particles emerge from the lens
    tl.to(this.burst.material, { opacity: 0.9, duration: 0.4 }, 5.3);
    tl.to({ t: 0 }, {
      t: 1,
      duration: 2.6,
      ease: "power1.out",
      onUpdate: function () {},
    }, 5.3);
    this._burstStartTime = null;
    tl.call(() => { this._burstActive = true; this._burstStart = this.clock.getElapsedTime(); }, null, 5.3);
    tl.to(this.burst.material, { opacity: 0, duration: 1.2 }, 7.3);

    // 7. Camera gently moves aside, remaining visible
    tl.to(this.cameraRig.position, { x: -1.9, z: -0.4, duration: 2.4, ease: "power2.inOut" }, 5.6);
    tl.to(this.cameraRig.rotation, { y: 0.45, duration: 2.4, ease: "power2.inOut" }, 5.6);
    tl.to(this.cameraRig.scale, { x: 0.82, y: 0.82, z: 0.82, duration: 2.4 }, 5.6);

    // 8. Floating props fade in with slight stagger
    this.floatingObjects.forEach((obj, i) => {
      obj.traverse((o) => {
        if (o.isMesh) tl.to(o.material, { opacity: 0.95, duration: 1.2 }, 6.3 + i * 0.12);
      });
    });

    return tl;
  }

  _applyReducedMotionPose() {
    // Snap straight to the "settled" end state — camera aside, props visible,
    // aperture open — with no animated motion at all.
    this.cameraRig.traverse((o) => { if (o.isMesh) o.material.opacity = 1; });
    this.cameraRig.position.set(-1.9, 0.05, -0.4);
    this.cameraRig.rotation.y = 0.45;
    this.cameraRig.scale.setScalar(0.86);
    this.blades.forEach((b) => (b.material.opacity = 0));
    this.floatingObjects.forEach((obj) =>
      obj.traverse((o) => { if (o.isMesh) o.material.opacity = 0.95; })
    );
    this.fallback.classList.add("is-static");
  }

  _startAmbientLoop() {
    if (this._ambientStarted || !this.config.loop) return;
    this._ambientStarted = true;
    // slow independent bob + rotation handled per-frame in _animate()
  }

  /* ---------------------------------------------------------------------
   * RENDER LOOP
   * -------------------------------------------------------------------*/
  _animate() {
    if (this._destroyed) return;
    this._raf = requestAnimationFrame(this._animate);
    if (!this.renderer) return;

    const t = this.clock.getElapsedTime();

    // parallax easing
    this.mouse.x += (this.targetMouse.x - this.mouse.x) * 0.04;
    this.mouse.y += (this.targetMouse.y - this.mouse.y) * 0.04;

    // subtle camera rig float + micro shake (only once intro has settled or during reduced motion)
    if (this.cameraRig) {
      this.cameraRig.position.y += Math.sin(t * 0.6) * 0.0004;
      this.cameraRig.rotation.x = Math.sin(t * 0.35) * 0.01 + this.mouse.y * 0.05;
      this.cameraRig.rotation.y += (this.mouse.x * 0.08 - this.cameraRig.rotation.y * 0.0) * 0.0; // parallax applied additively below
    }

    // gentle overall scene orbit / parallax with mouse
    this.scene.rotation.y += ((this.mouse.x * 0.05) - this.scene.rotation.y) * 0.02;
    this.scene.rotation.x += ((this.mouse.y * 0.03) - this.scene.rotation.x) * 0.02;

    // dust drifting
    if (this.dust) {
      this.dust.rotation.y = t * 0.01;
      this.dust.position.y = Math.sin(t * 0.05) * 0.1;
    }

    // burst particles flying out of the lens
    if (this._burstActive && this.burst) {
      const positions = this.burst.geometry.attributes.position.array;
      const velocities = this.burst.userData.velocities;
      for (let i = 0; i < velocities.length; i++) {
        positions[i * 3] += velocities[i].x;
        positions[i * 3 + 1] += velocities[i].y;
        positions[i * 3 + 2] += velocities[i].z;
      }
      this.burst.geometry.attributes.position.needsUpdate = true;
    }

    // floating props: independent slow bob + rotation, never overlapping (fixed ring layout)
    if (this.floatingObjects) {
      this.floatingObjects.forEach((obj) => {
        const speed = obj.userData.floatSpeed;
        const offset = obj.userData.floatOffset;
        obj.position.y += Math.sin(t * speed + offset) * 0.0009;
        obj.rotation.y += obj.userData.rotSpeed * 0.01;
        obj.rotation.x = Math.sin(t * speed * 0.5 + offset) * 0.1;
      });
    }

    // record light pulse
    if (this.recLight) {
      this.recLight.material.emissiveIntensity = 1.5 + Math.sin(t * 4) * 0.5;
    }

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  /* ---------------------------------------------------------------------
   * EVENTS / RESIZE
   * -------------------------------------------------------------------*/
  _bindEvents() {
    this._onResize = () => this._handleResize();
    window.addEventListener("resize", this._onResize);

    this._onPointerMove = (e) => {
      const rect = this.container.getBoundingClientRect();
      this.targetMouse.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      this.targetMouse.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener("pointermove", this._onPointerMove, { passive: true });

    this._onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(this._raf);
      } else if (!this._destroyed) {
        this._raf = requestAnimationFrame(this._animate);
      }
    };
    document.addEventListener("visibilitychange", this._onVisibility);
  }

  _handleResize() {
    if (!this.renderer) return;
    const newTier = getTier();
    const { clientWidth: w, clientHeight: h } = this.container;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer && this.composer.setSize(w, h);
    this.bloomPass && this.bloomPass.setSize(w, h);

    if (newTier !== this.tier) {
      // tier changed (e.g. rotate device) — rebuild density-dependent bits
      this.tier = newTier;
      this._rebuildDensityDependents();
    }
  }

  _rebuildDensityDependents() {
    if (this.dust) {
      this.scene.remove(this.dust);
      this.dust.geometry.dispose();
      this.dust.material.dispose();
    }
    this._buildDustField();
  }

  /* ---------------------------------------------------------------------
   * OPTIONAL: swap procedural assets for real production assets later
   * -------------------------------------------------------------------*/
  async loadRealCameraModel(glbUrl, dracoDecoderPath = "/draco/") {
    const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
      import("three/addons/loaders/GLTFLoader.js"),
      import("three/addons/loaders/DRACOLoader.js"),
    ]);
    const draco = new DRACOLoader();
    draco.setDecoderPath(dracoDecoderPath);
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);

    return new Promise((resolve, reject) => {
      loader.load(
        glbUrl,
        (gltf) => {
          if (this.cameraRig) this.scene.remove(this.cameraRig);
          this.cameraRig = gltf.scene;
          this.scene.add(this.cameraRig);
          resolve(gltf);
        },
        undefined,
        reject
      );
    });
  }

  async loadRealEnvironment(hdrUrl) {
    const { RGBELoader } = await import("three/addons/loaders/RGBELoader.js");
    const loader = new RGBELoader();
    return new Promise((resolve, reject) => {
      loader.load(
        hdrUrl,
        (texture) => {
          texture.mapping = THREE.EquirectangularReflectionMapping;
          const pmrem = new THREE.PMREMGenerator(this.renderer);
          const envRT = pmrem.fromEquirectangular(texture);
          this.scene.environment = envRT.texture;
          texture.dispose();
          pmrem.dispose();
          resolve();
        },
        undefined,
        reject
      );
    });
  }

  /* ---------------------------------------------------------------------
   * CLEANUP
   * -------------------------------------------------------------------*/
  destroy() {
    this._destroyed = true;
    cancelAnimationFrame(this._raf);
    this.introTimeline && this.introTimeline.kill();

    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("pointermove", this._onPointerMove);
    document.removeEventListener("visibilitychange", this._onVisibility);

    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          Object.values(m).forEach((v) => v && v.isTexture && v.dispose());
          m.dispose();
        });
      }
    });
    this.disposables.forEach((d) => d.dispose && d.dispose());
    this._pmrem && this._pmrem.dispose();
    this.renderer && this.renderer.dispose();
    this.composer && this.composer.dispose();

    this.container.removeChild(this.canvas);
    this.container.removeChild(this.fallback);
    this.container.classList.remove("hero-anim-root");
  }
}
