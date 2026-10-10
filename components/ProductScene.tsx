"use client";

import { Grid, Html, OrbitControls } from "@react-three/drei";
import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { getTrack, tracks, TrackId } from "@/data/research";

export type CameraCommand = { view: "overview" | "top" | "focus"; revision: number };
export type SceneProps = { selected: TrackId; onSelect: (id: TrackId) => void; lowQuality: boolean; paused: boolean; reducedMotion: boolean; cameraInteractive: boolean; cameraCommand: CameraCommand; onFailure: () => void; onReady: () => void };
type ControlHandle = { target: THREE.Vector3; update: () => void };

function Block({ position = [0, 0, 0], size, color = "#70858e", metalness = 0.35 }: { position?: [number, number, number]; size: [number, number, number]; color?: string; metalness?: number }) {
  return <mesh position={position} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} metalness={metalness} roughness={0.42} /></mesh>;
}

function ResearchModule({ id, selected, onSelect, paused, lowQuality }: { id: TrackId; selected: boolean; onSelect: (id: TrackId) => void; paused: boolean; lowQuality: boolean }) {
  const track = getTrack(id);
  const [hovered, setHovered] = useState(false);
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, delta) => { if (rotor.current && !paused) rotor.current.rotation.y += delta * (id === "ai" ? 0.45 : 0.2); });
  function select(event: ThreeEvent<MouseEvent>) { event.stopPropagation(); onSelect(id); }
  return <group position={[...track.position]} onClick={select} onPointerOver={(event) => { event.stopPropagation(); setHovered(true); }} onPointerOut={() => setHovered(false)}>
    <Block position={[0, 0.12, 0]} size={[2.65, 0.24, 2.65]} color={selected ? "#f4f8f6" : "#c4d0d4"} />
    <mesh position={[0, 0.255, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.12, 1.2, lowQuality ? 24 : 64]} /><meshBasicMaterial color={track.color} transparent opacity={selected ? 1 : 0.35} side={THREE.DoubleSide} /></mesh>
    {id === "contract" && <>
      {[-0.6, 0, 0.6].map((x, index) => <group key={x} position={[x, 0, -0.12]}>
        <Block position={[0, 1.16 + index * 0.12, 0]} size={[0.44, 1.8 + index * 0.24, 0.9]} color="#667e87" />
        <Block position={[0, 1.16 + index * 0.12, 0.47]} size={[0.4, 1.68 + index * 0.24, 0.025]} color="#263e49" />
        {Array.from({ length: 6 }, (_, n) => <group key={n}><Block position={[0, 0.5 + n * 0.25, 0.48]} size={[0.34, 0.15, 0.06]} color="#36444c" /><mesh position={[0.11, 0.5 + n * 0.25, 0.52]}><boxGeometry args={[0.035, 0.05, 0.02]} /><meshBasicMaterial color={track.color} /></mesh></group>)}
      </group>)}
    </>}
    {id === "dao" && <>
      <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.85, 1, 0.45, 8]} /><meshStandardMaterial color="#cad7db" metalness={0.4} roughness={0.4} /></mesh>
      {Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return <group key={i} position={[Math.cos(a) * 0.76, 0.93, Math.sin(a) * 0.76]}><Block size={[0.22, 0.72, 0.22]} /><mesh position={[0, 0.4, 0]}><boxGeometry args={[0.25, 0.055, 0.25]} /><meshBasicMaterial color={track.color} /></mesh></group>; })}
      <group ref={rotor} position={[0, 1.65, 0]}><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.55, 0.055, 8, lowQuality ? 24 : 64]} /><meshStandardMaterial color={track.color} emissive={track.color} emissiveIntensity={0.25} /></mesh><Block size={[0.28, 0.28, 0.28]} color={track.color} /></group>
    </>}
    {id === "asset" && <>
      <Block position={[0, 0.8, 0]} size={[1.48, 1.05, 1.48]} color="#e7eef0" />
      <Block position={[0, 1.37, 0]} size={[1.62, 0.12, 1.62]} color="#97adb6" />
      <group ref={rotor} position={[0, 1.95, 0]}><mesh castShadow><octahedronGeometry args={[0.55]} /><meshStandardMaterial color={track.color} emissive={track.color} emissiveIntensity={0.16} metalness={0.6} roughness={0.28} /></mesh><mesh><octahedronGeometry args={[0.74]} /><meshBasicMaterial color={track.color} wireframe /></mesh></group>
      {[-0.45, 0, 0.45].map((x) => <Block key={x} position={[x, 0.82, 0.76]} size={[0.12, 0.72, 0.05]} color={track.color} />)}
    </>}
    {id === "ai" && <>
      <Block position={[0, 0.52, 0]} size={[1.64, 0.55, 1.64]} color="#cad4dc" />
      {Array.from({ length: 5 }, (_, i) => <Block key={i} position={[0, 0.88 + i * 0.17, 0]} size={[1.35 - i * 0.1, 0.08, 1.35 - i * 0.1]} color={i % 2 ? "#91a7b0" : "#526a79"} />)}
      <group ref={rotor} position={[0, 1.92, 0]}>{[-1, 1].flatMap((x) => [-1, 1].map((z) => <Block key={`${x}:${z}`} position={[x * 0.3, 0, z * 0.3]} size={[0.26, 0.26, 0.26]} color={track.color} />))}<mesh><torusGeometry args={[0.56, 0.022, 8, 40]} /><meshBasicMaterial color={track.color} /></mesh></group>
    </>}
    <Html position={[0, 2.95, 0]} center zIndexRange={[10, 0]}><button data-node-id={id} className={`scene-label ${selected ? "selected" : ""} ${selected || hovered ? "expanded" : "marker"}`} style={{ "--track-color": track.color } as React.CSSProperties} onClick={() => onSelect(id)} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} tabIndex={-1} aria-hidden="true"><span>{track.index}</span>{selected || hovered ? track.title : null}</button></Html>
  </group>;
}

