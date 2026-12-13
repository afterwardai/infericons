<p align="center">
  <img src="brand/banner.png" alt="Infericons. Every logo in inference. Logos and icons for React and SwiftUI." width="100%">
</p>

# Infericons

Every logo in inference, for React and SwiftUI.

**2,870 assets:** 1,424 vector icons and 1,446 company logos.

| Set | Count |
|---|---|
| Model families | 95 |
| Model labs | 124 |
| Inference providers | 344 |
| LLM gateways | 188 |
| Neoclouds | 50 |
| Hyperscalers | 14 |
| GPU providers | 224 |
| GPU and chip companies | 108 |
| Sandbox companies | 58 |
| Generic glyphs | 37 |

One company can be in more than one set. Not every company has a logo.
[`NOTICE.md`](NOTICE.md) states what you can redistribute.

[Install](#install) · [React](#react) · [SwiftUI](#swiftui) ·
[Gallery](#gallery) · [Architect](#architect) · [Contribute](CONTRIBUTING.md) ·
[License](#logos-and-license)

## Install

### React

```bash
npm install infericons
```

Needs React 18 or newer.

```tsx
import { Infericon } from 'infericons'

<Infericon id="claude" size={24} />
```

### Keep your bundle small

Import one icon, or one set. Your app then ships only that artwork.

| Import | Gives | Minified, gzipped |
|---|---|---|
| `infericons` | one named icon, such as `Claude` | about 1 KB for one |
| `infericons` | `<Infericon id="…" />`, any logo | about 53 KB, then each logo as it shows |
| `infericons/glyphs` | interface icons | per icon |
| `infericons/gpus` | `<GpuLogo id="h100-sxm" />` | 2 KB |
| `infericons/sandboxes` | `<SandboxLogo id="…" />` | 8 KB |
| `infericons/labs` | `<LabLogo id="…" />` | 45 KB |
| `infericons/models` | `<ModelLogo id="claude-sonnet-5-5" />` | 126 KB |
| `infericons/providers` | `<ProviderLogo id="…" />` | 236 KB |
| `infericons/logo` | `<CompanyLogo>`, every company | 1.1 MB |

Also: `infericons/gateways`, `/neoclouds`, `/hyperscalers`, `/gpu-providers`
and `/gpu-companies`. Each set exports `ids`, the ids that it can draw.

Sizes are JavaScript only. A set also has raster logos, as separate WebP files
of about 2 KB each. Vite puts files below 4 KB into the JavaScript: set
`build.assetsInlineLimit` to `0` to keep them out.

### SwiftUI

In `Package.swift`:

```swift
dependencies: [
  .package(url: "https://github.com/afterwardai/infericon", branch: "main")
],
targets: [
  .target(name: "App", dependencies: [
    .product(name: "Infericons", package: "infericon"),
    .product(name: "InfericonsDirectory", package: "infericon"),  // company logos
  ])
]
```

In Xcode, choose **File > Add Package Dependencies** and paste the URL.

Needs Swift 5.9, and iOS 16, macOS 13 or visionOS 1.

## React

`<Infericon>` draws any logo from its id: a company, a brand, a model name, a
GPU or a glyph.

```tsx
import { Infericon } from 'infericons'

<Infericon id="openai" size={24} />
<Infericon id="claude" variant="text" size={24} />
<Infericon id="claude-sonnet-5-5" size={24} title="Claude" />
<Infericon id="h100-sxm" size={24} />
<Infericon id="gpu" size={24} />
```

Known ids autocomplete, and an unknown id draws nothing. `variant` is `color`
unless you say. The component downloads only the logos that it shows. Because of
that, an empty box of the same size shows until the logo arrives, and
`renderToString` gives that box. Your build holds one small file for each logo.

When you know the logo as you write the code, import it by name. It shows at
once:

```tsx
import { ClaudeColor, Openai, GpuGlyph } from 'infericons'

export function Models() {
  return (
    <>
      <ClaudeColor size={24} />
      <Openai size={24} title="OpenAI" />
      <GpuGlyph size={24} />
    </>
  )
}
```

A mono icon takes the text color. Pass `title` to name an icon for screen
readers. An icon without a title is decoration.

Find an icon from a model name:

```tsx
import { brandForModel } from 'infericons/catalog'
import { InferenceIcon } from 'infericons/registry'

<InferenceIcon id={brandForModel('claude-sonnet-5-5') ?? ''} size={24} />
```

Show a logo for each company of one kind:

```tsx
import { companiesIn } from 'infericons/catalog'
import { CompanyLogo } from 'infericons/logo'

companiesIn('sandbox').map((c) => <CompanyLogo key={c.id} id={c.id} size={24} title={c.name} />)
```

| Import | What it gives | Bundle |
|---|---|---|
| `infericons` | one component for each icon | small, tree-shakable |
| `infericons/catalog` | names, ids and categories | data only |
| `infericons/registry` | icons by id | every icon |
| `infericons/logo` | `CompanyLogo`, vector or raster | every icon |
| `infericons/directory` | URL of each company logo | URLs only |

Raster files are resolved with `new URL(..., import.meta.url)`, which Vite and
webpack 5 understand.

## SwiftUI

```swift
import Infericons
import InfericonsDirectory  // only for company logos
import SwiftUI

struct Models: View {
  var body: some View {
    HStack {
      BrandIcon(.claude, size: 24)
      BrandIcon(.openai, variant: .mono, size: 24)
      InferenceGlyph.gpu.image
      CompanyLogo("e2b", size: 24)
    }
  }
}
```

```swift
InferenceCatalog.shared.brand(forModel: "claude-sonnet-5-5")
InferenceCatalog.shared.organizations(in: .sandbox)
```

The icons are in an asset catalog, which Xcode compiles. `swift build` alone
does not compile it, so the images do not load in a command line build.

## Gallery

Search every logo and copy its React, SwiftUI or SVG code.

```bash
git clone https://github.com/afterwardai/infericon.git
```

```bash
cd infericon && npm install && npm run preview
```

```bash
open preview/index.html
```

- Press `/` to search. A GPU name such as `h100` finds its maker.
- Choose **React**, **SwiftUI** or **SVG**, then press **Copy** on a logo.
- Open a logo to see each variant and to download its file.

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

## Update the set

To add or fix a logo, read [CONTRIBUTING.md](CONTRIBUTING.md). The commands below
are for maintainers.

`assets/`, `catalog/`, `preview/` and the generated sources are build outputs.
Change the sources or the scripts, not those files.

| Command | What it does |
|---|---|
| `npm run fetch` | downloads the site icon of each company that has none; `-- --refresh` reads the public directories again |
| `npm run collect` | copies the artwork and writes `catalog/catalog.json` |
| `npm run build` | writes both packages and compiles the React one; needs `cwebp` (`brew install webp`) |
| `npm run check` | renders every icon and checks the catalog |
| `npm run preview` | writes the gallery |
| `npm run brand` | draws the [brand kit](brand/README.md), icons and social image again |

To add a company or a model, add a row to
[`data/companies.yaml`](data/companies.yaml) or
[`data/model-families.yaml`](data/model-families.yaml). Then run `fetch`,
`collect`, `build` and `check`, in that order. Look at the gallery after a
fetch, because a site can serve a placeholder icon.

`collect` needs macOS with Swift, and private Architect checkouts (`inferx`,
`compute-hub` and `compute-spot`) beside this folder or under
`INFERICON_SOURCES`. `node scripts/collect.mjs --refresh-models` reads the model
list again. `build`, `check` and `preview` need only this repository.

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
