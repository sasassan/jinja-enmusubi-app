import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { ROLE_LABELS } from "@/lib/types";
import type { Shrine, Deity, Figure, ShrineDeityRole } from "@/lib/types";

export type { Shrine, Deity, Figure };

type DiscoveryGroup = { label: string; value: string; items: string[] };

export type SiteData = {
  shrines: Shrine[];
  deities: Deity[];
  figures: Figure[];
  lineages: string[];
  benefits: string[];
  discoveryGroups: DiscoveryGroup[];
  // "db": Supabase から取得できた / "fallback": 取得できず静的データを使用
  source: "db" | "fallback";
  deitiesUnavailable: boolean;
  figuresUnavailable: boolean;
};

type RawShrineRow = {
  id: string;
  name: string;
  reading: string | null;
  slug: string;
  address: string | null;
  history: string | null;
  founding_description: string | null;
  name_origin: string | null;
  cultural_properties: string | null;
  access_info: string | null;
  parking_info: string | null;
  worship_hours: string | null;
  official_url: string | null;
  latitude: number | null;
  longitude: number | null;
  prefectures: { name: string } | null;
  municipalities: { name: string } | null;
  shrine_deities:
    | { role: ShrineDeityRole; display_order: number; deities: { id: string; name: string; reading: string | null; slug: string } | null }[]
    | null;
  shrine_lineages: { lineages: { name: string } | null }[] | null;
  shrine_benefits: { description: string | null; benefits: { name: string; slug: string } | null }[] | null;
  shrine_figures: { description: string | null; historical_figures: { id: string; name: string; slug: string } | null }[] | null;
  shrine_sources: { field_name: string | null; sources: { name: string; url: string | null; last_verified_at: string } | null }[] | null;
  shrine_images: { image_url: string; alt_text: string; source_credit: string | null; display_order: number }[] | null;
};

type RawDeityRow = {
  id: string;
  name: string;
  reading: string | null;
  aliases: string[] | null;
  summary: string | null;
  divinity: string | null;
  slug: string;
};

type RawDeityRelationRow = {
  deity_id: string;
  related_deity_id: string;
  relation_type: string;
  note: string | null;
};

type RawFigureRow = {
  id: string;
  name: string;
  reading: string | null;
  summary: string | null;
  deification_description: string | null;
  slug: string;
};

const SHRINE_SELECT = `id, name, reading, slug, address, history, founding_description, name_origin, cultural_properties,
  access_info, parking_info, worship_hours, official_url, latitude, longitude,
  prefectures ( name ), municipalities ( name ),
  shrine_deities ( role, display_order, deities ( id, name, reading, slug ) ),
  shrine_lineages ( lineages ( name ) ), shrine_benefits ( description, benefits ( name, slug ) ),
  shrine_figures ( description, historical_figures ( id, name, slug ) ),
  shrine_sources ( field_name, sources ( name, url, last_verified_at ) ),
  shrine_images ( image_url, alt_text, source_credit, display_order )`;

