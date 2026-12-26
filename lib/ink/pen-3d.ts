import {
  BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, OrthographicCamera, PlaneGeometry, PMREMGenerator, Scene,
  ShaderMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3, WebGLRenderer, type Material,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PARTS, type PartName, type PenView, type Pose } from "./types";

/** Units: the pen is 130 long, nib tip at the origin, axis along +y, top of the nib facing +z. */
const TILT = 0.6; // towards the viewer
const lathe = (pts: [number, number][], seg = 64) => new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), seg);

/** Half-width of the nib at height y. */
function nibWidth(y: number) {
  if (y < 14) { const t = y / 14; return 0.22 + 4.5 * Math.pow(t, 1.25) * (1.18 - 0.18 * t); }
  const t = (y - 14) / 14;
  return 4.72 - 0.95 * (t * t * (3 - 2 * t));
}

/** One half of a curved sheet-metal nib. The gap to its mirror image is the slit; a notch makes the breather hole. */
function nibHalf(side: 1 | -1) {
  const H = 28, rows = 72, cols = 9, hole = { y: 14.5, r: 1.15 }, thick = 0.32;
  const pos: number[] = [], idx: number[] = [];
  const inner = (y: number) => {
    const d = Math.abs(y - hole.y);
    if (d < hole.r) return Math.sqrt(hole.r ** 2 - d ** 2);
    return y < hole.y && y > 0.5 ? 0.11 : 0;
  };
  const sag = (x: number, y: number) => -(x * x) / (3 + 5.5 * Math.min(1, y / 16)) * 0.62;
  for (const back of [0, 1])
    for (let i = 0; i <= rows; i++) {
      const y = (H * i) / rows, a = inner(y), b = Math.max(a + 0.02, nibWidth(y));
      for (let j = 0; j <= cols; j++) {
        const x = a + ((b - a) * j) / cols;
        pos.push(side * x, y, sag(x, y) - back * thick);
      }
    }
  const n = cols + 1, off = (rows + 1) * n;
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) =>
    flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * n + j;
      quad(a, a + 1, a + n, a + n + 1, side < 0);
      quad(off + a, off + a + 1, off + a + n, off + a + n + 1, side > 0);
    }
    for (const j of [0, cols]) {
      const a = i * n + j;
      quad(a, off + a, a + n, off + a + n, (j === 0) === side > 0);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The pen as named parts, so the Instrument sheet can take it apart along its axis. */
export function buildPen() {
  const lacquer = new MeshPhysicalMaterial({ color: 0x0a1540, roughness: 0.38, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 });
  const silver = new MeshPhysicalMaterial({ color: 0xd4d8de, metalness: 1, roughness: 0.27, anisotropy: 0.55 });
  const nibMetal = new MeshPhysicalMaterial({ color: 0xdfe2e6, metalness: 1, roughness: 0.2, side: DoubleSide });
  const ebonite = new MeshStandardMaterial({ color: 0x0b0d14, roughness: 0.55 });
  const glass = new MeshPhysicalMaterial({ color: 0x223066, roughness: 0.12, transmission: 0, clearcoat: 1 });

  const pen = new Group();
  const part = (name: string, ...meshes: Mesh[]) => {
    const g = new Group();
    g.name = name;
    g.add(...meshes);
    pen.add(g);
    return g;
  };
  const ring = (r: number, y: number, tube = 0.55) => {
    const m = new Mesh(new TorusGeometry(r, tube, 14, 64), silver);
    m.rotation.x = Math.PI / 2;
    m.position.y = y;
    return m;
  };

  const tip = new Mesh(new SphereGeometry(0.4, 16, 12), nibMetal);
  tip.name = "tip";
  tip.position.set(0, 0.35, -0.1);
  part("nib", new Mesh(nibHalf(1), nibMetal), new Mesh(nibHalf(-1), nibMetal), tip);

  const fins = Array.from({ length: 13 }, (_, i) => {
    const y = 5 + i * 1.45, r = 0.9 + 2.2 * Math.min(1, i / 8);
    const fin = new Mesh(new CylinderGeometry(r, r, i % 2 ? 0.75 : 1.1, 24), ebonite);
    fin.scale.z = 0.72;
    fin.position.set(0, y, -2.3 - 0.5 * Math.min(1, i / 8));
    return fin;
  });
  const spine = new Mesh(new CylinderGeometry(2.3, 0.35, 23, 24), ebonite);
  spine.scale.z = 0.6;
  spine.position.set(0, 14.5, -2);
  part("feed", spine, ...fins);

  part("grip", new Mesh(lathe([[0, 21.6], [4.1, 21.6], [4.7, 22], [4.85, 22.8], [4.5, 24.6], [4.55, 30], [4.95, 38], [5.5, 45], [5.6, 46], [0, 46]]), lacquer), ring(4.72, 22.5, 0.32));
  part("converter", new Mesh(lathe([[0, 47], [2.2, 47], [2.6, 48], [2.6, 78], [1.6, 79], [1.6, 86], [0, 86]], 40), glass), ring(2.62, 56, 0.25), ring(2.62, 76, 0.4));
  part(
    "barrel",
    new Mesh(lathe([[0, 47.4], [6, 47.4], [6.35, 48.2], [6.75, 62], [6.8, 76], [6.5, 94], [5.8, 110], [4.9, 122], [4.5, 125], [0, 125]]), lacquer),
    ring(5.85, 46.7, 0.62),
    ring(6.42, 50.2, 0.22),
    new Mesh(lathe([[4.5, 124.8], [4.62, 125.6], [4.4, 126.6], [3.4, 129], [1.8, 130.1], [0, 130.4]]), silver)
  );
  // A drop of ink, only seen when the pen is open. Built at the origin of its own slot
  const drop = new Mesh(lathe([[0, 0], [1.6, 0.5], [3.1, 2], [3.7, 4], [3.3, 6], [2.1, 8], [0.9, 9.6], [0, 10.4]]), new MeshPhysicalMaterial({ color: 0x101f5c, roughness: 0.05, clearcoat: 1 }));
  drop.position.y = PARTS.ink.at;
  part("ink", drop);
  const cap = part(
    "cap",
    new Mesh(lathe([[7.2, 0], [7.5, 1], [7.7, 20], [7.4, 44], [6.4, 56], [5.4, 60], [0, 60]]), lacquer),
    ring(7.6, 3, 0.7), ring(7.68, 6, 0.3),
    new Mesh(lathe([[5.4, 59.8], [5.2, 61.5], [3.4, 63.4], [0, 64]]), silver)
  );
  cap.visible = false; // on the desk while he writes
  return pen;
}

/** Contact shadow: a soft wedge that starts at the nib, widening and fading as the barrel rises off the page. */
function shadow() {
  const mat = new ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { lift: { value: 0 }, ink: { value: new Color(0x0a1026) }, strength: { value: 0.34 } },
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `varying vec2 v; uniform float lift, strength; uniform vec3 ink;
      void main(){
        float t = v.y * 1.06 - .06, x = abs(v.x - .5) * 2.;
        float body = mix(.035, .3, smoothstep(0., .42, t));
        float soft = mix(.03, .62, clamp(t + lift * .3, 0., 1.));
        float a = 1. - smoothstep(body - soft * .3, body + soft, x);
        a *= smoothstep(-.035, .015 + lift * .1, t) * pow(1. - clamp(t, 0., 1.), 1.25);
        gl_FragColor = vec4(ink, a * strength * (1. - lift * .4));
      }`,
  });
  const g = new PlaneGeometry(46, 118);
  g.translate(0, 55.5, 0);
  const m = new Mesh(g, mat);
  m.renderOrder = -1;
  m.position.z = -900;
  return m;
}