function Bridge({ destination, color, paused }: { destination: readonly number[]; color: string; paused: boolean }) {
  const packet = useRef<THREE.Mesh>(null);
  const progress = useRef(0);
  const start = useMemo(() => new THREE.Vector3(0, 0.43, 0), []);
  const end = useMemo(() => new THREE.Vector3(destination[0], 0.43, destination[2]), [destination]);
  const mid = useMemo(() => start.clone().lerp(end, 0.5), [start, end]);
  const length = start.distanceTo(end);
  useFrame((_, delta) => { if (!paused && packet.current) { progress.current = (progress.current + delta * 0.16) % 1; packet.current.position.lerpVectors(start, end, progress.current); } });
  return <group>
    <mesh position={mid} rotation={[0, Math.atan2(end.x, end.z), 0]} receiveShadow><boxGeometry args={[0.28, 0.1, length]} /><meshStandardMaterial color="#53626b" metalness={0.75} roughness={0.4} /></mesh>
    <mesh position={[mid.x, 0.49, mid.z]} rotation={[0, Math.atan2(end.x, end.z), 0]}><boxGeometry args={[0.045, 0.02, length]} /><meshBasicMaterial color={color} /></mesh>
    <mesh ref={packet} position={start}><boxGeometry args={[0.16, 0.16, 0.16]} /><meshBasicMaterial color={color} /></mesh>
  </group>;
}

function CameraRig({ command, selected, reducedMotion, paused, cameraInteractive }: { command: CameraCommand; selected: TrackId; reducedMotion: boolean; paused: boolean; cameraInteractive: boolean }) {
  const { camera, controls, invalidate, size } = useThree();
  const desired = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  useEffect(() => {
    const p = getTrack(selectedRef.current).position;
    desired.current = command.view === "focus" ? { position: new THREE.Vector3(p[0] + 4.5, 4.8, p[2] + 6), target: new THREE.Vector3(p[0], 0.9, p[2]) } : command.view === "top" ? { position: new THREE.Vector3(0, 16, 0.2), target: new THREE.Vector3() } : { position: size.width / size.height < 1.4 ? new THREE.Vector3(11, 9, 13) : new THREE.Vector3(8, 6.5, 9), target: new THREE.Vector3(0, 0.7, 0) };
    invalidate();
  }, [command, invalidate, size.width, size.height]);
  useFrame((_, delta) => {
    if (!desired.current || !controls) return;
    const orbit = controls as unknown as ControlHandle;
    const factor = reducedMotion ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * 6);
    camera.position.lerp(desired.current.position, factor);
    orbit.target.lerp(desired.current.target, factor);
    orbit.update();
    if (camera.position.distanceTo(desired.current.position) < 0.01 && orbit.target.distanceTo(desired.current.target) < 0.01) desired.current = null;
    else invalidate();
  });
  return <OrbitControls makeDefault enabled={cameraInteractive} enablePan={false} enableDamping={!paused} minDistance={6} maxDistance={26} maxPolarAngle={Math.PI / 2 - 0.08} onStart={() => { desired.current = null; }} />;
}

