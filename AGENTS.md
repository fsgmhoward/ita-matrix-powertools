# ITA Matrix Powertools

This fork adds booking links to the selected itinerary on ITA Matrix. Users install the generated [userscript](ita-matrix-powertools.user.js) directly from `fsgmhoward/ita-matrix-powertools` on `master`. This fork does not publish to extension stores.

## Where to start

- If the whole sidebar is missing, check [page detection](src/matrix5/index.ts), [Matrix selectors](src/matrix5/settings/itaSettings.ts) and [itinerary parsing](src/matrix5/parse/itin.ts). The parser clicks Matrix’s Copy as JSON button and temporarily intercepts the clipboard write. The offline tests simulate this interaction.
- If one provider is missing, check its factory under [links](src/matrix5/links/), carrier filters, passenger limits and supported trip types. The [sidebar renderer](src/matrix5/print/links.tsx) catches factory errors and logs warnings. The optional affiliate redirect runs on click, so compare the generated href with the final destination.
- For provider history, evidence and unresolved issues, read [BOOKING-LINKS.md](BOOKING-LINKS.md). Keep findings there so future audits have one reference. China Southern, ITA Airways, Etihad and Olympic Air use [manual booking forms](src/matrix5/links/manual.js). For multi-city searches, check the [current capability notes](BOOKING-LINKS.md#current-capabilities-in-0574) before changing eligibility. Some sites support manual entry only. [Southwest](src/matrix5/links/airlines/wn.js) requires the second leg to start where the first ends.

## Changing booking links

1. Check current public examples or provider documentation. Use synthetic itineraries for live checks. Verify that the destination actually retains the requested search. A successful HTTP response may be a homepage, CAPTCHA or empty form.
2. Put reusable URL builders in [search.js](src/matrix5/search.js). [links/index.ts](src/matrix5/links/index.ts) discovers provider modules recursively through webpack. Register a factory under `airlines`, `otas` or `meta`. See [Southwest](src/matrix5/links/airlines/wn.js) and the [shared search factories](src/matrix5/links/otas/search.js).
3. Use `currentItin.itin` for the selected slices and `getCurrentSegs()` for individual flights. Preserve local departure dates with `isoDate`. Only an exact reversal of both airports is a round trip. Keep open jaws and multi-city trips intact or omit unsupported links. Test successive and disconnected legs separately, including at and beyond any known leg limit.
4. Use `validatePax` for provider-specific counts and ages and `getCabin` for cabin overrides. Matrix may supply only a passenger total. Preserve manual corrections made through **Passengers**.
5. Distinguish exact-flight links, route searches and manual forms in the UI. Document limitations and update [the changelog](changelog.md) for user-visible changes.

## Build and verify

The tested setup uses Node.js 22, npm 10, Bash and protoc 3.12.4. Run from the repository root.

```sh
npm ci
npm run type-check
npm test
```

- Run `npm ci` on a fresh checkout or after dependency changes. It installs Git hooks and generates Priceline and Google Flights types. After editing [protobuf schemas](proto/), run `npm run build:proto` before type-checking.
- `npm test` rebuilds both scripts and runs [offline jsdom tests](test/links.test.cjs) against the generated userscript. Add regression cases for affected trip types, passenger overrides and regional links. Live provider behavior needs separate verification.
- For runtime changes, edit source and include the rebuilt `ita-matrix-powertools.user.js` and `script_minified.js` in the same commit. Leave ignored `src/generated/` and `webext/` out of Git. Documentation-only edits need no rebuild.

## Documentation and Git

- Keep [English](README.md) and [Simplified Chinese](README.zh-CN.md) instructions aligned, with reciprocal links and the FlyerTalk discussion. Keep installation focused on the repository script. Keep the personal-use note, upstream credit and local AUTHORS link in both guides. The namespace, homepage, support, icons and update URLs in [header.js](header.js) belong to this fork. Bump the package version and rebuild for userscript updates.
- Use the configured Git identity and GPG signing when committing. If the key is locked, ask the maintainer to unlock it locally. Keep credentials and machine-specific key details out of the repository. Push only when requested.
