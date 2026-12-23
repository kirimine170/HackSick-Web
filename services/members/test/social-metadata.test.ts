import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { socialMetadata } from "../src/storefront-meta.ts";
import type { Env } from "../src/types.ts";
import { createWorker } from "../src/worker.ts";

const shop = "https://shop.hacksick.com";
const members = "https://members.hacksick.com";

test("公開ページの共有カードをドメインと商品に合わせて返す", async () => {
  const shell = await readFile("public/index.html", "utf8");
  const html = () => new Response(shell, { headers: { "Content-Type": "text/html; charset=utf-8", "ETag": '"shell"' } });
  const env = {
    AUTH_BASE_URL: members,
    SHOP_BASE_URL: shop,
    ASSETS: { fetch: async () => html() },
  } as unknown as Env;
  const worker = createWorker();
  const single = "/products/HS-COFFEE-MOCHA-10G";
  const fivePack = "/products/HS-COFFEE-MOCHA-5PACK";
  const cases = [
    [shop, "/", "HackSickショップ", "shop-v1"],
    [members, "/", "会員マイページ｜HackSick", "members-v1"],
    [members, "/shop", "会員ショップ｜HackSick", "member-shop-v1"],
    [shop, "/coffee", "珈琲の定期便｜HackSick", "coffee-v1"],
    [members, "/coffee", "珈琲の定期便｜HackSick", "coffee-v1"],
    [shop, single, "ドリップバッグ 1袋", "burn-the-midnight-oil-single-v1"],
    [members, single, "ドリップバッグ 1袋", "burn-the-midnight-oil-single-v1"],
    [shop, fivePack, "ドリップバッグ 5袋セット", "burn-the-midnight-oil-5pack-v1"],
    [members, fivePack, "ドリップバッグ 5袋セット", "burn-the-midnight-oil-5pack-v1"],
    [shop, "/products/HS-BOOK-ANOKOTO-A5", "あのことの関係性について", "anokoto-v1"],
  ];
  for (const [origin, path, title, image] of cases) {
    const canonical = origin + path;
    const filename = `/social/${image}.jpg`;
    const response = await worker.fetch(new Request(canonical + "?utm_source=test", {
      headers: { "User-Agent": "Twitterbot/1.0" },
    }), env);
    assert.equal(response.status, 200, canonical);
    assert.equal(response.headers.get("ETag"), null, canonical);
    const content = await response.text();
    const head = content.split("</head>")[0];
    assert.ok(head.includes(`<link rel="canonical" href="${canonical}">`), canonical);
    assert.ok(head.includes(`<meta property="og:url" content="${canonical}">`), canonical);
    assert.ok(head.includes(`<meta property="og:image" content="${origin + filename}">`), canonical);
    assert.ok(head.includes(`<meta name="twitter:image" content="${origin + filename}">`), canonical);
    assert.ok(head.includes('<meta name="twitter:card" content="summary_large_image">'), canonical);
    assert.match(head, /<meta property="og:image:alt" content="[^"]+">/);
    assert.match(head, /<meta name="twitter:image:alt" content="[^"]+">/);
    assert.ok(head.includes(title), canonical);
    assert.equal(head.includes('name="robots"'), origin === members || path === "/coffee", canonical);
    assert.ok((await readFile(`public${filename}`)).length > 0, filename);
  }

  for (const path of ["/operations", "/cart", "/checkout", "/orders", "/login"]) {
    const response = await worker.fetch(new Request(members + path), env);
    assert.equal(await response.text(), shell, path);
  }
  const privatePage = html();
  assert.equal(await socialMetadata(privatePage, new URL(members + "/products/HS-PRIVATE-PACK"), false), privatePage);
});
