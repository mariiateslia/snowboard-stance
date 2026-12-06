import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, Line, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { BOARD, TOP_Y, createBoardGeometries, insertPositions } from './board.js';

const MODEL_URL = `${import.meta.env.BASE_URL}binding.glb`;
const BINDING_SCALE = 0.27;
const SHELL = new THREE.Color('#f2f0eb');
const STRAP = new THREE.Color('#5d5b57');
const ACCENT = '#ff5a1f';
const DEG = Math.PI / 180;
const GUIDE_R = 0.235;

// Exponential smoothing: calm, no overshoot. Returns true while still moving.
function approach(obj, key, target, lambda, dt) {
  const next = THREE.MathUtils.damp(obj[key], target, lambda, dt);
  const moving = Math.abs(next - target) > 1e-4;
  obj[key] = moving ? next : target;
  return moving;
}

/** Writes a DOM label's position from a world point (labels live outside the canvas). */
const _v = new THREE.Vector3();
function placeLabel(el, x, y, z, camera, size) {
  if (!el) return;
  _v.set(x, y, z).project(camera);
  const sx = ((_v.x + 1) / 2) * size.width;
  const sy = ((1 - _v.y) / 2) * size.height;
  el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
}

function Board() {
  const { top, base } = useMemo(createBoardGeometries, []);
  const inserts = useMemo(insertPositions, []);
  return (
    <group>
      <mesh geometry={top} receiveShadow>
        <meshStandardMaterial color="#f8f7f3" roughness={0.55} />
      </mesh>
      <mesh geometry={base}>
        <meshStandardMaterial color="#1d1d1c" roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
      {inserts.map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, TOP_Y + 0.0004, z]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.0042, 20]} />
          <meshStandardMaterial color="#cfccc5" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function useBindingGeometry() {
  const { scene } = useGLTF(MODEL_URL);
  return useMemo(() => {
    let geo;
    scene.traverse((o) => { if (o.isMesh && !geo) geo = o.geometry.clone(); });
    const col = geo.getAttribute('color');
    const out = new Float32Array(col.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < col.count; i++) {
      c.copy(STRAP).lerp(SHELL, col.getX(i));
      out.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
    return geo;
  }, [scene]);
}

function arcPositions(theta, r, segments = 40) {
  const out = [];
  for (let i = 0; i <= segments; i++) {
    const a = (theta * i) / segments;
    out.push(Math.sin(a) * r, 0, Math.cos(a) * r);
  }
  return out;
}

/** One binding plus its angle guide. `side` is +1 (right end) or −1 (left end). */
function Binding({ side, role, angle, nose, widthM, geometry, reduced, intro, labels }) {
  const group = useRef();
  const turn = useRef();
  const lift = useRef();
  const arc = useRef();
  const wedge = useRef();
  const s = useRef({ x: (side * widthM) / 2, theta: 0, drop: 1, shown: -1 });
  const { invalidate, camera, size } = useThree();

  useFrame((_, dt) => {
    const st = s.current;
    const lambda = reduced ? 1000 : 7;
    // toe direction = (nose·sin α, 0, cos α)
    let moving = approach(st, 'x', (side * widthM) / 2, lambda, dt);
    moving = approach(st, 'theta', nose * angle * DEG, lambda, dt) || moving;
    if (intro.current) moving = approach(st, 'drop', 0, reduced ? 1000 : 4, dt) || moving;

    group.current.position.set(st.x, TOP_Y + 0.0008, 0);
    turn.current.rotation.y = st.theta;
    lift.current.position.y = st.drop * 0.12;

    if (st.shown !== st.theta) {
      arc.current.geometry.setPositions(arcPositions(st.theta, GUIDE_R));
      wedge.current.geometry.dispose();
      wedge.current.geometry = new THREE.CircleGeometry(GUIDE_R, 40, -Math.PI / 2 + Math.min(0, st.theta), Math.abs(st.theta) || 1e-4);
      st.shown = st.theta;
    }
    const r = GUIDE_R + 0.055;
    placeLabel(labels.current[role], st.x + Math.sin(st.theta) * r, TOP_Y, Math.cos(st.theta) * r, camera, size);
    if (moving) invalidate();
  });

  return (
    <group ref={group}>
      <group ref={turn}>
        <group ref={lift}>
          <mesh geometry={geometry} rotation-y={Math.PI / 2} scale={BINDING_SCALE} position-y={0.5 * BINDING_SCALE} castShadow>
            <meshStandardMaterial vertexColors roughness={0.7} />
          </mesh>
        </group>
        <Line points={[[0, 0.0005, -GUIDE_R], [0, 0.0005, GUIDE_R]]} color={ACCENT} lineWidth={1.5} />
      </group>
      <Line points={[[0, 0.0003, -GUIDE_R], [0, 0.0003, GUIDE_R]]} color="#8f8d87" lineWidth={1} dashed dashSize={0.012} gapSize={0.009} />
      <Line ref={arc} points={[[0, 0, GUIDE_R], [0, 0, GUIDE_R]]} position-y={0.0005} color={ACCENT} lineWidth={2} />
      <mesh ref={wedge} rotation-x={-Math.PI / 2} position-y={0.0002} renderOrder={1}>
        <circleGeometry args={[GUIDE_R, 8, 0, 0.0001]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.16} depthWrite={false} />
      </mesh>
    </group>
  );
}

function NoseLabels({ nose, labels }) {
  const { camera, size } = useThree();
  useFrame(() => {
    const x = BOARD.length / 2 + 0.08;
    placeLabel(labels.current.noseRight, x, BOARD.kick, 0, camera, size);
    placeLabel(labels.current.noseLeft, -x, BOARD.kick, 0, camera, size);
  });
  return null;
}

function Rig({ intro, reduced }) {
  const { camera, size, invalidate } = useThree();
  const s = useRef({ el: 74 * DEG, k: 1.25 });
  useFrame((_, dt) => {
    const aspect = size.width / size.height;
    const vfov = camera.fov * DEG;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const fitW = (aspect < 1.4 ? 1.86 : 2.05) / 2 / Math.tan(hfov / 2); // board plus nose label
    const fitH = 0.95 / 2 / Math.tan(vfov / 2);
    const d = Math.max(fitW, fitH);
    let moving = false;
    if (intro.current) {
      const lambda = reduced ? 1000 : 2.6;
      moving = approach(s.current, 'el', 52 * DEG, lambda, dt);
      moving = approach(s.current, 'k', 1, lambda, dt) || moving;
    }
    const r = d * s.current.k;
    camera.position.set(0, Math.sin(s.current.el) * r, Math.cos(s.current.el) * r);
    camera.lookAt(0, 0.02, 0.05);
    camera.updateMatrixWorld();
    if (moving) invalidate();
  }, -1); // before the label pass
  return null;
}

function Bindings({ lead, front, back, widthCm, reduced, intro, labels, onReady }) {
  const geometry = useBindingGeometry();
  const nose = lead === 'regular' ? 1 : -1;
  const roleOf = (side) => (side === nose ? 'front' : 'back');
  useEffect(() => { onReady?.(); }, [onReady]);
  return [1, -1].map((side) => (
    <Binding
      key={side}
      side={side}
      role={roleOf(side)}
      angle={roleOf(side) === 'front' ? front : back}
      nose={nose}
      widthM={widthCm / 100}
      geometry={geometry}
      reduced={reduced}
      intro={intro}
      labels={labels}
    />
  ));
}

function IntroGate({ intro }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const t = setTimeout(() => { intro.current = true; invalidate(); }, 150);
    return () => clearTimeout(t);
  }, [intro, invalidate]);
  return null;
}

