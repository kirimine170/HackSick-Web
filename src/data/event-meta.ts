import type { CollectionEntry } from "astro:content";

export const eventsMeta = {
  title: "Events｜HackSick",
  description: "今後どこでHackSickへ参加できるかと、終了したEventの記録を掲載します。",
};

export function eventMeta({ data }: CollectionEntry<"events">) {
  return {
    title: `${data.title}｜${eventsMeta.title}`,
    description: data.description,
    image: data.thumbnail,
  };
}
