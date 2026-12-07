import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Play } from "lucide-react";

// The Suveetu screening room. The channel's real Shorts hang as film frames
// along a winding strip of sprocketed film. The camera starts in front of the
// newest frame, follows the pointer, and flies down the strip as the visitor
// scrolls through the hero. Frames link out to the real YouTube videos.

const FRAME_W = 1.15;
const FRAME_H = (FRAME_W * 16) / 9;
const TARGET_ASPECT = 9 / 16;
const SPACING = 3.1;
const FIRST_Z = -3.4;
const BASE_SCALE = 1.3;

const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// Frames weave left and right of the camera path and recede in depth.
function placement(i) {
  const side = i % 2 === 0 ? 1 : -1;
  return {
    x: side * (2.0 - Math.min(i, 6) * 0.12),
    y: Math.sin(i * 2.1) * 0.35,
    z: FIRST_Z - i * SPACING,
    ry: -side * 0.32,
    rz: Math.sin(i * 1.7) * 0.05,
  };
}

function makeGlowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.45, "rgba(255,255,255,.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

// Loads a thumbnail and crops it to 9:16 the same way object-fit: cover does.
function useThumbnail(url) {
  const [texture, setTexture] = useState(null);

  useEffect(() => {
    if (!url) return undefined;
    let alive = true;
    let loaded = null;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      url,
      (tex) => {
        if (!alive) {
          tex.dispose();
          return;
        }
        const { width, height } = tex.image;
        const aspect = width / height;
        if (aspect > TARGET_ASPECT) {
          tex.repeat.x = TARGET_ASPECT / aspect;
          tex.offset.x = (1 - tex.repeat.x) / 2;
        } else {
          tex.repeat.y = aspect / TARGET_ASPECT;
          tex.offset.y = (1 - tex.repeat.y) / 2;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        loaded = tex;
        setTexture(tex);
      },
      undefined,
      () => {} // a missing thumbnail leaves the plain frame; the list link still works
    );
    return () => {
      alive = false;
      loaded?.dispose();
    };
  }, [url]);

  return texture;
}

function Sprockets() {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let i = 0;
    for (const side of [-1, 1]) {
      for (let k = 0; k < 9; k += 1) {
        dummy.position.set(side * 0.6375, (k - 4) * 0.235, 0.037);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        i += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 18]}>
      <planeGeometry args={[0.07, 0.11]} />
      <meshBasicMaterial color="#0B0B0B" />
    </instancedMesh>
  );
}

const DIM = new THREE.Color("#BDBDBD");
const LIT = new THREE.Color("#ffffff");

function Frame({ video, index, lit, onActive, glow }) {
  const place = useMemo(() => placement(index), [index]);
  const group = useRef(null);
  const imageMat = useRef(null);
  const texture = useThumbnail(video.thumbnail_url);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.position.y = place.y + Math.sin(t * 0.5 + index * 1.7) * 0.07;
    g.position.z = THREE.MathUtils.damp(g.position.z, place.z + (lit ? 0.45 : 0), 5, delta);
    g.rotation.y = place.ry + Math.sin(t * 0.3 + index) * 0.03;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, BASE_SCALE * (lit ? 1.05 : 1), 6, delta));
    imageMat.current?.color.lerp(lit ? LIT : DIM, 0.1);
  });

  return (
    <group
      ref={group}
      position={[place.x, place.y, place.z]}
      rotation={[0, place.ry, place.rz]}
      scale={BASE_SCALE}
      onPointerOver={(e) => {
        e.stopPropagation();
        onActive(index);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        onActive(-1);
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        e.stopPropagation();
        window.open(video.video_url, "_blank", "noopener,noreferrer");
      }}
    >
      {/* soft light bloom behind the frame */}
      <mesh position={[0, 0, -0.12]}>
        <planeGeometry args={[3.4, 4.4]} />
        <meshBasicMaterial map={glow} color={index % 4 === 3 ? "#A31C1B" : "#39C95A"} transparent opacity={lit ? 0.5 : 0.26} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <RoundedBox args={[1.4, 2.3, 0.07]} radius={0.06} smoothness={3}>
        <meshStandardMaterial color="#232A25" roughness={0.5} metalness={0.2} />
      </RoundedBox>
      <Sprockets />
      <mesh position={[0, 0, 0.037]}>
        <planeGeometry args={[FRAME_W, FRAME_H]} />
        <meshBasicMaterial ref={imageMat} map={texture} color="#BDBDBD" toneMapped={false} />
      </mesh>
    </group>
  );
}

