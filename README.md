# Miku Battle — miku.gg All-Stars

A browser card battler starring the casts of miku.gg novels: *Adoptive Life RPG*, *Infernal Harmony*, *Between the Peaks*, *The Lifeguard has Teeth*, *The yuri assist*, *Atarashī gakkō; Secret Garden!*, *Bloodline*, *Fake It to Make It!*, *New Haven*, *DUMB SUPER FANTASY RPG*, *Legend of You*, *Doki Doki Literature Club*, *Flaming, Lust, and Pain.*, *Paradiso Suburbia*, *Siren's Cove Resort*, *Grove Keeper*, *Phantastic Experiments*, *Phantom Dream*, *Emiro.exe Has Logged In*, *Grim & Spook* and *Protectors*, and the one-girl novels *Anna*, *Everythin' with Amy Lyn*, *Hina*, *Nala*, *Saya*, *Sweet Garlic*, *Can Anyone Love Maia?*, *Cordelia*, *Hanako Ikezawa*, *Lilly Satou*, *Meditate with Yllara*, *Seraphina*, *Stranded terrestrial*, *Valerian*, *Your Loving Maid*, *Exodus: Bound for Beyond*, *In Her Care*, *Pastures Unknown: Repasteurized*, *Katya*, *Cranky Roommate* and *Nupta Daemoni*, plus *Noble One*, *Integrated Domestic Android*, *Reincarnation Colosseum* and *WTF STEP BRO* in NSFW mode.

**Play:** https://miku-battle.org

It installs as an app (Chrome/Edge: the install icon in the address bar; phones: "Add to Home Screen") and works offline after the first load, except music, which streams from the miku.gg CDN, and costumes, which are kept for offline use once they've been shown.

## Running locally

Open `game/index.html` directly, or serve the `game/` folder to get offline support too (service workers don't run from `file://`):

```sh
npx serve game
```

## Card Maker

`game/maker.html` (https://miku-battle.org/maker.html) makes cards from any miku.gg novel export: drop in
the `.json`, and it lists the novel's characters with a first draft of each card. Tune stats and keywords, build the attack visually (a searchable
gallery of every style, or move → hit → impact from parts, with emoji, color, sound and sky pickers; it replays as you edit),
entrance and quote, build relationships with their close-up scene and duo attack, and play them all live on the game's own
board (it runs `index.html?maker` in a frame, driven by `js/maker-bridge.js`). The Export tab writes the result as
`game/js/data.js` entries; work is kept per novel in the browser and can be saved to a file.

## Layout

| Path | What |
| --- | --- |
| `game/` | The whole game: plain HTML/CSS/JS, no build step. This folder is what gets published. |
| `game/assets/manifest.js` | Characters, sprites, backgrounds, items and music of the novels. Generated. |
| `game/assets/music/` | Songs made for the game. Register each in `MB.SONGS` (`game/js/data.js`); `foes` makes it that character's battle theme. |
| `game/js/avatars.js` | The unlockable profile pictures. Generated. |
| `game/js/config.js` | Where the images live (the R2 bucket). |
| `game/sw.js` | Service worker for offline play. Bump `ASSETS` after changing images in the bucket. |
| `tools/fetch_assets.py` | Downloads the images for the novels in `novels/` (kept local, not in the repo), uploads them to the bucket and writes the manifest. `--local` writes them to `game/assets/` instead, for trying out a new novel before uploading. |
| `tools/outfit_sheets.py` | Contact sheets of a novel's outfits, to check them by eye before uploading. |
| `tools/novel_brief.py` | Condenses the novels into a design brief (characters, items, backgrounds, music). |
| `tools/check_game.js` | Validates the cards, bonds and story against the manifest and plays AI-vs-AI battles (`node tools/check_game.js`). |
| `tools/check_save.js` | Checks randomized starting cards, save migration and NSFW defaults (`node tools/check_save.js`). |
| `game/js/effects.js` | Card abilities as data (effect specs) and the texts written from them. |
| `game/js/missions.js` | Daily missions, Glitter, crafting, Shiny cards and Story stars (rewards and prices in `MB.GLITTER`, missions in `MB.MISSIONS`, star challenges in `MB.Stars`). |
| `game/js/arena.js` | The Arena's Deathpick mode (draft a deck, battle rivals: leaders, card offers, opponents and rewards in `MB.ARENA`) and Casual PvP's rewards (`MB.PVP`). |
| `game/js/net.js` | Casual PvP: quick match, friend rooms and the lockstep battle over the PvP relay (`server/pvp/`). |
| `game/js/story.js` | Story mode: the four acts, their maps, the main quests and side quests, and every scene's dialogue (`MB.ACTS`). |
| `game/js/storymap.js` | The Story screen: the map, the quest panel and the visual-novel scenes. |
| `game/js/result.js` | The result screen after a battle: the title, the battle in numbers, Story stars and the rewards dealt in as tiles. |
| `game/js/credits.js` | The Credits modal: each novel's creator (`MB.CREDITS`) with links to their miku.gg author and novel pages. `tools/check_game.js` fails if a novel isn't credited. |
| `game/js/scenefx.js` | Cutscene effects for Story scenes: the sky tearing open, lighting (power cuts, candles, night, rift glow), flashes, shakes and flickering lights. |
| `.claude/skills/add-novel/` | The Claude Code skill for adding a novel: workflow, effect reference, animation catalog. |
| `tools/sync_avatars.py` | Turns the pictures in the `card-images` bucket into profile pictures and pack art. Run it after adding pictures there. |
| `tools/sync_maps.py` | Copies the Story maps from the `map-images` bucket into `game-assets/maps/` as WebP. |
| `tools/migrate_to_r2.py` | One-off: copied `game-assets` from Supabase Storage to R2. Safe to run again; it skips what R2 already has. |

## Images (Cloudflare R2)

The images are not in the repo. They live in the public Cloudflare R2 bucket `game-assets` (R2 has no egress fees; they used to be served from Supabase Storage, whose free plan ran out of cached egress):

- `sprites/`, `backgrounds/`, `items/`, `portraits/`: from `tools/fetch_assets.py`
- `sm/sprites/`: half-size sprite copies used for cards and the board, so they stay sharp when drawn small
- `avatars/`, `packs/`: profile picture thumbnails and the Common/Rare/Epic pack art, made by `tools/sync_avatars.py` from the `card-images` bucket
- `maps/`: the Story act maps, copied by `tools/sync_maps.py` from the `map-images` bucket

The source pictures stay in the Supabase Storage buckets `card-images` and `map-images`, which only the tools read.

The game only reads public URLs and needs no key. The tools write to the buckets, so they need the keys in the environment (never commit them): an R2 API token with Object Read & Write (Cloudflare dashboard > R2 > Manage API tokens), plus the Supabase secret key for the tools that read the source buckets:

```sh
SUPABASE_SECRET_KEY=sb_secret_... R2_ACCOUNT_ID=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... py tools/sync_avatars.py
```

Attack expressions are authored per character in `tools/attack_emotions.py`: Lisa's Sleepy Slouch uses
`tired`, Pepita's Panic Pizza Toss uses `scared`, and Clara Click's B-Baka Heartbreak uses `embarrassed`.
The importers resolve these into each outfit's `sprites.attack`; the battle and gallery use that role,
and fused partners each keep their own expression. Outfits with fewer emotions use related expressions
from the same outfit, then neutral; outfits with none of those retain their existing attack artwork.

After editing those choices, preview with `py tools/sync_attack_emotions.py`. Add `--source-dir PATH`
for each directory containing novel exports. With the R2 environment variables above, add `--upload`
to upload missing sprites at both sizes and verify public URLs before updating both manifests.
The preview report is written to the ignored `game/assets/attack-emotion-report.json`. If an export is
unavailable, the tool can still choose among that character's already-imported expressions.

## PvP

**Arena → Casual PvP** pits your active deck and leader, at your card levels, against another player's. Both browsers run the same battle from one shared seed (the engine's randomness is seeded, `game/js/engine.js`) and send each other only their moves. Each player's battle has the sides swapped so both see themselves at the bottom. Every end of turn carries a digest of the battle state, so a desync ends the match instead of letting the two games drift apart. `node tools/check_game.js` replays every AI battle that way, move for move.

