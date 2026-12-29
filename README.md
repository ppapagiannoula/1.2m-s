# 1.2 m/s, an audio object

A music player drawn as a compact disc. Angular 21, standalone components, Signals, SCSS, no runtime dependencies beyond Angular.

Design: [Figma](https://www.figma.com/design/DIuWABpMhk5qlZRYMT9y9x/1.2-m-s?node-id=1-4). Original brief: [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md).

Live at https://onepointtwo.space. Every push to `main` is tested, built and deployed to GitHub Pages by `.github/workflows/deploy.yml`.

## Run

Needs Node 24 (or 20.19+ / 22.12+).

| Task                              | Command         |
| --------------------------------- | --------------- |
| Install                           | `npm install`   |
| Develop, at http://localhost:4200 | `npm start`     |
| Test                              | `npm test`      |
| Production build, into `dist/`    | `npm run build` |

## What works

- Play, pause, stop, previous, next, shuffle, repeat, seek (24 stations), volume, lid.
- Import MP3 files (picker or drag and drop) or a direct audio URL. Imports are kept in IndexedDB and never uploaded.
- Ten-band equalizer with preamp on the Web Audio API: eight presets, an editable Custom curve, and your own named presets saved in the browser.
- Queue: tracks you queue in the Library table play next, then the library carries on in order. Light and dark themes. Ctrl+G shows the design grid. Space plays or pauses.
- **Your disc** (section 05): a playlist mixing Apple Music songs and your library tracks ("To disc" in the Library table). Reorder, name it, add a note and a cover, and share it as a link. For an imported file you can confirm its Apple Music match, so the link carries the 30-second preview and store link; unmatched files go by name only.
- **Apple Music search:** songs, albums and artists, with 30-second previews that play on the main disc.
- **Storage:** Add audio shows what imported files take up in the browser and can remove them all.
- **Stations:** the current track in six equal parts, with the playing part marked. Click a caption to play that part, a bead to seek, a lid to open it.

Not built yet: Spotify, full-song Apple Music playback, saving several playlists or exporting them. `MusicProvider` is the starting point for another source.

## Structure

```
src/app/
  core/        Track model, formatting, notices, preferences, theme
  shared/      Pill, section heading, theme toggle, toast, grid overlay
  features/
    player/    AudioPlayerService, PlaybackService, disc, transport, volume, page
    library/   MusicLibraryService, IndexedDB store, providers, list, table, import
    discover/  Apple catalog search, preview player, collection
    equalizer/ presets, EqualizerService, bead plot, card, gallery
    disc-story/ "The disc" and "Stations" sections
    share/     shared disc link and page
    not-found/ 404 page, also shown for a broken shared link
src/styles/    design tokens, themes, mixins, breakpoints
public/        fonts and exported Figma artwork
```

## Decisions

- **One owner per job.** `AudioPlayerService` is the only code that touches the audio element. `PlaybackService` decides what plays next (queue, shuffle, lid). `EqualizerService` owns the Web Audio graph. Components read signals and emit intent.
- **Audio graph:** element → preamp → 10 peaking filters (Q 1.4, ±12 dB) → output. The `AudioContext` is created on the first play, as browsers require a gesture.
- **Cross-origin audio:** the element uses `crossorigin="anonymous"` so the equalizer can read it. A remote server without CORS headers cannot be played.
- **Object URLs** are created and revoked only by `MusicLibraryService`.
- **Theming:** components use `--paper`, `--ink`, `--accent`, `--rule` and `--tint`. Edit the palette in `src/styles/_colors.scss`, type in `_typography.scss`, spacing in `_variables.scss`.
- **Preset names** follow Figma: Flat (normal), Bass (bass boost), Tech (techno). Custom is an addition from the brief.

## Apple Music search

Uses the public [iTunes Search API](https://performance-partners.apple.com/search-api): no key, no backend, called from the browser. Search text is sent to Apple.

- Apple allows about 20 calls a minute. Typing is debounced, answers are cached in memory and the client stops at the limit.
- Apple's terms allow previews only to promote its store: streamed, never saved, shown with a store link and "provided courtesy of iTunes". So previews play beside their link and never enter the library, queue or equalizer.
- The official "Listen on Apple Music" badge (`public/badges/`, from Apple's marketing tools, unaltered) sits in the bar shown while a preview plays.
- **Sharing** needs no server: the disc is encoded in the link after `#`, at most 40 tracks, never audio. Once published, the host must serve `index.html` for `/disc`.
- Full-song playback would need MusicKit: a paid Apple Developer account, a developer token signed on a server, and listeners with an Apple Music subscription.
- Another catalog: implement `MusicCatalog` (`features/discover/models/catalog.ts`) and swap the provider in `app.config.ts`.

## Extending

**Sample audio.** Six demo songs are in the library from the first visit. “Remove demos” takes them out and “Free demo audio” brings them back. It streams from the Internet Archive, so it needs a connection. Edit `src/app/features/library/data/sample-tracks.json`, or regenerate it from another item (file names must start with the track number):

```
node scripts/fetch-sample-library.mjs <archive-identifier> "<album>" "<licence>"
```

**Sound preset.** Add an entry to `PRESETS` in `src/app/features/equalizer/data/presets.ts` with one gain per band. The UI picks it up.

**Music provider.** Implement `MusicProvider` (`features/library/models/music-provider.ts`), then register it in `app.config.ts`:

```ts
{ provide: MUSIC_PROVIDERS, useClass: SpotifyProvider, multi: true }
```

Streaming services add limits: Spotify and Apple Music do not expose raw audio, so their tracks cannot pass through this equalizer and need their own playback SDKs.

## Credits

- Music: Riding Alone For Thousands Of Miles, _Brick City Love Song_ (Bad Panda 018), [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Non-commercial use only.
- Font: Roboto Flex, SIL Open Font License (`public/fonts/LICENSE-roboto-flex.txt`).