export class Pen3D implements PenView {
  private scene = new Scene();
  private camera = new OrthographicCamera(0, 1, 0, -1, -2000, 2000);
  private renderer: WebGLRenderer;
  private rig = new Group();
  private pen = buildPen();
  private shade = shadow();
  private parts = Object.fromEntries(this.pen.children.map((c) => [c.name, c])) as Record<PartName, Group>;
  private size = { w: 1, h: 1 };
  private drawn = "";
  private ready = false;

  constructor(private canvas: HTMLCanvasElement, private onLost: () => void) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.pen.rotation.x = TILT;
    this.rig.add(this.pen);
    const key = new DirectionalLight(0xffffff, 1.6);
    key.position.set(-500, 700, 900);
    this.scene.add(this.rig, this.shade, key);
    canvas.addEventListener("webglcontextlost", this.lost);
  }

  private lost = (e: Event) => { e.preventDefault(); this.onLost(); };

  /** Compile off the main path, then hand over from the SVG pen. */
  async prepare() {
    // One slice of work per task, so scrolling never waits for the whole set-up
    const pause = () => new Promise((r) => setTimeout(r, 30));
    await pause();
    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    this.scene.environmentIntensity = 0.85;
    pmrem.dispose();
    await pause();
    await this.renderer.compileAsync(this.scene, this.camera);
    await pause();
    this.ready = true;
  }

  resize(w: number, h: number) {
    const ratio = Math.min(1.75, window.devicePixelRatio || 1);
    if (w === this.size.w && h === this.size.h && ratio === this.renderer.getPixelRatio()) return;
    this.size = { w, h };
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
    this.camera.right = w;
    this.camera.bottom = -h;
    this.camera.updateProjectionMatrix();
    this.drawn = "";
  }

  show(p: Pose) {
    if (!this.ready) return;
    const reach = 140 * p.scale;
    const away = p.y < -20 || p.y > this.size.h + reach;
    const dark = document.documentElement.classList.contains("dark");
    const key = away ? "away" : `${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.lift.toFixed(3)} ${p.lean.toFixed(2)} ${p.shiftX.toFixed(2)} ${p.shiftY.toFixed(2)} ${p.turn.toFixed(4)} ${p.open.toFixed(4)} ${p.cap.toFixed(4)} ${p.scale.toFixed(3)} ${dark}`;
    if (key === this.drawn) return;
    this.drawn = key;
    this.rig.visible = this.shade.visible = !away;
    this.pen.rotation.x = TILT * (1 - p.turn);
    for (const [name, part] of Object.entries(PARTS) as [PartName, (typeof PARTS)[PartName]][])
      if (name !== "cap") this.parts[name].position.y = (part.apart - part.at) * p.open;
    this.parts.ink.visible = p.open > 0.02;
    // Taken apart, the cap slides in from the far end. At rest it comes the other way, closed end first, over the nib
    const { cap } = this.parts;
    cap.visible = p.open > 0.001 || p.cap > 0.001;
    cap.rotation.z = p.cap > 0 ? Math.PI : 0;
    cap.position.y = p.cap > 0 ? 47 - 95 * (1 - p.cap) : PARTS.cap.apart + 150 * (1 - p.open);
    this.rig.position.set(p.x + p.shiftX, -(p.y + p.shiftY), 0);
    this.rig.rotation.z = (-p.lean * Math.PI) / 180;
    this.rig.scale.setScalar(p.scale);
    this.shade.position.x = p.x + p.shiftX * 0.5 + p.lift * 9;
    this.shade.position.y = -(p.y + p.shiftY * 0.5 + p.lift * 11);
    this.shade.rotation.z = (-(p.lean + 13) * Math.PI) / 180;
    this.shade.scale.setScalar(p.scale);
    const u = (this.shade.material as ShaderMaterial).uniforms;
    u.lift.value = p.lift;
    u.strength.value = (dark ? 0.62 : 0.36) * (1 - p.turn);
    (u.ink.value as Color).set(dark ? 0x02040c : 0x0a1026);
    this.renderer.render(this.scene, this.camera);
    this.canvas.style.opacity = "1";
  }

  /** Where the nib really is on screen, by projecting the model. Used by scripts/qa. */
  tip() {
    this.rig.updateWorldMatrix(true, true);
    const v = new Vector3(0, 0, 0).applyMatrix4(this.pen.matrixWorld).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.size.w, y: ((1 - v.y) / 2) * this.size.h };
  }

  dispose() {
    this.canvas.removeEventListener("webglcontextlost", this.lost);
    this.canvas.style.opacity = "0";
    this.scene.environment?.dispose();
    this.scene.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) { m.geometry.dispose(); (m.material as Material).dispose(); }
    });
    this.renderer.dispose();
  }
}