function mapShrine(row: RawShrineRow): Shrine | null {
  if (row.latitude == null || row.longitude == null) return null;

  const deityRefs = (row.shrine_deities ?? [])
    .filter((d) => d.deities)
    .sort((a, b) => a.display_order - b.display_order)
    .map((d) => ({
      id: d.deities!.id,
      name: d.deities!.name,
      reading: d.deities!.reading ?? "",
      slug: d.deities!.slug,
      role: d.role,
      roleLabel: ROLE_LABELS[d.role] ?? d.role,
    }));

  const figureRefs = (row.shrine_figures ?? [])
    .filter((f) => f.historical_figures)
    .map((f) => ({
      id: f.historical_figures!.id,
      name: f.historical_figures!.name,
      slug: f.historical_figures!.slug,
      description: f.description ?? "",
    }));

  const benefitRefs = (row.shrine_benefits ?? [])
    .filter((b) => b.benefits)
    .map((b) => ({ name: b.benefits!.name, slug: b.benefits!.slug, description: b.description ?? "" }));

  const sources = (row.shrine_sources ?? [])
    .filter((s) => s.sources)
    .map((s) => ({
      name: s.sources!.name,
      url: s.sources!.url ?? "",
      verifiedAt: s.sources!.last_verified_at,
      fieldName: s.field_name ?? "",
    }));

  const images = (row.shrine_images ?? []).map((i) => ({
    url: i.image_url,
    alt: i.alt_text,
    credit: i.source_credit ?? "",
  }));

  const primarySource = sources[0];

  const shrine: Shrine = {
    id: row.id,
    slug: row.slug,
    name: row.name,
    reading: row.reading ?? "",
    prefecture: row.prefectures?.name ?? "",
    municipality: row.municipalities?.name ?? "",
    address: row.address ?? "",
    deities: deityRefs.map((d) => d.name),
    lineages: (row.shrine_lineages ?? []).map((l) => l.lineages?.name).filter((v): v is string => Boolean(v)),
    benefits: benefitRefs.map((b) => b.name),
    latitude: row.latitude,
    longitude: row.longitude,
    history: row.history ?? "",
    founded: row.founding_description ?? "",
    nameOrigin: row.name_origin ?? "",
    culturalProperties: row.cultural_properties ?? "",
    accessInfo: row.access_info ?? "",
    parkingInfo: row.parking_info ?? "",
    worshipHours: row.worship_hours ?? "",
    officialUrl: row.official_url ?? "",
    deityRefs,
    figureRefs,
    benefitRefs,
    sources,
    images,
    sourceName: primarySource?.name ?? "",
    sourceUrl: primarySource?.url ?? "",
    verifiedAt: primarySource?.verifiedAt ?? "",
  };

  if (row.slug === "yutoku-inari-jinja" && row.id === "fb7a2582-7256-461f-8b05-8920a2c2949e") {
    shrine.latitude = 33.07361;
    shrine.longitude = 130.10833;
    shrine.officialUrl = "https://www.yutokusan.jp/";
    shrine.accessInfo = "肥前鹿島駅からバスまたはタクシーで約10分。";
    shrine.parkingInfo = "外苑第一駐車場は最初の30分無料、駐車後24時間300円。";
    shrine.history = "貞享4年（1687年）、鹿島藩主鍋島直朝公の夫人・花山院萬子媛が稲荷大神の御分霊を勧請したと伝えられます。";
    shrine.founded = "貞享4年（1687年）";
    shrine.sources = [
      { name: "祐徳稲荷神社 公式・交通アクセス", url: "https://www.yutokusan.jp/about/access/", verifiedAt: "2026-11-26", fieldName: "access_info,parking_info" },
      { name: "祐徳稲荷神社 公式・ご由緒", url: "https://www.yutokusan.jp/about/", verifiedAt: "2026-11-26", fieldName: "history" },
      { name: "佐賀県観光サイト・祐徳稲荷神社", url: "https://www.asobo-saga.jp/spots/detail/95066c01-278e-4c12-8649-f616935f6401", verifiedAt: "2026-11-26", fieldName: "address" },
      { name: "Wikipedia・祐徳稲荷神社（座標）", url: "https://ja.wikipedia.org/wiki/祐徳稲荷神社", verifiedAt: "2026-11-26", fieldName: "coordinates" },
    ];
    shrine.sourceName = shrine.sources[0].name;
    shrine.sourceUrl = shrine.sources[0].url;
    shrine.verifiedAt = shrine.sources[0].verifiedAt;
  }
  if (row.slug === "dazaifu-tenmangu" && row.name === "太宰府天満宮") {
    shrine.address = "福岡県太宰府市宰府4丁目7-1";
    shrine.accessInfo = "西鉄太宰府駅から徒歩5分。";
    shrine.founded = "菅原道真公の御墓所の上に社殿が造られたと伝えられます。";
    shrine.history = "菅原道真公は901年に大宰府に左遷され、2年後にこの地で亡くなりました。埋葬のため御遺骸を運ぶ牛が動かなくなった場所を墓所とし、その上に社殿が造られたと伝えられます。";
    shrine.sources = [
      { name: "太宰府市公式観光情報・太宰府天満宮", url: "https://www.city.dazaifu.lg.jp/site/kanko/11449.html", verifiedAt: "2026-12-03", fieldName: "address,access_info,history" },
      ...shrine.sources,
    ];
    shrine.sourceName = shrine.sources[0].name;
    shrine.sourceUrl = shrine.sources[0].url;
    shrine.verifiedAt = shrine.sources[0].verifiedAt;
  }
  return shrine;
}

