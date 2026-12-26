# zac.ong

My personal site: a home page with my live Discord status, a blog, the music I'm listening to, and a guestbook you can sign and draw in.

Built with [Next.js](https://nextjs.org) (App Router), [Tailwind CSS](https://tailwindcss.com), [Motion](https://motion.dev), MDX and [Turso](https://turso.tech), and deployed on [Vercel](https://vercel.com).

## Running locally

You need [Bun](https://bun.sh) and Node.js 22 or newer.

```bash
git clone https://github.com/Trixzyy/zac.ong.git
cd zac.ong
bun install
cp .env.local.example .env.local
bun run migrate   # creates the guestbook tables in ./local.db
bun dev
```

The site runs at http://localhost:3000. The home page and blog need no configuration. Signing in needs OAuth keys, and the music page needs a ListenBrainz username.

## Environment variables

[`.env.local.example`](.env.local.example) explains where to get each value.

| Variable                | Needed for           | Purpose                                                                                  |
| ----------------------- | -------------------- | ---------------------------------------------------------------------------------------- |
| `TURSO_DATABASE_URL`    | Guestbook            | Address of the libSQL database, or a local `file:` path                                  |
| `TURSO_AUTH_TOKEN`      | Guestbook, on Turso  | Access token for the database                                                            |
| `DISCORD_CLIENT_ID`     | Sign-in with Discord | OAuth application id                                                                     |
| `DISCORD_CLIENT_SECRET` | Sign-in with Discord | OAuth application secret                                                                 |
| `DISCORD_REDIRECT_URI`  | Optional             | Overrides the OAuth callback address, for example on another port or host                |
| `GITHUB_CLIENT_ID`      | Sign-in with GitHub  | OAuth application id                                                                     |
| `GITHUB_CLIENT_SECRET`  | Sign-in with GitHub  | OAuth application secret                                                                 |
| `ADMIN_USER_IDS`        | Optional             | Comma-separated Discord user ids that may delete any guestbook entry and connect Spotify |
| `DISCORD_WEBHOOK_URL`   | Optional             | Sends each new guestbook entry to a Discord channel                                      |
| `LISTENBRAINZ_USERNAME` | Music page           | Whose listening history to show                                                          |
| `LISTENBRAINZ_TOKEN`    | Optional             | Identifies the site to ListenBrainz. Public profiles work without it                     |
| `SPOTIFY_CLIENT_ID`     | Optional             | Shows the song playing on Spotify, see [Spotify](#spotify)                               |
| `SPOTIFY_CLIENT_SECRET` | Optional             | Spotify application secret                                                               |

## Scripts

| Command             | What it does                                           |
| ------------------- | ------------------------------------------------------ |
| `bun dev`           | Starts the development server                          |
| `bun run build`     | Builds for production                                  |
| `bun run lint`      | Runs ESLint and fails on warnings                      |
| `bun run typecheck` | Checks types                                           |
| `bun run test`      | Runs the tests                                         |
| `bun run format`    | Formats everything with Prettier                       |
| `bun run migrate`   | Creates or updates the database tables. Safe to re-run |

GitHub Actions runs all the checks on every pull request.

## Spotify

ListenBrainz keeps the listening history, but learns about Spotify plays 20 minutes or more after they happen. Connecting Spotify as well shows the current song and the latest plays within seconds. Without it the page uses ListenBrainz alone.

1. Create an app at https://developer.spotify.com/dashboard with the Web API selected and the redirect address `https://www.zac.ong/login/spotify/callback`. The account needs Spotify Premium.
2. Set `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`, and add your Discord user id to `ADMIN_USER_IDS`.
3. Sign in to the site with Discord, then open `/login/spotify` and approve.

Spotify ends the connection after six months. The page falls back to ListenBrainz until you open `/login/spotify` again. To connect in development, open the site at `http://127.0.0.1:3000`, because Spotify doesn't accept `localhost`, and register `http://127.0.0.1:3000/login/spotify/callback`. Discord sign-in must use the same host, through `DISCORD_REDIRECT_URI`.

## Writing a post

Add an `.mdx` file to `content/posts`. Its name becomes the address, `/posts/<name>`. Images go in `public/blog`.

```mdx
---
title: "A new post"
date: "2026-01-31"
description: "Shown in the list, in search results and in the feed."
tags: ["tech"]
image: "/blog/a-new-post/thumbnail.png" # optional, shown when hovering over the post in the list
draft: true # optional, only visible in development
archived: false # optional, moves the post from /blog to /archive
---
```

## How it fits together

- `app` holds the routes, and `components` the interface. The home page is the reference for how every page looks and moves. New pages should use `Stagger` and `StaggerItem` from `components/motion.tsx`, `PageHeader`, and `Prose` for long text.
- `lib/content.ts` reads and validates the posts. MDX is compiled on the server, so none of it reaches the browser.
- `lib/auth` handles OAuth and sessions. The browser holds a random token, and the database only its hash.
- `lib/guestbook` holds the rules for entries, and `lib/actions` the server actions that use them.
- `lib/music` reads history from ListenBrainz, and the current song from Spotify when it is connected. `now.ts` combines the two, and `artwork.ts` takes album covers from Spotify where it can. An open music page asks `/api/music/live` for changes every 15 seconds.
- `lib/security-headers.ts` lists every outside host the browser may contact. Add new ones there.

## Using this code

Please read the [license](LICENSE.txt), and remove my personal information (posts, images, links) from any copy.
