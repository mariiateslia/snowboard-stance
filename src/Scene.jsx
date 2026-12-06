import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, Line, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { BOARD, TOP_Y, createBoardGeometries, insertPositions, usedInserts } from './board.js';

const MODEL_URL = `${import.meta.env.BASE_URL}binding.glb`;
const BINDING_SCALE = 0.27;
const SHELL = new THREE.Color('#eef3f8');
const STRAP = new THREE.Color('#4b5768');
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

/**
 * The holes a binding is screwed into, drawn in the accent colour on top of everything,
 * so you can still see them through the binding.
 */
function UsedInserts({ points }) {
  return points.map(([x, z]) => (
    <group key={`${x}:${z}`} position={[x, TOP_Y + 0.001, z]} rotation-x={-Math.PI / 2}>
      <mesh renderOrder={10}>
        <ringGeometry args={[0.0062, 0.0085, 28]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.9} depthTest={false} depthWrite={false} />
      </mesh>
      <mesh renderOrder={10}>
        <circleGeometry args={[0.0042, 20]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.9} depthTest={false} depthWrite={false} />
      </mesh>
    </group>
  ));
}

function Board() {
  const { top, base } = useMemo(createBoardGeometries, []);
  const inserts = useMemo(insertPositions, []);
  return (
    <group>
      <mesh geometry={top} receiveShadow>
        <meshStandardMaterial color="#f6f9fc" roughness={0.55} />
      </mesh>
      <mesh geometry={base}>
        <meshStandardMaterial color="#13203a" roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
      {inserts.map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, TOP_Y + 0.0004, z]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.0042, 20]} />
          <meshStandardMaterial color="#c3cedb" roughness={0.5} />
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
function Binding({ side, role, angle, nose, xM, geometry, reduced, intro, labels }) {
  const group = useRef();
  const turn = useRef();
  const lift = useRef();
  const arc = useRef();
  const wedge = useRef();
  const s = useRef({ x: xM, theta: 0, drop: 1, shown: -1 });
  const { invalidate, camera, size } = useThree();

  useFrame((_, dt) => {
    const st = s.current;
    const lambda = reduced ? 1000 : 7;
    // toe direction = (nose·sin α, 0, cos α)
    let moving = approach(st, 'x', xM, lambda, dt);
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
      <Line points={[[0, 0.0003, -GUIDE_R], [0, 0.0003, GUIDE_R]]} color="#8394a9" lineWidth={1} dashed dashSize={0.012} gapSize={0.009} />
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

const HOME_EL = 52 * DEG;
const TARGET = new THREE.Vector3(0, 0.02, 0.05);

/**
 * Camera on a sphere around the board. Drag (mouse or finger) turns it all the way round
 * and tilts it from just under the board to almost straight down. Release keeps a little
 * momentum that settles without overshoot. `view.reset()` eases it home.
 */
function Rig({ intro, reduced, view, onMoved }) {
  const { camera, size, invalidate, gl } = useThree();
  const s = useRef({ az: 0, el: 74 * DEG, k: 1.25, vAz: 0, vEl: 0, drag: null, homing: false });

  useEffect(() => {
    const el = gl.domElement;
    el.style.touchAction = 'none';
    el.style.cursor = 'grab';
    const down = (e) => {
      if (!intro.current) return;
      el.setPointerCapture(e.pointerId);
      s.current.drag = { x: e.clientX, y: e.clientY, t: performance.now() };
      s.current.homing = false;
      el.style.cursor = 'grabbing';
      onMoved?.();
    };
    const move = (e) => {
      const st = s.current;
      if (!st.drag) return;
      const now = performance.now();
      const dx = e.clientX - st.drag.x;
      const dy = e.clientY - st.drag.y;
      const dt = Math.max(1, now - st.drag.t) / 1000;
      const dAz = -dx * 0.009;
      const dEl = dy * 0.007;
      st.az += dAz;
      st.el = THREE.MathUtils.clamp(st.el + dEl, 6 * DEG, 85 * DEG);
      st.vAz = dAz / dt;
      st.vEl = dEl / dt;
      st.drag = { x: e.clientX, y: e.clientY, t: now };
      invalidate();
    };
    const up = (e) => {
      if (!s.current.drag) return;
      if (performance.now() - s.current.drag.t > 80) { s.current.vAz = 0; s.current.vEl = 0; }
      s.current.drag = null;
      el.style.cursor = 'grab';
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      invalidate();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [gl, intro, invalidate, onMoved]);

  useEffect(() => {
    if (!view) return;
    view.current = {
      reset: () => {
        const st = s.current;
        st.az = Math.atan2(Math.sin(st.az), Math.cos(st.az)); // shortest way home
        st.vAz = 0; st.vEl = 0; st.homing = true;
        invalidate();
      },
    };
  }, [view, invalidate]);

  useFrame((_, dt) => {
    const st = s.current;
    const aspect = size.width / size.height;
    const vfov = camera.fov * DEG;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const fitW = (aspect < 1.4 ? 1.86 : 2.05) / 2 / Math.tan(hfov / 2); // board plus nose label
    const fitH = 0.95 / 2 / Math.tan(vfov / 2);
    const d = Math.max(fitW, fitH);
    let moving = false;
    const lambda = reduced ? 1000 : 2.6;
    if (intro.current && !st.drag) {
      if (st.homing) {
        moving = approach(st, 'az', 0, reduced ? 1000 : 4, dt);
        moving = approach(st, 'el', HOME_EL, reduced ? 1000 : 4, dt) || moving;
        if (!moving) st.homing = false;
      } else if (st.k !== 1) {
        moving = approach(st, 'el', HOME_EL, lambda, dt);
      }
      moving = approach(st, 'k', 1, lambda, dt) || moving;
      // momentum after release, fading out
      if (Math.abs(st.vAz) > 0.01 || Math.abs(st.vEl) > 0.01) {
        st.az += st.vAz * dt;
        st.el = THREE.MathUtils.clamp(st.el + st.vEl * dt, 6 * DEG, 85 * DEG);
        const f = Math.exp(-5 * dt);
        st.vAz *= f; st.vEl *= f;
        moving = true;
      }
    }
    const r = d * st.k;
    camera.position.set(
      TARGET.x + Math.sin(st.az) * Math.cos(st.el) * r,
      TARGET.y + Math.sin(st.el) * r,
      TARGET.z + Math.cos(st.az) * Math.cos(st.el) * r,
    );
    camera.lookAt(TARGET);
    camera.updateMatrixWorld();
    if (moving) invalidate();
  }, -1); // before the label pass
  return null;
}

function Bindings({ lead, front, back, mount, reduced, intro, labels, onReady }) {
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
      xM={(side * mount[roleOf(side)].centerCm) / 100}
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
export default function Scene({ lead, front, back, mount, reduced, labels, onReady, view, onMoved }) {
  const intro = useRef(false);
  const nose = lead === 'regular' ? 1 : -1;
  const used = useMemo(
    () => [...usedInserts(nose, mount.front.centerCm), ...usedInserts(-nose, mount.back.centerCm)],
    [nose, mount.front.centerCm, mount.back.centerCm],
  );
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
      <Rig intro={intro} reduced={reduced} view={view} onMoved={onMoved} />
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
      <UsedInserts points={used} />
      <Suspense fallback={null}>
        <Bindings lead={lead} front={front} back={back} mount={mount} reduced={reduced} intro={intro} labels={labels} onReady={onReady} />
      </Suspense>
      <ContactShadows position={[0, -0.003, 0]} scale={[2.2, 0.8]} resolution={512} blur={2.4} far={0.5} opacity={0.32} color="#22385a" />
    </Canvas>
  );
}

useGLTF.preload(MODEL_URL);