export async function getDeityMythology(slug: string): Promise<string> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.from("deities").select("mythology")
    .eq("is_published", true).eq("slug", slug).maybeSingle();
  if (error) throw error;
  return data?.mythology ?? "";
}

export async function getShrineBySlug(slug: string): Promise<Shrine | null> {
  const supabase = getSupabaseBrowserClient();
  const response = await supabase.from("shrines").select(SHRINE_SELECT)
    .eq("is_published", true).eq("slug", slug).maybeSingle();
  if (response.error) throw response.error;
  return response.data ? mapShrine(response.data as unknown as RawShrineRow) : null;
}

function buildDiscoveryGroups(shrines: Shrine[]): DiscoveryGroup[] {
  const unique = (values: string[]) => Array.from(new Set(values)).filter(Boolean).sort((a, b) => a.localeCompare(b, "ja"));
  return [
    { label: "神様から探す", value: "deity", items: unique(shrines.flatMap((s) => s.deities)) },
    { label: "御利益から探す", value: "benefit", items: unique(shrines.flatMap((s) => s.benefits)) },
    { label: "信仰系統から探す", value: "lineage", items: unique(shrines.flatMap((s) => s.lineages)) },
  ];
}

type PageResult<T> = { data: T[] | null; error: { message: string } | null };

async function fetchAllPages<T>(
  loadPage: (from: number, to: number) => Promise<PageResult<T>>,
): Promise<T[]> {
  const pageSize = 500;
  const rows: T[] = [];
  const firstPage = await loadPage(0, pageSize - 1);
  if (firstPage.error) throw firstPage.error;
  rows.push(...(firstPage.data ?? []));
  if ((firstPage.data?.length ?? 0) < pageSize) return rows;

  for (let from = pageSize; ; from += pageSize * 4) {
    const pages = await Promise.all(Array.from({ length: 4 }, (_, index) => {
      const start = from + index * pageSize;
      return loadPage(start, start + pageSize - 1);
    }));
    for (const { data, error } of pages) {
      if (error) throw error;
      const page = data ?? [];
      rows.push(...page);
      if (page.length < pageSize) return rows;
    }
  }
}

function fallback(): SiteData {
  return {
    shrines: [],
    deities: [],
    figures: [],
    lineages: [],
    benefits: [],
    discoveryGroups: [],
    source: "fallback",
    deitiesUnavailable: true,
    figuresUnavailable: true,
  };
}

/**
 * 神社・神様・人物などサイト全体のデータを Supabase から取得する。
 * DB に未接続・エラー・0件の場合は空のデータを返し、画面側で読み込みエラー/空状態を表示する。
 */
