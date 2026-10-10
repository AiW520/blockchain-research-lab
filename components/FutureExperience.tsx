"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Boxes, Code2, Cpu, Menu, Network, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { protocol, tracks, TrackId } from "@/data/research";
import ProtocolExplorer from "./ProtocolExplorer";

const icons = { contract: Code2, dao: Network, asset: Boxes, ai: Cpu };
const ease = [0.16, 1, 0.3, 1] as const;

export default function FutureExperience() {
  const reduce = useReducedMotion();
  const [menu, setMenu] = useState(false);
  const [selected, setSelected] = useState<TrackId>("contract");
  const [researchQuery, setResearchQuery] = useState("");
  const [researchFilter, setResearchFilter] = useState<"all" | TrackId>("all");
  const [pendingReveal, setPendingReveal] = useState<TrackId | null>(null);
  const filteredTracks = useMemo(() => tracks.filter((track) => {
    const haystack = `${track.title} ${track.label} ${track.description} ${track.topics.join(" ")}`.toLowerCase();
    return (researchFilter === "all" || track.id === researchFilter) && (!researchQuery.trim() || haystack.includes(researchQuery.trim().toLowerCase()));
  }), [researchFilter, researchQuery]);
  useEffect(() => {
    if (pendingReveal && filteredTracks.some((track) => track.id === pendingReveal)) {
      document.getElementById(`research-${pendingReveal}`)?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
      setPendingReveal(null);
    }
  }, [pendingReveal, filteredTracks, reduce]);
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMenu(false); };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);
  return <main>
    <a className="skip-link" href="#explore">跳到协议空间</a>
    <header className="nav-shell">
      <a className="brand" href="#top"><i />PROTOCOL <b>ZERO</b></a>
      <button className="menu-button" type="button" aria-label={menu ? "关闭导航" : "打开导航"} aria-controls="main-navigation" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={20} /> : <Menu size={20} />}</button>
      <nav id="main-navigation" aria-label="主导航" className={menu ? "nav-links is-open" : "nav-links"}>
        <a href="#research" onClick={() => setMenu(false)}>研究领域</a><a href="#network" onClick={() => setMenu(false)}>开放网络</a><a href="#about" onClick={() => setMenu(false)}>实验室</a><a className="nav-cta" href="#connect" onClick={() => setMenu(false)}>接入实验室 <ArrowRight size={17} /></a>
      </nav>
    </header>
    <section id="top" className="hero">
      <div className="hero-copy"><div><span className="section-index">区块链研究实验室 / 2026</span><h1>PROTOCOL ZERO<span>代码、共识与可验证的智能</span></h1></div><p>从协议底层出发，<br />研究数字世界的信任与协作。</p></div>
      <div id="explore" tabIndex={-1}><ProtocolExplorer selected={selected} onSelect={setSelected} onRevealResearch={(id) => { setResearchQuery(""); setResearchFilter("all"); setPendingReveal(id); }} /></div>
      <div className="hero-bottom"><span>上海 / 开放研究</span><a href="#research">研究目录 <ArrowRight size={15} /></a><span>PROTOCOL ZERO LAB</span></div>
    </section>
    <section id="research" className="research-section section-pad">
      <div className="section-heading"><div><span className="section-index">01 / 研究目录</span><h2>研究领域</h2></div><p>研究未知，验证未来。探索去中心化技术如何重塑价值、组织与智能。</p></div>
      <div className="research-tools" role="search"><label className="research-search"><Search size={17} /><span className="sr-only">搜索研究领域</span><input value={researchQuery} onChange={(event) => setResearchQuery(event.target.value)} placeholder="搜索研究领域、主题或关键词" /></label><div className="research-filters" role="group" aria-label="筛选研究领域"><button type="button" aria-pressed={researchFilter === "all"} onClick={() => setResearchFilter("all")}>全部</button>{tracks.map((track) => <button type="button" key={track.id} aria-pressed={researchFilter === track.id} style={{ "--track-color": track.color } as React.CSSProperties} onClick={() => setResearchFilter(track.id)}>{track.title}</button>)}</div></div>
      {filteredTracks.length ? <div className="research-grid">{filteredTracks.map((track) => {
        const Icon = icons[track.id];
        return <article id={`research-${track.id}`} key={track.id} className={`research-card ${selected === track.id ? "is-selected" : ""}`} style={{ "--track-color": track.color } as React.CSSProperties}>
          <div className="card-top"><span>{track.index}</span><Icon size={48} strokeWidth={1} /></div>
          <div><small>{track.label}</small><h3>{track.title}</h3><p>{track.description}</p></div>
          <div className="card-stat"><strong>{track.metric}</strong><span>{{ contract: "合约验证", dao: "治理模型", asset: "链上交易量", ai: "代理共识" }[track.id]}<b>设计示例 · 未验证</b></span></div>
          <a className="card-action" href="#explore" onClick={() => setSelected(track.id)}>探索节点 <ArrowRight size={17} /></a>
        </article>;
      })}</div> : <div className="research-empty"><Search size={24} /><strong>没有匹配的研究领域</strong><p>尝试搜索“治理”“验证”或清除当前筛选。</p><button type="button" onClick={() => { setResearchQuery(""); setResearchFilter("all"); }}>清除筛选</button></div>}
    </section>
    <section id="network" className="network-section section-pad">
      <div className="section-heading"><div><span className="section-index">02 / 协议概览</span><h2>开放网络</h2></div><p>概念协议与设计示例参数，未经验证。</p></div>
      <div className="protocol-board"><div className="chain-core"><Network size={44} strokeWidth={1} /><strong>P0</strong><small>创世节点 · 概念协议</small><a href="#explore">返回协议空间 <ArrowRight size={16} /></a></div><div className="protocol-data">{protocol.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.value}</strong><small>{item.caption}</small></div>)}</div></div>
    </section>
    <section id="about" className="manifesto-section section-pad"><span className="section-index">03 / 实验室宣言</span><motion.blockquote initial={false} whileInView={reduce ? {} : { y: [18, 0] }} viewport={{ once: true }} transition={{ duration: 0.8, ease }}>“未来不是由中心定义，<br />而是由每一个节点共同验证。”</motion.blockquote><div className="manifesto-meta"><span>PROTOCOL ZERO</span><span>开放研究 / 2026</span></div></section>
    <section id="connect" className="contact-section section-pad"><div className="contact-content"><span className="section-index">04 / 加入实验室</span><h2>成为未来的验证者。</h2><p>研究者、开发者、密码朋克，协议向所有探索者开放。</p><a className="primary-cta" href="mailto:lab@protocolzero.xyz?subject=Join%20Protocol%20Zero">接入实验室 <ArrowRight size={18} /></a></div><footer><a className="brand" href="#top"><i />PROTOCOL <b>ZERO</b></a><p>区块链研究实验室 · 开放研究</p><span>© 2026 P0 LAB</span></footer></section>
  </main>;
}
