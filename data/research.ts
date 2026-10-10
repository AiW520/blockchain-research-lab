export type TrackId = "contract" | "dao" | "asset" | "ai";

// Static research catalog and illustrative topology. No chain endpoint is connected.
export const tracks = [
  { id: "contract", index: "01", title: "智能合约", label: "SMART CONTRACTS", description: "形式化验证、自主执行与可组合协议，让代码成为无需信任的协作基础设施。", color: "#d8ff3e", position: [-3.8, 0, 2.8], role: "执行与验证", topics: ["形式化验证", "自主执行", "协议可组合性"], metric: "12.4K", metricLabel: "CONTRACTS VERIFIED" },
  { id: "dao", index: "02", title: "DAO", label: "DECENTRALIZED SYSTEMS", description: "研究链上治理、群体决策与贡献证明，构建透明、开放的新型组织网络。", color: "#31dfff", position: [-3.8, 0, -3.2], role: "治理与协作", topics: ["链上治理", "群体决策", "贡献证明"], metric: "86", metricLabel: "GOVERNANCE MODELS" },
  { id: "asset", index: "03", title: "数字资产", label: "DIGITAL ASSETS", description: "探索现实世界资产上链、流动性协议与可编程所有权的下一代范式。", color: "#ff967d", position: [3.8, 0, 2.8], role: "价值与所有权", topics: ["现实世界资产", "流动性协议", "可编程所有权"], metric: "$2.8B", metricLabel: "ON-CHAIN VOLUME" },
  { id: "ai", index: "04", title: "AI + Blockchain", label: "VERIFIABLE INTELLIGENCE", description: "将智能代理、零知识证明与去中心化算力融合，创造可信且可验证的机器智能。", color: "#bc9aff", position: [3.8, 0, -3.2], role: "可信机器智能", topics: ["智能代理", "零知识证明", "去中心化算力"], metric: "24/7", metricLabel: "AGENT CONSENSUS" },
] as const;

export const protocol = [
  { label: "共识层", value: "ZK-POS", caption: "概念协议 · 非已部署共识" },
  { label: "网络吞吐", value: "128,420 TPS", caption: "原始设计示例 · 无实测来源" },
  { label: "验证节点", value: "256", caption: "原始设计示例 · 42 个区域" },
  { label: "碳排放", value: "−99.8%", caption: "原始设计示例 · 非已验证减排" },
] as const;

export function getTrack(id: TrackId) {
  return tracks.find((track) => track.id === id)!;
}

export function getRelatedTracks(id: TrackId) {
  // These are research relationships, not on-chain peer connections.
  const relations: Record<TrackId, TrackId[]> = { contract: ["dao", "asset", "ai"], dao: ["contract", "asset"], asset: ["contract", "dao"], ai: ["contract"] };
  return relations[id].map(getTrack);
}
