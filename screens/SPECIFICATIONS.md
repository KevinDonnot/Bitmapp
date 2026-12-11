
# Common screen specifications

Reference for every Bitmapp screening algorithm ("screen"): what a `screens/<slug>/` folder contains and the contract of its `<slug>.js` descriptor.

## Principles

- A screen is a **self-contained folder** `screens/<slug>/`. Only two files outside it mention the screen.
- The descriptor is mostly **data** (identity, flags, resources, settings) plus a few **hooks** (functions called by the engine). 
- Screen **slugs**, setting **slugs** and **uniform names** are public identifiers: they appear in exported settings files, in the carrying over of values from one screen to another, and in shaders.

## Folder structure

```
screens/<slug>/
├── <slug>.js              descriptor                                   required
├── <slug>.frag            main shader                                  if the screen is rendered by a single shader
├── <slug>.worker.js       worker                                       if computation runs off the main thread
├── <other>.frag           auxiliary shaders (blur.frag, …)             as needed
└── images/
    ├── thumbnail_ball.gif thumbnail for the screen picker bar          required
    └── …                  textures (see `maps`)                        as needed
```

- `<slug>`: lowercase ASCII, digits and `_`; **identical** to the folder name and to the `.js` file name.
- Paths referenced in the descriptor are always relative to the project root, in the form `screens/<slug>/…`.
- A third-party library folder is tolerated inside the screen folder.

## Registration in the application

Adding a screen requires two declarations, besides the folder:

1. `js/variables.js` → `settings.screen_set`: the slug. **The order of this array is the display order** in the screen picker bar.
2. `index.html` → preloader, "Screen descriptors" step: the `.js` file, the `thumbnail_ball.gif` thumbnail and, if they are heavy, the textures.


## Top-level fields

The **order below is the canonical order** of keys in the file. A "conditional" key is absent when its condition is false; all the others are always present.

| # | Key | Type | Status | Role |
|---|-----|------|--------|------|
| | **Identity** | | | |
| 1 | `slug` | string | required | Identifier; = folder = file name. |
| 2 | `name` | `{EN,FR}` | required, non-empty | Displayed name (screen picker bar, settings title, export file name). |
| 3 | `description` | `{EN,FR}` | optional | Short description (HTML allowed, e.g. `<em>`) shown as a tooltip when hovering the screen in the picker bar. |
| | **Flags** | | | |
| 4 | `is_timebased` | boolean | required | `true` if the rendering evolves after the first computation (iterations, progressive worker). Informative. |
| 5 | `possible_moire` | boolean | required | `true` → the export panel shows the moiré warning. |
| | **Pipeline** | | | |
| 6 | `has_framebuffer` | boolean | required | Rendering into an intermediate framebuffer with its own size. |
| 7 | `framebuffer_upscale` | `"nearest"` \| `"bicubic"` | required **if** `has_framebuffer` | Upscaling filter from the framebuffer to the screen. |
| 8 | `has_custom_pipeline` | boolean | required | The engine delegates the sequencing of passes to `update`. |
| | **Resources** | | | |
| 9 | `shader` | string \| `null` | required | Path of the main shader; `null` if the screen loads its shaders in `start` without a single main shader. |
| 10 | `worker` | string | conditional | Path of the worker, if the screen uses one. |
| 11 | `maps` | array | conditional | Textures to load. |
| 12 | `linearisation` | array | recommended | Calibration curve of the screen. Absent = identity. |
| | **Settings** | | | |
| 13 | `settings` | array | required | Settings exposed in the toolbar. |
| | **Hooks** | | | |
| 14 | `start(engine, callback)` | function | conditional | Custom shader loading / initialisation. |
| 15 | `custom_fb_size(settings, slider_input)` | function | required **if** `has_framebuffer` | Framebuffer size. |
| 16 | `update(…)` | function | required **if** `has_framebuffer` or `has_custom_pipeline` | Computes one image (signature depends on the pipeline). |
| 17 | `max_ruling(output_format, texture_size)` | function | optional | Maximum allowed value for a GPU-limited slider (used by the toolbar to bound `ruling`). `custom_fb_size` remains the source of the framebuffer size. |


## Resources

### `maps`
Array of objects, each with the keys **in this order**:

| Key | Type | Role |
|---|---|---|
| `name` | string | Name of the `sampler2D` in the shader (the texture is published in `engine.settings[name]`). Must not collide with a setting uniform or an engine name. |
| `path` | string | `screens/<slug>/images/<file>` |
| `minMag` | `"nearest"` \| `"linear"` | Filtering. **Always explicit** (the engine treats any value other than `"linear"` as `nearest`). Textures are loaded with `flipY: true` and `wrap: REPEAT`. |

### `linearisation`
Array of **256 integers** (0–255), **non-decreasing**, indexed by the input gray value. It is a measured calibration curve: the last value may legitimately stay below 255. The engine turns it into a texture whose width is the array length, sampled with linear filtering on a normalised coordinate; a length other than 256 therefore works, but 256 is the convention. Absent → identity curve.

## Settings (`settings`)


### Keys for a setting

