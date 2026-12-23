import { BOOK_PRODUCT, SHOP_PRODUCTS, STOREFRONT_PRODUCTS } from "./checkout.ts";
import { shopProductMedia } from "./product-media.ts";

const shopName = "HackSickショップ";
const membersName = "HackSick会員サイト";

interface SocialPage {
  title: string;
  description: string;
  image: string;
  alt: string;
}

const shopHome: SocialPage = {
  title: shopName,
  description: "HackSickのドリップバッグ珈琲と書籍を取り扱う公式ショップです．",
  image: "shop-v1",
  alt: "HackSick公式ショップのドリップバッグ珈琲と，書籍『あのことの関係性について』",
};
const membersHome: SocialPage = {
  title: "会員マイページ｜HackSick",
  description: "HackSickの会員証や会員特典を確認し，会員ショップを利用できます．",
  image: "members-v1",
  alt: "HackSickのロゴとシンボルを配した会員マイページの案内",
};
const memberShop: SocialPage = {
  title: "会員ショップ｜HackSick",
  description: "会員価格でドリップバッグ珈琲「Burn the midnight oil」を購入できます．",
  image: "member-shop-v1",
  alt: "HackSick会員ショップの案内と，5袋のドリップバッグ珈琲",
};
const coffeeSubscription: SocialPage = {
  title: "珈琲の定期便｜HackSick",
  description: "イエメン・モカマタリのドリップバッグ珈琲を毎月お届けします．はじめはお試し便から．",
  image: "coffee-v1",
  alt: "カップに掛けたドリップバッグにお湯を注いで珈琲を淹れている様子",
};

const [single, fivePack] = SHOP_PRODUCTS;
const productSocialImages = {
  [single.sku]: { image: "burn-the-midnight-oil-single-v1", alt: "Burn the midnight oilのドリップバッグ1袋とパッケージ表面" },
  [fivePack.sku]: { image: "burn-the-midnight-oil-5pack-v1", alt: "Burn the midnight oilのドリップバッグ5袋セット" },
  [BOOK_PRODUCT.sku]: { image: "anokoto-v1", alt: "松見公園の漫画短編集『あのことの関係性について』の表紙" },
};
const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function productNotFound(storefront: boolean) {
  const catalog = storefront ? "/" : "/shop";
  return new Response(`<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>商品が見つかりません｜HackSick</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body class="storefront">
  <header><a class="brand" href="${catalog}">HackSick</a></header>
  <main>
    <h1>商品が見つかりません</h1>
    <a class="store-back" href="${catalog}">商品一覧へ戻る</a>
  </main>
</body>
</html>`, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

function socialPage(pathname: string, storefront: boolean): SocialPage | undefined {
  if (pathname === "/") return storefront ? shopHome : membersHome;
  if (pathname === "/shop" && !storefront) return memberShop;
  if (pathname === "/coffee") return coffeeSubscription;

  // ログイン状態にかかわらず，共有カードの情報は公開商品に限定する．
  const products = storefront ? STOREFRONT_PRODUCTS : SHOP_PRODUCTS;
  const product = products.find(row => pathname === `/products/${row.sku}`);
  if (!product) return undefined;
  return {
    title: `${product.name}｜${storefront ? shopName : "会員ショップ"}`,
    description: shopProductMedia(product.bags).description,
    ...productSocialImages[product.sku],
  };
}

export async function socialMetadata(response: Response, url: URL, storefront: boolean) {
  const page = socialPage(url.pathname, storefront);
  if (!page || !response.ok || !response.headers.get("Content-Type")?.includes("text/html") || !response.body) return response;

  const { title, description, alt } = page;
  const canonical = new URL(url.pathname, url.origin).href;
  const image = new URL(`/social/${page.image}.jpg`, url.origin).href;
  const openGraph = {
    "og:type": "website",
    "og:locale": "ja_JP",
    "og:site_name": storefront ? shopName : membersName,
    "og:title": title,
    "og:description": description,
    "og:url": canonical,
    "og:image": image,
    "og:image:type": "image/jpeg",
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": alt,
  };
  const namedTags = {
    description,
    "twitter:card": "summary_large_image",
    "twitter:title": title,
    "twitter:description": description,
    "twitter:image": image,
    "twitter:image:alt": alt,
  };
  const tags = [
    `<link rel="canonical" href="${escape(canonical)}">`,
    ...Object.entries(openGraph).map(([key, value]) => `<meta property="${key}" content="${escape(value)}">`),
    ...Object.entries(namedTags).map(([key, value]) => `<meta name="${key}" content="${escape(value)}">`),
  ];
  const robots = '<meta name="robots" content="noindex,nofollow">';
  const indexable = storefront && url.hostname === "shop.hacksick.com" && url.pathname !== "/coffee";
  if (!indexable) tags.unshift(robots);
  const html = (await response.text())
    .replace(robots, tags.join("\n  "))
    .replace("<title>メンバーシップ｜HackSick</title>", `<title>${escape(title)}</title>`);

  const headers = new Headers(response.headers);
  for (const header of ["Content-Length", "Content-Encoding", "ETag"]) headers.delete(header);
  return new Response(html, { status: response.status, headers });
}
