import http from "node:http";

const base = {
  reading: "", history: "", founding_description: "", name_origin: "", cultural_properties: "",
  access_info: "", parking_info: "", worship_hours: "", official_url: null,
  shrine_deities: [], shrine_lineages: [], shrine_benefits: [], shrine_figures: [], shrine_sources: [], shrine_images: [],
};

function shrine(id, slug, address, latitude, longitude, extra = {}) {
  return {
    ...base, id, slug, address, latitude, longitude, name: "祐徳稲荷神社",
    prefectures: { name: "佐賀県" }, municipalities: { name: "鹿島市" }, ...extra,
  };
}

const rows = [
  shrine("a84b70d8-46af-401b-a09b-d5e1f92b33b0", "saga-yutoku-inari-jinja", "佐賀県鹿島市", 33.1, 130.4),
  shrine("b17e2d20-7ee4-4f20-b972-c42b00f5408d", "saga-yutoku-inari-jinja-saga", "佐賀県鹿島市", 33.1, 130.4),
  shrine("deaeae0a-ba3d-4457-ba5d-cf130f122631", "yutoku-inari-shrine-251682", "鹿島市", 33.074, 130.108),
  shrine("fb7a2582-7256-461f-8b05-8920a2c2949e", "yutoku-inari-jinja", "佐賀県鹿島市古枝乙1855", 33.0681, 130.1004),
  shrine("fixture-dazaifu", "dazaifu-tenmangu", "福岡県太宰府市宰府4丁目7番1号", 33.5216, 130.5352, {
    name: "太宰府天満宮", prefectures: { name: "福岡県" }, municipalities: { name: "太宰府市" },
    shrine_figures: [{ description: "", historical_figures: { id: "fixture-figure", slug: "sugawara-michizane", name: "菅原道真" } }],
  }),
];

const server = http.createServer((request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Headers", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  response.setHeader("Access-Control-Expose-Headers", "content-range");
  if (request.method === "OPTIONS") {
    response.writeHead(204).end();
    return;
  }
  const url = new URL(request.url, "http://localhost");
  const table = url.pathname.split("/").pop();
  let data = [];
  if (table === "shrines") {
    const slug = url.searchParams.get("slug");
    data = slug ? rows.filter((row) => `eq.${row.slug}` === slug) : rows;
  } else if (table === "historical_figures") {
    data = [{ id: "fixture-figure", name: "菅原道真", reading: "すがわらのみちざね", summary: "", deification_description: "", slug: "sugawara-michizane" }];
  }
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify(data));
});

server.listen(0, "127.0.0.1", () => console.log("fixture_port", server.address().port));
