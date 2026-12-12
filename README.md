# Infericons

Logos and icons for the inference market, for React and SwiftUI: model
families, model labs, inference providers, gateways, neoclouds, hyperscalers,
GPU providers, GPU and chip companies, sandbox companies, projects, tools and
generic glyphs.
[`NOTICE.md`](NOTICE.md) states what you can redistribute.

## Install

React:

```bash
npm install github:afterwardai/infericon
```

SwiftUI, in `Package.swift`:

```swift
.package(url: "https://github.com/afterwardai/infericon", branch: "main")
```

## React

```tsx
import { Claude, Openai, GpuGlyph } from 'infericons'               // tree-shakable
import { InferenceIcon } from 'infericons/registry'                  // by id; imports every icon
import { brandForModel, organizations } from 'infericons/catalog'    // data only
import { directoryLogos } from 'infericons/directory'                // URL of each organization logo

<Claude size={20} />
<InferenceIcon id={brandForModel('claude-sonnet-5-5') ?? ''} title="Claude" />
<img src={directoryLogos['e2b']} alt="E2B" height={20} />
```

A mono icon takes the text color. Raster files are resolved with
`new URL(..., import.meta.url)`, which Vite and webpack 5 understand.

One logo for any company, vector when there is one:

```tsx
import { CompanyLogo } from 'infericons/logo'
import { companiesIn, modelFamilies } from 'infericons/catalog'

companiesIn('sandbox').map((c) => <CompanyLogo key={c.id} id={c.id} size={20} title={c.name} />)
```

## SwiftUI

Add the package, then:

```swift
import Infericons
import InfericonsDirectory   // only if you show directory logos

BrandIcon(.claude, size: 20)
InferenceBrand.openai.image(.mono).foregroundStyle(.secondary)
InferenceGlyph.gpu.image
InferenceCatalog.shared.brand(forModel: "claude-sonnet-5-5")
DirectoryLogo.image(for: "e2b")
CompanyLogo("e2b", size: 20)
InferenceCatalog.shared.organizations(in: .sandbox)
```

The icons are in an asset catalog, which Xcode compiles. `swift build` alone
does not compile it, so the images do not load in a command line build.

## Architect

| Variant | What it is | React | Swift |
|---|---|---|---|
| `color` | navy mark | `ArchitectColor` | `.color` |
| `white` | white mark, for dark ground | `ArchitectWhite` | `.white` |
| `full` | mark and wordmark, dark text | `ArchitectFull` | `.full` |
| `full-white` | mark and wordmark, all white | `ArchitectFullWhite` | `.fullWhite` |
| `mono` | bare prompt, takes the text color | `Architect` | `.mono` |

```swift
BrandIcon(.architect, variant: .fullWhite, size: 32)
```

The market icons of the brand kit are glyphs named `architect-*`.

## Add a company or a model

Add a row to [`data/companies.yaml`](data/companies.yaml) or
[`data/model-families.yaml`](data/model-families.yaml). Then run `npm run fetch`,
which downloads the site icon of each company that has none, and `collect`,
`build` and `check`. `npm run fetch -- --refresh` reads the public directories
again. Look at the gallery after a fetch: a site can serve a placeholder icon.

## Update the set

`assets/`, `catalog/` and the generated sources are build outputs. Change the
sources or the scripts, not those files.

```bash
npm install
```

```bash
npm run collect
```

```bash
npm run build
```

```bash
npm run check
```

`collect` reads the `inferx`, `compute-hub` and `compute-spot` checkouts beside
this folder (or under `INFERICON_SOURCES`), and needs macOS with Swift. Run
`node scripts/collect.mjs --refresh-models` to read the model list again.
`npm run preview` writes a gallery to `preview/index.html`. Press `/` to search,
pick React, SwiftUI or SVG, then press Copy on a logo. Open a logo to see each
variant and to download its file.

Run the Swift tests with Xcode:

```bash
xcodebuild test -scheme Infericons-Package -destination 'platform=macOS'
```

## Logos and license

The code is under the [MIT license](LICENSE). The logos are not.

Each logo and name is the property and trademark of its owner. They are here
only to identify that company, model or product. Their presence does not mean
that the owner endorses this project, and this repository gives you no right to
use them. Follow the brand rules of each owner. [NOTICE.md](NOTICE.md) states
the source and license of each set, and some sets have no license.

If you own a logo and want it changed or removed, open an issue.
