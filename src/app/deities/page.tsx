"use client";

import Link from "next/link";
import { useState } from "react";
import { useClientSiteData } from "@/components/ClientSiteData";
import { DeityMotif } from "@/components/motifs/DeityMotifs";

export default function DeitiesPage() {
  const { deities, source, isLoading, retry, deitiesUnavailable } = useClientSiteData();
  const [query, setQuery] = useState("");
  const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g, (character) => String.fromCharCode(character.charCodeAt(0) - 0x60));
  const matchingDeities = deities.filter((deity) => [deity.name, deity.reading, ...deity.aliases].some((value) => normalize(value).includes(normalize(query.trim()))));

  return (
    <main>
      <header className="site-header">
        <Link href="/" className="wordmark" style={{ textDecoration: "none" }}>
          神社御縁
        </Link>
      </header>

      {isLoading && <p className="auth-note" role="status">読み込み中…</p>}

      {(source === "fallback" || deitiesUnavailable) && !isLoading && (
        <p className="data-fallback-notice" role="alert">
          神様データを取得できませんでした。通信状況を確認して再度お試しください。 <button onClick={retry}>再試行</button>
        </p>
      )}

      <section className="hero">
        <Link href="/" className="goshuincho-back">
          ← 神社を探す
        </Link>
        <p className="eyebrow">DEITIES</p>
        <h1>神様から探す</h1>
        <p>
          別名や読みでも検索できます。神様を選ぶと、その神様を祀る神社の一覧をご覧いただけます。
        </p>
        <label className="search-box"><span>検索</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="神様の名前・別名・読み" aria-label="神様の名前・別名・読みで検索" /></label>
      </section>

      <section className="section-pad results-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">DEITIES</p>
            <h2>神様一覧</h2>
          </div>
          <span>{isLoading ? "読み込み中…" : source === "db" && !deitiesUnavailable ? `${matchingDeities.length}柱` : "取得失敗"}</span>
        </div>
        <div className="entity-list">
          {matchingDeities.map((deity) => (
            <Link href={`/deities/${encodeURIComponent(deity.slug)}`} key={deity.id} className="entity-card">
              <div className="motif-tile" aria-hidden="true">
                <DeityMotif deities={[deity.name, ...deity.aliases]} />
              </div>
              <div className="shrine-copy">
                <p className="eyebrow">{deity.divinity || "神格情報なし"}</p>
                <h3>{deity.name}</h3>
                <p className="reading">
                  {deity.reading || "読み不明"}
                  {deity.aliases.length > 0 ? `（別名: ${deity.aliases.join("・")}）` : ""}
                </p>
                <div className="tags">
                  <span>{deity.shrineSlugs.length}社で祀られています</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
        {!isLoading && source === "db" && !deitiesUnavailable && matchingDeities.length === 0 && (
          <div className="empty-state">
            <DeityMotif />
            <strong>神様データが見つかりませんでした</strong>
            <p>{query.trim() ? "名前や読みを変えてお試しください。" : "時間をおいて再度お試しください。"}</p>
          </div>
        )}
      </section>
    </main>
  );
}