| Key | Type | Status | Role |
|---|---|---|---|
| `label` | `{EN,FR}` | required | Label. Initial capital, no final period, **without the unit**. |
| `slug` | string | required | `snake_case`, unique within the screen. **Same slug = same semantics across all screens**: `merge_settings` (`toolbar.vue`) carries over the value of a setting with the same slug when switching screens (clamped to `min`/`max`). |
| `type` | `"slider"` \| `"checkbox"` \| `"radio"` \| `"pattern_selector"` | required | Widget. `pattern_selector` is specific to `macpaint`. |
| `min`, `max`, `step` | numbers | required for `slider` | `min ≤ value ≤ max`. |
| `value` | number / boolean / object | required | Default value, then current value. Radio: an existing `mode` of `all_values`. |
| `unit` | string | required for `slider` | `"lpi"`, `"°"`, `"%"`, or `""` if there is none. |
| `color_mode` | `"Gray"` \| `"sRGB"` \| `"CMYK"` | conditional | Absent = displayed in all modes. Angle settings: `angle` → Gray; `_r/_g/_b` → sRGB; `_c/_m/_y/_k` → CMYK. |
| `all_values` | array | required for `radio` | `[{ mode: integer, label: {EN,FR} }]`, `mode` increasing and unique. |
| `should_reset_buffer` | boolean | conditional | Reserved (not read by the current code): changing this setting should reset a computation in progress. |
| `warning_large` | boolean | conditional | `true` → the value is **not** carried over from one screen to another (expensive setting: `ruling` of turing). |
| `uniform` | string | required | Key of `engine.settings` — hence the uniform name in the shader. Equal to the `slug` by default. |
| `process_to_uniform` | function | required | Converts the interface value into the uniform value. |


### `process_to_uniform`

Short arrow function, pure, without `this`. Canonical forms:

| Use | Form |
|---|---|
| Value passed through unchanged (slider, radio) | `x => x` |
| Percentage → [0, 1] | `x => x / 100` |
| Degrees → radians | `x => x * (Math.PI / 180)` |
| Checkbox → 0/1 | `x => x ? 1 : 0` |
| Inverted checkbox | `x => x ? 0 : 1` |
| Non-reducible case | named function with comments (`macpaint.patterns`) |

### Reference values

| Setting | min | max | step | unit | default |
|---|---|---|---|---|---|
| `ruling` | 5 | 180 | 5 | `lpi` | 20 |
| `angle*` | 0 | 180 | 5 | `°` | Gray 45 · R 15 · G 45 · B 75 · C 15 · M 45 · Y 0 · K 75 |
| percentages (`fusion`, `randomness_position`, `elliptic`, `continuity`, phasor's `orientation`) | 0 | 100 | 1 | `%` | depends on the screen |

Different default angle values, by design: `amplitude_martens` 90 everywhere; `bayer` and `macpaint` 0 everywhere; `benday` Gray 0, C 20, M 50, Y 45, K 0; `euclid_line` Gray 30; `permutation` 0. Different bound: `turing`'s `ruling` goes from 5 to 100.


### Order

The array order is the display order **and** some accesses are made by index. Required order:

| Index | Content | Why |
|---|---|---|
| `0` | `ruling` (or `dot_amount` for voronoi) | `export_panel.vue` reads `settings[0].value` for the base ruling and the export file name suffix; the framebuffer pipeline relies on it. |
| `1` … `8` | Angle block, **in this exact order**: `angle` (Gray), `angle_r`, `angle_g`, `angle_b` (sRGB), `angle_c`, `angle_m`, `angle_y`, `angle_k` (CMYK) | The 8 settings are all present or all absent; only those whose `color_mode` matches the current mode are displayed. |
| then | Screen-specific settings | – |


## Appendix — Summary per screen algorithm

| Screen slug | Pipeline | Moiré  | `settings[0]` | Angles | Specific settings | Linearization |
|---|---|---|---|---|---|---|
| `amplitude_circles` | standard | yes | ruling | 8 | – | yes |
| `amplitude_martens` | standard | yes | ruling | 8 | randomness_position | yes |
| `amplitude_squares` | standard | yes | ruling | 8 | randomness_position, deform | yes |
| `amplitude_wavelets` | standard | yes | ruling | 8 | – | yes |
| `bayer` | custom | yes | ruling | 8 | matrice | yes |
| `benday` | standard | yes | ruling | 8 | randomness_position | yes |
| `blue_noise` | standard | no | ruling | – | – | yes |
| `cells_perlin` | standard | no | ruling | – | – | yes |
| `cells_simplex` | standard | no | ruling | – | – | yes |
| `delaunay` | standard | no | ruling | – | – | yes |
| `error_diffusion` | framebuffer | yes | ruling | – | algorithm, serpentine, fusion | yes |
| `error_diffusion_block` | framebuffer | yes | ruling | – | fusion | — |
| `euclid_elliptic` | standard | yes | ruling | 8 | elliptic | yes |
| `euclid_line` | standard | yes | ruling | 8 | – | yes |
| `euclid_round` | standard | yes | ruling | 8 | – | yes |
| `gabor` | standard | no | ruling | 8 | – | yes |
| `hatching` | custom | yes | ruling | 8 | – | — |
| `hybrid` | custom | yes | ruling | 8 | use_dot_shift, use_bayer | yes |
| `jacquard` | standard | yes | ruling | – | orientation | yes |
| `macpaint` | standard | yes | ruling | 8 | patterns | — |
| `perlin` | standard | no | ruling | – | – | yes |
| `permutation` | standard | yes | ruling | 1 | custom_patterns | — |
| `phasor` | standard | no | ruling | 8 | orientation, double_mode | yes |
| `simplex` | standard | no | ruling | – | – | yes |
| `steinrucken` | standard | no | ruling | – | – | yes |
| `truchet` | standard | yes | ruling | 8 | – | yes |
| `turbot` | standard | no | ruling | – | – | yes |
| `turing` | framebuffer | no | ruling | – | iterations, continuity | yes |
| `voronoi` | custom | no | dot_amount | – | size_modulation, size_adjust | yes |
| `white_noise` | standard | no | ruling | – | – | yes |
| `worley` | standard | no | ruling | – | – | yes |
| `worms` | standard | no | ruling | – | – | yes |