/** `labels` is a ref to { front, back, noseLeft, noseRight } DOM nodes laid over the canvas. */
export default function Scene({ lead, front, back, widthCm, reduced, labels, onReady }) {
  const intro = useRef(false);
  return (
    <Canvas
      className="scene"
      frameloop="demand"
      shadows
      dpr={[1, 2]}
      camera={{ fov: 28, near: 0.05, far: 20, position: [0, 3, 2] }}
      gl={{ antialias: true, alpha: true }}
      fallback={<div className="scene-fallback">3D preview needs WebGL.</div>}
      aria-hidden="true"
    >
      <Rig intro={intro} reduced={reduced} />
      <IntroGate intro={intro} />
      <NoseLabels nose={lead === 'regular' ? 1 : -1} labels={labels} />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[0.9, 3.2, 1.6]}
        intensity={1.1}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={6}
        shadow-bias={-0.0004}
        shadow-camera-left={-1}
        shadow-camera-right={1}
        shadow-camera-top={0.6}
        shadow-camera-bottom={-0.6}
      />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.4} position={[0, 4, 1]} rotation-x={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={0.8} position={[-4, 1.5, 2]} rotation-y={Math.PI / 2.4} scale={[4, 2, 1]} />
        <Lightformer form="rect" intensity={0.6} position={[4, 1, -2]} rotation-y={-Math.PI / 2} scale={[4, 2, 1]} />
      </Environment>
      <Board />
      <Suspense fallback={null}>
        <Bindings lead={lead} front={front} back={back} widthCm={widthCm} reduced={reduced} intro={intro} labels={labels} onReady={onReady} />
      </Suspense>
      <ContactShadows position={[0, -0.003, 0]} scale={[2.2, 0.8]} resolution={512} blur={2.4} far={0.5} opacity={0.32} color="#3b3a36" />
    </Canvas>
  );
}

useGLTF.preload(MODEL_URL);
