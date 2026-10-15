# Garden logo

"Sprout, grounded, stretched soil": a painted sprout with two seed leaves growing from a mound of soil. It comes in two variants, matching the design system: **sage** for light mode and **slate night** for dark mode. Never mix the two on one surface.

| Path                                                        | Use                                                                                                                                               |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `assets/logo/garden-logo-light.svg`, `garden-logo-dark.svg` | Master artwork for both variants. Edit these, not the PNGs. Pages import them to show the logo in the product, such as the resting card (GAR-48). |
| `public/icon/16.png … 128.png`                              | The extension icon, slate night. WXT writes the manifest's `icons` from these.                                                                    |
| `public/icon/light/`                                        | The sage icon. Firefox shows it on light browser themes (see `wxt.config.ts`); Chrome has no equivalent and always shows the default set.         |
| `store/*/icon-128-store.png`                                | Chrome Web Store icon: the art at 96px with 16px of transparent padding, per the store's guidelines.                                              |
| `store/*/icon-512.png`                                      | High-resolution icon for store listings and Firefox Add-ons.                                                                                      |

The extension icons are cropped edge to edge: the painted disc touches all four sides of every file, so the logo reads as large as it can in the toolbar. The masters' `viewBox` is cropped to the disc for the same reason. The exception is `store/*/icon-128-store.png`, which keeps its 16px padding.

Sizes: 16 (toolbar), 32 (toolbar at 2x, Windows), 48 (extensions page), 96 (Firefox at 2x), 128 (install dialog and stores).

The painted brush texture comes from SVG filters, so keep the logo at 32px or larger in the product; below that its brushwork turns to mush.

## Regenerating the PNGs

The PNGs were rendered from the SVGs in Chromium and downscaled. Most command-line SVG converters render the filters differently, so render them in a browser.
