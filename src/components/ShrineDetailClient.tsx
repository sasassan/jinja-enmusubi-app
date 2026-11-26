"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { getShrineBySlug } from "@/lib/data";
import type { Shrine } from "@/lib/types";
import { DeityMotif } from "@/components/motifs/DeityMotifs";
import { ShrinePhotoGallery } from "@/components/photos/ShrinePhotoGallery";
import { ShrineContributions } from "@/components/shrines/ShrineContributions";
import { useAuth } from "@/components/auth/AuthProvider";
import { useVisits } from "@/lib/visits";
import { VisitRecordForm } from "@/components/visits/VisitRecordForm";

export function ShrineDetailClient({ slug }: { slug: string }) {
  const [result, setResult] = useState<{ shrine: Shrine | null; status: "loading" | "error" | "ready" }>({ shrine: null, status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [showVisitForm, setShowVisitForm] = useState(false);
  const [visitSaved, setVisitSaved] = useState(false);
  const { user, isLoading: authLoading } = useAuth();
  const { visits, reload } = useVisits(user);
  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(() => {
      if (active) { active = false; setResult({ shrine: null, status: "error" }); }
    }, 20000);
    getShrineBySlug(slug).then((shrine) => {
      if (active) setResult({ shrine, status: "ready" });
    }).catch(() => {
      if (active) setResult({ shrine: null, status: "error" });
    }).finally(() => window.clearTimeout(timeout));
    return () => { active = false; window.clearTimeout(timeout); };
  }, [slug, attempt]);
  const { shrine, status } = result;

  if (status === "loading") return <main><section className="section-pad"><p className="auth-note" role="status">神社情報を読み込み中…</p><Link href="/">← 神社を探す</Link></section></main>;
  if (status === "error") return <main><section className="section-pad"><p role="alert">神社情報を取得できませんでした。通信状況を確認して再度お試しください。</p><button className="outline-button" onClick={() => { setResult({ shrine: null, status: "loading" }); setAttempt((value) => value + 1); }}>再試行</button> <Link href="/">← 神社を探す</Link></section></main>;
  if (!shrine) return <main><section className="hero"><Link href="/" className="goshuincho-back">← 神社を探す</Link><h1>神社が見つかりませんでした</h1><p>該当する神社は存在しないか、現在公開されていません。</p><button className="outline-button" onClick={() => { setResult({ shrine: null, status: "loading" }); setAttempt((value) => value + 1); }}>再試行</button></section></main>;

  return <main>
    <header className="site-header"><Link href="/" className="wordmark" style={{ textDecoration: "none" }}><span className="wordmark-torii" aria-hidden="true" />神社御縁</Link></header>
    <section className="hero shrine-detail-hero" style={shrine.images[0] ? { backgroundImage: `linear-gradient(90deg, rgba(20, 39, 25, .82), rgba(24, 43, 29, .46)), url("${shrine.images[0].url}")` } : undefined}>
      <Link href="/" className="goshuincho-back">← 神社を探す</Link>
      <p className="eyebrow">{shrine.prefecture} {shrine.municipality}</p>
      <h1>{shrine.name}</h1>
      <p>{shrine.reading || "読み不明"}</p>
      {!shrine.images.length && <span className="shrine-visual-caption">⛩ 鳥居をくぐり、神域へ</span>}
    </section>
    <section className="section-pad"><h2>所在地・地図</h2><p>{shrine.address || "所在地は未登録です"}</p><FieldSources shrine={shrine} field="address" /><div className="sheet-actions"><Link className="primary-button" href={`/map?focus=${encodeURIComponent(shrine.slug)}`}>地図で場所を確認</Link>{shrine.officialUrl && <a className="outline-button" href={shrine.officialUrl} target="_blank" rel="noreferrer">公式サイト</a>}</div></section>
    {shrine.images.length > 0 && <section className="section-pad"><div className="shrine-gallery">{shrine.images.map((image) => <figure key={image.url}><Image src={image.url} alt={image.alt} width={1200} height={800} unoptimized loading="lazy"/><figcaption>{image.credit}</figcaption></figure>)}</div></section>}
    <section className="section-pad" aria-labelledby="visit-heading"><h2 id="visit-heading">参拝を記録</h2><p>参拝日やメモを保存し、参拝記録で振り返れます。</p>{authLoading ? <p role="status">ログイン状態を確認中…</p> : user ? <>{visitSaved && <p role="status">参拝記録を保存しました。 <Link href="/visits">参拝記録を見る →</Link></p>}{showVisitForm ? <VisitRecordForm shrine={shrine} existingVisit={visits.find((visit) => visit.shrineId === shrine.id) ?? null} onSaved={() => { void reload(); setShowVisitForm(false); setVisitSaved(true); }} onCancel={() => setShowVisitForm(false)} /> : <button className="primary-button" onClick={() => setShowVisitForm(true)}>参拝を記録</button>}</> : <Link className="primary-button" href={`/login?next=${encodeURIComponent(`/shrines/detail?slug=${encodeURIComponent(shrine.slug)}`)}`}>ログインして参拝を記録</Link>}</section>
    <ShrinePhotoGallery shrineId={shrine.id} />
    <section className="section-pad"><h2>御祭神</h2>{shrine.deityRefs.length ? <div className="entity-list">{shrine.deityRefs.map((deity) => <Link key={deity.id} href={`/deities/${encodeURIComponent(deity.slug)}`} className="entity-card"><div className="motif-tile" aria-hidden="true"><DeityMotif deities={[deity.name]} /></div><div className="shrine-copy"><p className="eyebrow">{deity.roleLabel}</p><h3>{deity.name}</h3><p className="reading">{deity.reading || "読み不明"}</p></div></Link>)}</div> : <p className="unknown-value">御祭神情報は登録されていません。</p>}
      {shrine.figureRefs.length > 0 && <><h2>関連する人物</h2><div className="entity-list">{shrine.figureRefs.map((figure) => <Link key={figure.id} href={`/figures/detail?slug=${encodeURIComponent(figure.slug)}`} className="entity-card"><div className="shrine-copy"><h3>{figure.name}</h3><p>{figure.description}</p></div></Link>)}</div></>}
      {shrine.benefitRefs.length > 0 && <><h2>御利益</h2><div className="tags">{shrine.benefitRefs.map((benefit) => <span key={benefit.slug}>{benefit.name}</span>)}</div></>}
      <h2>由緒・歴史</h2><p className="history">{shrine.founded || "創建・由来は登録されていません。"}</p><p className="history">{shrine.history || "歴史は登録されていません。"}</p><FieldSources shrine={shrine} field="history" />
      <ShrineContributions shrineId={shrine.id} />
      {shrine.nameOrigin && <><h2>社名の由来</h2><p className="history">{shrine.nameOrigin}</p></>}
      {shrine.culturalProperties && <><h2>文化財</h2><p className="history">{shrine.culturalProperties}</p></>}
      <h2>参拝情報</h2><dl className="detail-meta"><div><dt>所在地</dt><dd>{shrine.address || "未登録"}</dd></div><div><dt>参拝時間</dt><dd>{shrine.worshipHours || "未確認"}<FieldSources shrine={shrine} field="worship_hours" /></dd></div><div><dt>アクセス</dt><dd>{shrine.accessInfo || "未確認"}<FieldSources shrine={shrine} field="access_info" /></dd></div><div><dt>駐車場</dt><dd>{shrine.parkingInfo || "未確認"}<FieldSources shrine={shrine} field="parking_info" /></dd></div></dl>
      {shrine.officialUrl && <p><a href={shrine.officialUrl} target="_blank" rel="noreferrer">公式サイト</a></p>}
      {shrine.sources.length > 0 && <><h2>情報源</h2><ul>{shrine.sources.map((source) => <li key={`${source.url}-${source.fieldName}`}>{source.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.name}</a> : source.name} — 確認日: {source.verifiedAt}</li>)}</ul></>}
    </section>
  </main>;
}

function FieldSources({ shrine, field }: { shrine: Shrine; field: string }) {
  const sources = shrine.sources.filter((source) => source.fieldName.split(",").map((item) => item.trim()).includes(field));
  return sources.length ? <p>{sources.map((source) => <span key={`${source.url}-${source.fieldName}`}>出典: {source.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.name}</a> : source.name} </span>)}</p> : null;
}