// Two rails of film perforations threading through every frame.
function Rails({ count }) {
  const ref = useRef(null);

  const matrices = useMemo(() => {
    const pts = [new THREE.Vector3(0, 0, 4)];
    for (let i = 0; i < count; i += 1) {
      const p = placement(i);
      pts.push(new THREE.Vector3(p.x, p.y, p.z));
    }
    pts.push(new THREE.Vector3(0, 0, placement(count - 1).z - 8));
    const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
    const samples = (pts.length - 1) * 16;
    const dummy = new THREE.Object3D();
    const tangent = new THREE.Vector3();
    const side = new THREE.Vector3();
    const out = [];
    for (let k = 0; k <= samples; k += 1) {
      const u = k / samples;
      const point = curve.getPoint(u);
      curve.getTangent(u, tangent);
      side.set(tangent.z, 0, -tangent.x).normalize();
      for (const s of [-1, 1]) {
        dummy.position.copy(point).addScaledVector(side, s * 1.08);
        dummy.updateMatrix();
        out.push(dummy.matrix.clone());
      }
    }
    return out;
  }, [count]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
  }, [matrices]);

  return (
    <instancedMesh key={matrices.length} ref={ref} args={[undefined, undefined, matrices.length]}>
      <planeGeometry args={[0.06, 0.1]} />
      <meshBasicMaterial color="#6BDD86" transparent opacity={0.5} />
    </instancedMesh>
  );
}

// Projector dust: sparse motes spread along the whole path.
function Dust({ count }) {
  const ref = useRef(null);
  const positions = useMemo(() => {
    const total = 150;
    const data = new Float32Array(total * 3);
    const zMin = placement(count - 1).z - 8;
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < total; i += 1) {
      data[i * 3] = (rand() - 0.5) * 10;
      data[i * 3 + 1] = (rand() - 0.5) * 6;
      data[i * 3 + 2] = 3 + rand() * (zMin - 3);
    }
    return data;
  }, [count]);

  useFrame((state) => {
    if (ref.current) ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.15) * 0.15;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.035} color="#6BDD86" transparent opacity={0.45} sizeAttenuation depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function Rig({ progress, count }) {
  const lights = useRef(null);
  const endZ = Math.min(0, placement(count - 1).z + 3);

  useFrame((state, delta) => {
    const { camera, pointer, clock } = state;
    const intro = easeOut(Math.min(clock.elapsedTime / 2.4, 1));
    const targetZ = endZ * progress.current + (1 - intro) * 1.8;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 5, delta);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.55, 3, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, pointer.y * 0.3, 3, delta);
    camera.lookAt(camera.position.x * 0.4 + pointer.x * 0.5, camera.position.y * 0.4 + pointer.y * 0.3, camera.position.z - 6);
    lights.current?.position.copy(camera.position);
  });

  return (
    <group ref={lights}>
      <pointLight position={[2.5, 2.5, 0.5]} intensity={55} distance={16} color="#E6FFEC" />
      <pointLight position={[-3, -1.5, -1]} intensity={28} distance={12} color="#39C95A" />
    </group>
  );
}

function Stage({ frames, active, onActive, progress }) {
  const glow = useMemo(() => makeGlowTexture(), []);
  useEffect(() => () => glow.dispose(), [glow]);

  return (
    <>
      <fog attach="fog" args={["#171717", 5, 21]} />
      <ambientLight intensity={0.5} color="#1B5A2E" />
      <Rig progress={progress} count={frames.length} />
      <Rails count={frames.length} />
      {frames.map((video, i) => (
        <Frame key={video.youtube_video_id} video={video} index={i} lit={active === i} onActive={onActive} glow={glow} />
      ))}
      <Dust count={frames.length} />
    </>
  );
}

export default function HeroScene({ frames, progress }) {
  const [active, setActive] = useState(-1);
  const [inView, setInView] = useState(true);
  const rootRef = useRef(null);

  // Stop rendering once the hero has scrolled out of view.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={rootRef} className="hero-stage">
      <div className="hero-stage-canvas" aria-hidden="true">
        <Canvas
          dpr={[1, 1.6]}
          camera={{ position: [0, 0, 1.8], fov: 50, near: 0.1, far: 60 }}
          frameloop={inView ? "always" : "never"}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
          <Stage frames={frames} active={active} onActive={setActive} progress={progress} />
        </Canvas>
      </div>

      {/* Real, keyboard-reachable links for the frames shown in 3D. */}
      <ul className="hero-stage-list">
        {frames.slice(0, 3).map((video, i) => (
          <li key={video.youtube_video_id}>
            <a
              href={video.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className={active === i ? "is-active" : undefined}
              aria-label={`${video.title} (opens on YouTube)`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(-1)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(-1)}
            >
              <Play size={12} fill="currentColor" aria-hidden="true" />
              <span>{video.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