function World({ selected, onSelect, lowQuality, paused, reducedMotion, cameraInteractive, cameraCommand, onFailure, onReady }: SceneProps) {
  const { gl } = useThree();
  const hub = useRef<THREE.Group>(null);
  const notified = useRef(false);
  useFrame(() => {
    if (!notified.current) { notified.current = true; requestAnimationFrame(onReady); }
  });
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => { event.preventDefault(); onFailure(); };
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, onFailure]);
  useFrame((_, delta) => { if (!paused && hub.current) hub.current.rotation.y += delta * 0.14; });
  return <>
    <color attach="background" args={["#e8edef"]} /><fog attach="fog" args={["#e8edef", 26, 58]} />
    <ambientLight intensity={1.3} /><hemisphereLight args={["#ffffff", "#97a6ad", 2]} />
    <directionalLight position={[5, 10, 7]} intensity={3.2} color="#fff6e8" castShadow={!lowQuality} shadow-mapSize={[1024, 1024]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} />
    <directionalLight position={[-7, 5, -8]} intensity={1.8} color="#edf7ff" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.21, 0]} receiveShadow><planeGeometry args={[120, 120]} /><meshStandardMaterial color="#d1dbde" metalness={0.1} roughness={0.8} /></mesh>
    <Grid position={[0, -0.2, 0]} args={[45, 45]} cellSize={1} cellThickness={0.4} cellColor="#afbec4" sectionSize={5} sectionThickness={0.8} sectionColor="#93a6b0" fadeDistance={25} fadeStrength={2} />
    <Block position={[0, -0.1, 0]} size={[12, 0.18, 10]} color="#e6edef" />
    <LabArchitecture />
    {tracks.map((track) => <Bridge key={track.id} destination={track.position} color={track.color} paused={paused} />)}
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow><cylinderGeometry args={[1.1, 1.4, 0.9, 8]} /><meshStandardMaterial color="#aebfc6" metalness={0.4} roughness={0.4} /></mesh>
    <group ref={hub} position={[0, 1.5, 0]}>
      {[0, 1, 2].map((i) => <mesh key={i} position={[0, i * 0.22, 0]} rotation={[0, i * Math.PI / 4, 0]} castShadow><boxGeometry args={[1.15, 0.1, 1.15]} /><meshStandardMaterial color={i === 1 ? "#d8ff3e" : "#6e8891"} metalness={0.7} roughness={0.28} /></mesh>)}
      <mesh position={[0, 0.7, 0]}><octahedronGeometry args={[0.4]} /><meshStandardMaterial color="#e5f3ed" emissive="#d8ff3e" emissiveIntensity={0.15} /></mesh>
    </group>
    {tracks.map((track) => <ResearchModule key={track.id} id={track.id} selected={selected === track.id} onSelect={onSelect} paused={paused} lowQuality={lowQuality} />)}
    <CameraRig command={cameraCommand} selected={selected} reducedMotion={reducedMotion} paused={paused} cameraInteractive={cameraInteractive} />
  </>;
}

export default function ProductScene(props: SceneProps) {
  return <Canvas style={{ touchAction: props.cameraInteractive ? "none" : "pan-y" }} shadows={!props.lowQuality} frameloop={props.paused ? "demand" : "always"} dpr={props.lowQuality ? 1 : [1, 1.5]} camera={{ position: [8, 6.5, 9], fov: 45, near: 0.1, far: 90 }} gl={{ antialias: !props.lowQuality, powerPreference: props.lowQuality ? "low-power" : "high-performance" }} fallback={<span>3D 暂不可用</span>} aria-label="协议实验空间"><World {...props} /></Canvas>;
}

function LabArchitecture() {
  return <group>
    <Block position={[0, 0.55, -5.2]} size={[11.8, 1.3, 0.22]} color="#bacbd1" />
    <Block position={[0, 1.3, -5.2]} size={[11.8, 0.09, 0.32]} color="#fafcfc" />
    {[-5.6, 5.6].map((x) => <group key={x}>
      <Block position={[x, 1.6, -5.2]} size={[0.13, 3.4, 0.13]} color="#93a5ad" />
      <Block position={[x, 0.5, 0]} size={[0.15, 1, 9.6]} color="#bccbd0" />
    </group>)}
    <Block position={[0, 3.3, -5.2]} size={[11.3, 0.14, 0.14]} color="#93a5ad" />
    {[-1.7, 1.7].map((x) => <group key={x} position={[x, 0, -4.1]}>
      <Block position={[0, 0.68, 0]} size={[1.65, 0.1, 0.85]} color="#fafcfc" />
      {[-0.65, 0.65].map((leg) => <Block key={leg} position={[leg, 0.24, 0]} size={[0.06, 0.78, 0.65]} color="#8097a1" />)}
      <Block position={[0, 1.04, -0.2]} size={[0.82, 0.56, 0.08]} color="#4b6470" />
      <Block position={[0, 1.04, -0.15]} size={[0.73, 0.44, 0.015]} color="#80b4bd" />
      {[0, 1, 2].map((line) => <Block key={line} position={[-0.1, 1.13 - line * 0.085, -0.13]} size={[0.4 + line * 0.06, 0.015, 0.01]} color="#dfedf0" />)}
    </group>)}
    {[-2.5, 0, 2.5].map((x) => <group key={x} position={[x, 0, 4.55]}>
      <Block position={[0, 0.25, 0]} size={[0.48, 0.5, 0.16]} color="#b9cbd1" />
      <Block position={[0, 0.5, 0]} size={[0.5, 0.035, 0.2]} color="#f7fbfb" />
    </group>)}
  </group>;
}
