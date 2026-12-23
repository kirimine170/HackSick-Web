type Utm = {
  source: string;
  medium: string;
  campaign: string;
};

type ShortLink = {
  slug: string;
  destination: `/${string}` | `https://${string}` | `http://${string}`;
  utm: Utm;
};

export const shortLinks: ShortLink[] = [
  {
    slug: "lt11-x",
    destination: "/events/hacksick-lt-11/",
    utm: { source: "x", medium: "social", campaign: "hacksick_lt11" },
  },
  {
    slug: "events-x",
    destination: "/events/",
    utm: { source: "x", medium: "social", campaign: "hacksick_events" },
  },
];

export function withUtm({ destination, utm }: ShortLink): string {
  const url = new URL(destination, "https://hacksick.com");
  for (const key of ["source", "medium", "campaign"] as const) {
    const param = `utm_${key}`;
    if (!url.searchParams.has(param)) url.searchParams.append(param, utm[key]);
  }

  return destination.startsWith("/") && !destination.startsWith("//")
    ? url.pathname + url.search + url.hash
    : url.href;
}