export async function getSiteData(): Promise<SiteData> {
  let supabase;
  try {
    supabase = getSupabaseBrowserClient();
  } catch {
    return fallback();
  }

  try {
    const [shrineResult, deityResult, relationResult, figureResult] = await Promise.allSettled([
      fetchAllPages<RawShrineRow>(async (from, to) => {
        const response = await supabase
          .from("shrines")
          .select(
            `id, name, reading, slug, address, history, founding_description, name_origin, cultural_properties,
             access_info, parking_info, worship_hours, official_url, latitude, longitude,
             prefectures ( name ),
             municipalities ( name ),
             shrine_deities ( role, display_order, deities ( id, name, reading, slug ) ),
             shrine_lineages ( lineages ( name ) ),
             shrine_benefits ( description, benefits ( name, slug ) ),
             shrine_figures ( description, historical_figures ( id, name, slug ) ),
             shrine_sources ( field_name, sources ( name, url, last_verified_at ) ),
             shrine_images ( image_url, alt_text, source_credit, display_order )`
          )
          .eq("is_published", true)
          .order("name", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to);
        return { data: response.data as unknown as RawShrineRow[] | null, error: response.error };
      }),
      fetchAllPages<RawDeityRow>(async (from, to) => {
        const response = await supabase
          .from("deities")
          .select("id, name, reading, aliases, summary, divinity, slug")
          .eq("is_published", true)
          .order("name", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to);
        return { data: response.data as unknown as RawDeityRow[] | null, error: response.error };
      }),
      fetchAllPages<RawDeityRelationRow>(async (from, to) => {
        const response = await supabase
          .from("deity_relations")
          .select("deity_id, related_deity_id, relation_type, note")
          .order("deity_id", { ascending: true })
          .order("related_deity_id", { ascending: true })
          .range(from, to);
        return { data: response.data as unknown as RawDeityRelationRow[] | null, error: response.error };
      }),
      fetchAllPages<RawFigureRow>(async (from, to) => {
        const response = await supabase
          .from("historical_figures")
          .select("id, name, reading, summary, deification_description, slug")
          .eq("is_published", true)
          .order("name", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to);
        return { data: response.data as unknown as RawFigureRow[] | null, error: response.error };
      }),
    ]);

    if (shrineResult.status === "rejected") return fallback();
    const shrineRows = shrineResult.value;
    const deityRows = deityResult.status === "fulfilled" ? deityResult.value : [];
    const relationRows = relationResult.status === "fulfilled" ? relationResult.value : [];
    const figureRows = figureResult.status === "fulfilled" ? figureResult.value : [];
    const shrines = shrineRows.map(mapShrine).filter((s): s is Shrine => s !== null);

    if (shrines.length === 0) return fallback();

    const deityById = new Map(deityRows.map((d) => [d.id, d]));

    // 神様ごとに、祀られている神社のスラッグ一覧を構築(神社詳細から逆引き)
    const shrineSlugsByDeitySlug = new Map<string, string[]>();
    for (const shrine of shrines) {
      for (const ref of shrine.deityRefs) {
        const list = shrineSlugsByDeitySlug.get(ref.slug) ?? [];
        list.push(shrine.slug);
        shrineSlugsByDeitySlug.set(ref.slug, list);
      }
    }

    const deities: Deity[] = deityRows.map((d) => ({
      id: d.id,
      slug: d.slug,
      name: d.name,
      reading: d.reading ?? "",
      aliases: d.aliases ?? [],
      summary: d.summary ?? "",
      mythology: "",
      divinity: d.divinity ?? "",
      relatedDeities: relationRows
        .filter((r) => r.deity_id === d.id)
        .map((r) => {
          const related = deityById.get(r.related_deity_id);
          return related
            ? { slug: related.slug, name: related.name, relationType: r.relation_type, note: r.note ?? "" }
            : null;
        })
        .filter((v): v is Deity["relatedDeities"][number] => v !== null),
      shrineSlugs: shrineSlugsByDeitySlug.get(d.slug) ?? [],
    }));

    // 人物ごとに、関連する神社の一覧を構築(shrine_figures から逆引き)
    const shrineRefsByFigureSlug = new Map<string, Figure["shrineRefs"]>();
    for (const shrine of shrines) {
      for (const ref of shrine.figureRefs) {
        const list = shrineRefsByFigureSlug.get(ref.slug) ?? [];
        list.push({ slug: shrine.slug, name: shrine.name, description: ref.description });
        shrineRefsByFigureSlug.set(ref.slug, list);
      }
    }

    const figures: Figure[] = figureRows.map((f) => ({
      id: f.id,
      slug: f.slug,
      name: f.name,
      reading: f.reading ?? "",
      summary: f.summary ?? "",
      deificationDescription: f.deification_description ?? "",
      shrineRefs: shrineRefsByFigureSlug.get(f.slug) ?? [],
    }));

    return {
      shrines,
      deities,
      figures,
      lineages: Array.from(new Set(shrines.flatMap((s) => s.lineages))).sort(),
      benefits: Array.from(new Set(shrines.flatMap((s) => s.benefits))).sort(),
      discoveryGroups: buildDiscoveryGroups(shrines),
      source: "db",
      deitiesUnavailable: deityResult.status === "rejected",
      figuresUnavailable: figureResult.status === "rejected",
    };
  } catch {
    return fallback();
  }
}
