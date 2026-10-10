"use client";

import dynamic from "next/dynamic";
import { Component, ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Focus, Grid2X2, Layers, Pause, Play, RotateCcw, ArrowRight, Network, Move, Check } from "lucide-react";
import { getRelatedTracks, getTrack, tracks, TrackId } from "@/data/research";
import type { CameraCommand } from "./ProductScene";

const Scene = dynamic(() => import("./ProductScene"), { ssr: false, loading: () => <span className="scene-loading" role="status">加载协议空间…</span> });

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function StaticTopology({ selected, onSelect }: { selected: TrackId; onSelect: (id: TrackId) => void }) {
  return <div className="static-topology" aria-label="静态协议拓扑">
    <div className="static-hub"><Network size={30} /><strong>P0</strong><span>协议枢纽</span></div>
    <div className="static-nodes">{tracks.map((track) => <button key={track.id} className={selected === track.id ? "static-node selected" : "static-node"} style={{ "--track-color": track.color } as React.CSSProperties} aria-pressed={selected === track.id} onClick={() => onSelect(track.id)}><span>{track.index} / {track.role}</span><strong>{track.title}</strong><small>{track.label}</small></button>)}</div>
  </div>;
}

export default function ProtocolExplorer({ selected, onSelect, onRevealResearch }: { selected: TrackId; onSelect: (id: TrackId) => void; onRevealResearch: (id: TrackId) => void }) {
  const [webgl, setWebgl] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<"3d" | "static">("3d");
  const [lowQuality, setLowQuality] = useState(true);
  const [paused, setPaused] = useState(true);
  const [cameraInteractive, setCameraInteractive] = useState(false);
  const [visible, setVisible] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [cameraCommand, setCameraCommand] = useState<CameraCommand>({ view: "overview", revision: 0 });
  const region = useRef<HTMLDivElement>(null);
  const track = getTrack(selected);
  const fail = useCallback(() => setFailed(true), []);
  const sceneReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    try {
      const context = canvas.getContext("webgl2") || canvas.getContext("webgl");
      setWebgl(!!context);
      if (!context) setFailed(true);
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch { setFailed(true); }
    const mobile = window.matchMedia("(max-width: 680px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setLowQuality(mobile.matches || motion.matches);
    setPaused(motion.matches);
    setReducedMotion(motion.matches);
    const motionChanged = () => { setReducedMotion(motion.matches); if (motion.matches) { setPaused(true); setLowQuality(true); } };
    const visibilityChanged = () => setHidden(document.hidden);
    motion.addEventListener("change", motionChanged);
    document.addEventListener("visibilitychange", visibilityChanged);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "120px" });
    if (region.current) observer.observe(region.current);
    return () => { observer.disconnect(); motion.removeEventListener("change", motionChanged); document.removeEventListener("visibilitychange", visibilityChanged); };
  }, []);

  const command = (view: CameraCommand["view"]) => setCameraCommand((current) => ({ view, revision: current.revision + 1 }));
  const select = (id: TrackId) => { onSelect(id); if (cameraCommand.view === "focus") command("focus"); };
  const sceneActive = mode === "3d" && webgl && !failed;
  const retry = () => {
    const canvas = document.createElement("canvas");
    try {
      const context = canvas.getContext("webgl2");
      if (context) { setWebgl(true); setFailed(false); setReady(false); context.getExtension("WEBGL_lose_context")?.loseContext(); }
    } catch { setFailed(true); }
  };

  return <div className="protocol-explorer" ref={region}>
    <div className="explorer-toolbar">
      <div className="mode-control" role="group" aria-label="网络视图"><button type="button" aria-pressed={mode === "3d" && !failed} title={failed ? "重试 3D 场景" : "设施视图"} onClick={() => { setMode("3d"); if (failed) retry(); }}>3D</button><button type="button" aria-pressed={mode === "static" || failed} onClick={() => setMode("static")}>拓扑</button></div>
      <div className="camera-tools" role="group" aria-label="镜头控制">
        <button type="button" title="总览镜头" aria-label="总览镜头" disabled={!sceneActive} onClick={() => command("overview")}><RotateCcw size={18} /></button>
        <button type="button" title="俯视镜头" aria-label="俯视镜头" disabled={!sceneActive} onClick={() => command("top")}><Grid2X2 size={18} /></button>
        <button type="button" title="聚焦选中节点" aria-label="聚焦选中节点" disabled={!sceneActive} onClick={() => command("focus")}><Focus size={18} /></button>
        <button type="button" className={cameraInteractive ? "camera-mode active" : "camera-mode"} title="切换镜头拖动" aria-label="切换镜头拖动" aria-pressed={cameraInteractive} disabled={!sceneActive} onClick={() => setCameraInteractive(!cameraInteractive)}><Move size={18} /></button>
        <button type="button" title={paused ? "播放场景" : "暂停场景"} aria-label={paused ? "播放场景" : "暂停场景"} aria-pressed={paused} disabled={!sceneActive} onClick={() => setPaused(!paused)}>{paused ? <Play size={18} /> : <Pause size={18} />}</button>
      </div>
      <label className="quality-control"><Layers size={15} /><select aria-label="场景画质" value={lowQuality ? "low" : "standard"} onChange={(event) => { setReady(false); setLowQuality(event.target.value === "low"); }}><option value="standard">标准画质</option><option value="low">低画质</option></select></label>
    </div>
    <div className="explorer-world">
      <div className={cameraInteractive ? "scene-surface is-interactive" : "scene-surface"}>
        {sceneActive ? <SceneBoundary onFailure={fail}><Scene key={lowQuality ? "low" : "standard"} selected={selected} onSelect={select} lowQuality={lowQuality} paused={paused || !visible || hidden} reducedMotion={reducedMotion} cameraInteractive={cameraInteractive} cameraCommand={cameraCommand} onFailure={fail} onReady={sceneReady} />{!ready && <span className="scene-loading" role="status">准备协议空间…</span>}</SceneBoundary> : <StaticTopology selected={selected} onSelect={select} />}
        <span className="scene-caption">{failed ? "WebGL 不可用 · 静态拓扑" : sceneActive ? "研究实验空间" : "研究拓扑"}</span>
      </div>
      <aside className="node-detail" aria-label="选中节点研究内容" style={{ "--track-color": track.color } as React.CSSProperties}>
        <span className="detail-kicker">{track.index} / {track.role}</span>
        <div aria-live="polite" aria-atomic="true"><h2>{track.title}</h2><p>{track.description}</p></div>
        <ul>{track.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
        <div className="related-nodes"><span>相关研究</span>{getRelatedTracks(selected).map((related) => <button type="button" key={related.id} onClick={() => select(related.id)}>{related.title}<ArrowRight size={14} /></button>)}</div>
        <a className="research-link" href={`#research-${selected}`} onClick={() => onRevealResearch(selected)}>查看研究领域 <ArrowRight size={17} /></a>
      </aside>
    </div>
    <div className="node-selector" role="group" aria-label="研究节点选择">{tracks.map((item) => <button type="button" key={item.id} style={{ "--track-color": item.color } as React.CSSProperties} aria-pressed={selected === item.id} onClick={() => select(item.id)}><span>{item.index}</span>{item.title}{selected === item.id ? <Check size={14} /> : <i />}</button>)}</div>
    <p className="data-disclosure">概念研究网络 · 演示数据</p>
  </div>;
}
