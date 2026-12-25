export const site = {
    name: "zac.ong",
    url: "https://zac.ong",
    author: "Zac",
    description: "Zac is a Computer Science student building APIs and scalable web systems.",
    email: "info@zac.ong",
    discordUserId: "992171799536218142",
} as const;

export const absoluteUrl = (path: string) => new URL(path, site.url).toString();

export const ogImageSize = { width: 1200, height: 630 };
