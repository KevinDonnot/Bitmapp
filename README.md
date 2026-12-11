<h1 align="center" height="130">Bitmapp<br></h1>
<p align="center">
   <a href="https://github.com/KevinDonnot/Bitmapp/releases" alt="Standalone releases" target="_blank">
      <img src="https://img.shields.io/badge/standalone-macOS%20%7C%20Windows%20%7C%20Linux-green" />
   </a>
   <a href="https://bitmapp.cc/tool/" alt="Webapp" target="_blank">
      <img src="https://img.shields.io/badge/webapp-bitmapp%2Ecc%2Ftool-green" />
   </a>
<br>
  <a href="https://www.gnu.org/licenses/why-affero-gpl.en.html" alt="AGPL 3.0" target="_blank">
    <img src="https://img.shields.io/badge/license-AGPL--3.0-yellow" />
  </a>
  <a href="https://creativecommons.org/licenses/by-nc-sa/4.0" alt="CC BY NC SA 4.0" target="_blank">
    <img src="https://img.shields.io/badge/license-CC--BY--NC--SA%204.0-yellow" />
  </a>
<br>
  <a href="https://buymeacoffee.com/kevindonnot" alt="Buy me a coffee!" target="_blank">
    <img src="https://img.shields.io/badge/donate%20-Buy%20me%20a%20coffee!-orange" />
  </a>
</p>
<br>

