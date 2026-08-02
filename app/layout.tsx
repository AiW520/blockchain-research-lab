import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Protocol Zero — Blockchain Research Lab", description: "研究智能合约、DAO、数字资产与 AI + Blockchain 的未来实验室。" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#050908" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="zh-CN"><body>{children}</body></html>; }