Players are only matched on exactly the same cards and rules (`MB.Net.build()`), so every copy of the game must be the same version: the website and the itch.io upload are published together (see Deploying). The PvP screen shows who else is in the lobby (searching, or just looking) and says when someone can't be matched because they're on another version or NSFW setting. After a match, both players can press **Rematch** to play again in the same room; leaving the result screen hangs up.

Matches go through our relay at `wss://pvp.miku-battle.org` (`MB.PVP_URL` in `game/js/config.js`): a Cloudflare Worker in `server/pvp/` with one Durable Object per channel (the lobby, each match room, each friend code). It only forwards messages and tracks who is in a channel; it knows nothing about the game. Deploy it with `cd server/pvp && npm install && npx wrangler login && npx wrangler deploy` (wrangler creates the `pvp` DNS record). Test it with `npx wrangler dev` and `node test.js`. With `MB.PVP_URL` empty the Arena hides PvP, except in developer mode or with `?pvp=local` in the address, where matches run between tabs of one browser.

## NSFW mode

**⚙️ → NSFW mode (18+)** adds the NSFW novels, outfits and backgrounds (tagged `nsfw` in the manifest by `tools/fetch_assets.py`, filtered out by `game/js/content.js` when the mode is off). New games and progress resets start with this setting off. An existing game remembers your choice.

## Saves

Progress lives in the browser's `localStorage`. **⚙️ → Export / Import** moves it between browsers or devices. The save format is versioned; see `SAVE_VERSION` and `MIGRATIONS` in `game/js/ui.js`.

New games receive a random Common starter deck with 20 cards. The starting selection is saved with your progress, so refreshing or using **Starter** in the deck builder restores the same cards. Resetting progress rolls a new selection; existing saves keep their cards.

## Deploying

Every push to `main` publishes `game/` to GitHub Pages via `.github/workflows/pages.yml`, and, when `game/` changed, to itch.io via `.github/workflows/itch.yml` (butler, `html` channel; needs the `ITCH_API_KEY` secret; the game is found by its title "Miku Battle", or set the `ITCH_TARGET` repository variable to `user/game`). Keeping the two in step keeps itch players in the same PvP pool as the website's.

The store cover is `tools/cover/cover-vs.html`; `tools/cover/render.ps1` renders it to `output/`.

## Credits

Characters, art and music come from the miku.gg novels they are based on and belong to their creators.