**Bitmapp is a free/libre image-screening software for exploring and generating halftone images.** It brings together more than 30 screening algorithms, ranging from historical techniques and conventional methods to procedural and experimental approaches, in a GPU-accelerated environment. It has been thoroughly tested in professional workflows on industrial offset presses. Developed by graphic designers [E+K — Élise Gay & Kévin Donnot](https://e-k.fr) Bitmapp is part of a larger research project funded by the Agora research grant that notably includes *Dot by Dot*, a book published by [Éditions B42](https://editions-b42.com/en/) featuring an extensive specimen showcasing the possibilities of Bitmapp.

- **Project Website:** [bitmapp.cc](https://bitmapp.cc)
- **Standalone versions:**  [macOS, Windows and Linux apps](https://github.com/KevinDonnot/Bitmapp/releases)
- **Web application:** [bitmapp.cc/tool](https://bitmapp.cc/tool)

## Features

-   **30+ screening algorithms** mixing historical, stochastic, procedural, geometric and computational approaches
-   **Optimized GPU processing and rendering** using WebGL
-   **Live preview** with infinite zoom
-   **Grayscale, RGB and CMYK**, including conversions using ICC profiles
-   **Tonal controls** with histogram and adjustment of input, midtones and output levels
-   **Standards-compliant output** in monochrome 1-bit TIFF and PDF formats
-   **Dot gain compensation** for offset, silkscreen, Risograph and HP Indigo printing

![Bitmapp screenshot](images/sceenshot_1.0.1.png)

## Algorithms

Bitmapp provides algorithms from various sources, from ordered dithering, error diffusion and historical screening techniques, to procedural noise, geometric constructions, cellular structures, wave-based patterns and experimental methods. 

They are implemented as individual modules following a standardized specification to facilitate contributions. Bitmapp accommodates different computational pipelines, selected according to the mathematical structure and requirements of each algorithm. Most screening algorithms rely on a single fragment shader but some are implemented using JavaScript workers for non-parallelizable processes (Error diffusion), multi-stage pipelines or iterative methods (Voronoi, Turing). Algorithm-specific controls are automatically generated from the screen descriptor that follows specific conventions, see [SPECIFICATIONS.md](screens/SPECIFICATIONS.md).

| Screen | Description  |
|---|---|
| **Delaunay** | Geometric shapes derived from Voronoi cells and Delaunay triangles on a random point distribution |
| **Worley** | Worley cellular noise with values decreasing as distance to the nearest point increases |
| **Euclid (round)** | Conventional halftone screening, known as Euclidean, echoing the behavior of photomechanical contact screens |
| **Hybrid** | Hybrid method combining a Euclidean pattern in midtones with variable-size, variable-position dots in highlights and shadows |
| **Voronoi** | Iterative computation of optimal circular dot positioning using a Voronoi graph weighted by source image grayscale values |
| **Turing** | Iterative algorithm inspired by Alan Turing's work on morphogenesis |
| **Worms** | Stochastic pattern of worm-shaped clusters |
| **Turbot** | Stochastic pattern using circular dots distributed according to blue noise |
| **Perlin** | Perlin noise with a random, uniform and continuous aspect |
| **Simplex** | Simplex noise with a random, uniform and continuous aspect |
| **Cells Perlin** | Modulation of the equipotential lines of Perlin noise |
| **Cells Simplex** | Modulation of the equipotential lines of Simplex noise |
| **Steinrucken** | Wavelet noise derived from Simplex noise |
| **Gabor** | Gabor noise modulating random sinusoidal waves |
| **Phasor** | Phase modulation of random waves, inspired by the work of the MFX team (Inria) |
| **Jacquard** | Pattern permutation inspired by Jacquard weaving |
| **Blue noise** | Digital noise with an irregular yet uniform distribution, without global density variation |
| **White noise** | Digital noise with a strictly stochastic distribution, without spatial homogenization |
| **Error Diffusion** | Error diffusion algorithms featuring 12 historical diffusion models |
| **Error Diffusion (blocks)** | Block-based error diffusion algorithm inspired by Samuel Hocevar's work |
| **Bayer** | Ordered pattern derived from a configurable Bayer matrix |
| **MacPaint** | Automatic implantation of the 36 original MacPaint patterns designed by Susan Kare |
| **Hatching** | Hatching network inspired by intaglio engraving, mixing dotted, solid and crosshatched lines |
| **Amplitude (squares)** | Variable-size squares arranged on a grid or randomly |
| **Ben Day** | Circular dots in a hexagonal implantation, inspired by comics |
| **Amplitude (circles)** | Variable-size circular dots arranged on a grid or randomly |
| **Amplitude (wavelets)** | Semicircular dots arranged on a staggered grid |
| **Truchet** | Combinatorial pattern inspired by Sébastien Truchet's A Study on Combinations (1704) |
| **Euclid (elliptic)** | Euclidean screening with configurable elliptical dots |
| **Euclid (line)** | Parallel lines of variable width |
| **Amplitude (Martens)** | Amplitude modulation of rectangles in echo to designer Karel Martens |
| **Permutation** | Tiling with a custom set of patterns (2 to 100 images) indexed by source image grayscales |

## Architecture and interface

The interface is built with Vue.js and uses a set of custom components including sliders, numeric fields, checkboxes, buttons, selectors, histogram displays and pattern utilities. Everything is kept in sync using Vue reactivity and global events.

Bitmapp uses a GPU-based rendering pipeline. A separate engine (`engine.shared.js`) is instantiated for each color channel (one for grayscale, three for RGB, or four for CMYK) and the compositor (`engine.view.shared.js`) combines the channels data for display. During interactive preview, Bitmapp computes the screening pattern at 60 fps, but only for the region currently visible in the viewport. When the user pans or zooms, this region is updated and rendered again, much like in a video game, rather than scaling up a full-resolution image. This approach makes interactive rendering practical, even when working with images at the very high resolutions required for print production (typically 1,200 dpi or higher).

Bitmapp supports multiple image formats through [magick-wasm](https://github.com/dlemstra/magick-wasm), a WebAssembly port of ImageMagick. Input and output levels, midtone settings allow the image's tonal mapping to be edited in live.

## Export

Exporting very large images is handled by a tile renderer using multiple GPU textures. Each tile is rendered and processed sequentially, then the binary output is encoded line by line using CCITT Group 3 compression. This approach helps prevent memory saturation while making high-resolution output possible for large-format images, including images exceeding 15,000 pixels per side per channel. The export resolution is independent of the preview and can be set up to 2,560 dpi.

Bitmapp provides several export formats, including merged raster outputs for preview and outputs for print in 1-bit TIFF bitmap or PDF format. The monochrome 1-bit TIFF export pipeline, also known as bilevel, encodes binary raster data using lossless CCITT Group 3 compression. For CMYK output, the PDF workflow embeds 1-bit images in their respective color channels. The custom PDF export module is designed for PDF/X-4 workflows and supports process inks and named spot inks, DeviceN color spaces, image masks, overprint settings, ICC profiles and output-intent metadata.

Dot gain compensation profiles adjust tonal response to balance the press/paper/ink behavior and ensure a better linearity. The profiles used in Bitmapp are typical compensation values used in the featured printing techniques (offset, silkscreen, etc.)

## Online and Desktop versions

The web version ([https://bitmapp.cc/tool)](https://bitmapp.cc/tool) is designed to run without build step and only requires a basic HTTP server. It uses [vue3-sfc-loader](https://github.com/FranckFreiburger/vue3-sfc-loader) to compile the Vue app and all its components directly in the browser. See here: [bitmapp.cc/tool](https://bitmapp.cc/tool)

Bitmapp is also available as a standalone desktop application for **macOS**, **Windows** and **Linux**. Downloads available in the [Releases page](https://github.com/KevinDonnot/Bitmapp/releases). Desktop apps package the web version using [Tauri](https://tauri.app/), providing native application menus and OS integration, as well as native file dialogs and file access for importing and exporting files. The web and desktop platforms share the same rendering and processing code.

### How to build a standalone version

All the requiered elements to build the desktop apps are located in `_STANDALONE_BUILD`. To compile a standalone version, install [Rust](https://rust-lang.org), [Node.js](https://nodejs.org/) and the [prerequisites required by Tauri](https://v2.tauri.app/start/prerequisites/), then run the following commands from `_STANDALONE_BUILD` :

```bash
npm install
npm run tauri -- build
```

Tauri app output is located in `src-tauri/target/release/bundle/`. See the [Tauri documentation](https://tauri.app/) for further details.

## Roadmap

- Batch image processing using the same parameters
- Ability to process TIFF images using an arbitrary number of channels/inks (duotone, spot colors, etc). For the moment, only grayscale, RGB and CMYK modes are supported
- Ultimate batch: Read complex PDF, process all the embedded images using their physical size, and update the PDF without breaking anything
- Algorithm idea: Poisson-disk sampling with a very large number of fixed-size dot randomly placed
- Algorithm idea: Direct binary search with an iterative pixel-based approach inspired by libcaca (HVS) or libdither
- Algorithm idea: Structure-aware error diffusion inspired by Ostromoukhov (2001)
- Algorithm idea: ASCII art with custom font upload
- Algorithm idea: Banknote printing inspired generative guilloche curves with parametric functions

  
## Acknowledgments

We would like to thank:
- Léon Denise for helping us lay the technical foundations of Bitmapp
- Victor Ostromoukhov, Fabrice Neyret and Samuel Hocevar for their inspiring research
- The Shadertoy community and particularly BigWIngs, demofox, JulesFouchy, MartyMcFly, mrharicot, nojima, Peace, polyrhythm, xavierchermain...
- All the maintainers and contributors to the wonderful open source libraries used in the software: TWGL, Vue, vue3-sfc-loader, Mitt, Panzoom, jsColorEngineWeb and... jQuery (yes, we love you too 🫰)


## Licenses

The source code of Bitmapp is distributed under the  **GNU Affero General Public License v3.0 (AGPL-3.0)**. The AGPL is a strong copyleft license that takes into account the fact of running the application over a network. See the [`LICENSE`](./LICENSE) file for the complete terms.

The  **design of the graphical user interface**  is distributed under a dedicated license:  [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/). This license specifies that you can share and adapt the design but you must give appropriate credit, only for non-commercial projects and redistribute adaptations with the same license. See the Creative Commons license for the complete terms.

## Support ❤️

If Bitmapp is useful to your work or research, or if you simply like it, [buy me a coffee](https://buymeacoffee.com/kevindonnot)!
