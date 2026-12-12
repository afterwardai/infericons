# Contributing to Infericons

Thank you. The most useful change is a logo that is missing or out of date. If
you cannot open a pull request, [open a logo issue](https://github.com/afterwardai/infericon/issues/new?template=logo.yml).

## Set up

You need Node 24 and git. A raster logo also needs `cwebp`
(`brew install webp` or `apt-get install webp`). Swift changes need Xcode 16 or
newer.

```bash
git clone https://github.com/afterwardai/infericon.git
```

```bash
cd infericon && npm install
```

## Add a logo

1. Take the official artwork from the owner's brand or press page. Do not
   redraw, trace or recolor it.
2. Put the files in `contrib/logos/<id>/`. The `id` is lower case words joined
   by `-`, such as `example-labs`.

   | File | When |
   |---|---|
   | `color.svg` | the mark in its colors |
   | `mono.svg` | one ink; use `currentColor` so it follows the text color |
   | `logo.png` or `logo.jpg` | only when no vector exists; square, 256 px |

3. Add an entry to `contrib/logos.yaml`, and remove the `[]` line if it is
   still there.

   ```yaml
   - id: example-labs
     name: Example Labs
     website: https://example.com
     categories: [inference-provider]
     source: https://example.com/brand
   ```

   Categories: `lab`, `inference-provider`, `gateway`, `neocloud`,
   `hyperscaler`, `gpu-provider`, `gpu-company`, `sandbox`.

   To replace the logo of a company that is already in the set, use its `id`.
   Search the gallery to find it.

4. Build and check.

   ```bash
   npm run build
   ```

   ```bash
   npm run check
   ```

5. Look at your logo on light and dark ground.

   ```bash
   npm run preview && open preview/index.html
   ```

6. Commit your files **and** the files that the build wrote, then open a pull
   request.

An SVG needs a `viewBox` and must be under 100 KB. The build refuses one with a
script, a style block, an embedded image or an outside link, because the markup
goes into web pages.

## What not to edit

The build writes these. Change their source instead.

- `catalog/catalog.json`, `assets/`
- `packages/react/src/` except `createIcon.ts` and `createLogo.ts`
- `packages/react/assets/`
- `swift/Sources/*/Resources/`, `swift/Sources/Infericons/Generated/`

`npm run fetch` and `npm run collect` rebuild the whole set from sources that
only maintainers have. You do not need them.

## Checks

CI runs these on each pull request.

| Command | Does |
|---|---|
| `npm run lint` | lints and checks the format of the JavaScript and TypeScript ([Biome](https://biomejs.dev)) |
| `npm run format` | fixes the format |
| `npm run typecheck` | typechecks the React package |
| `npm run build` | writes both packages |
| `npm run check` | renders every icon and checks the catalog |
| `npm run swift:lint` | lints and checks the format of the Swift (`swift format`) |
| `npm run swift:format` | fixes the Swift format |
| `swift build` | builds the Swift package |
| `xcodebuild test -scheme Infericons-Package -destination 'platform=macOS'` | tests the Swift package |

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org), such as
`feat: add the Example Labs logo`.

## Logos and license

The code is [MIT](LICENSE). Logos belong to their owners, and this repository
grants no right to them. Send only artwork that its owner publishes for others
to use. An owner can ask for removal with an issue.
