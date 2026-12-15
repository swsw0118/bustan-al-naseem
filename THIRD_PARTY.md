# Credits and licenses

[MIT](LICENSE) covers the original project code, generation scripts, documentation, original prompts and project-created artwork to the extent the author holds rights in them. The following components retain their own terms. The exact npm versions and package integrity hashes are in [package-lock.json](package-lock.json).

## Included in the game

| Component | Source and license | Use |
| --- | --- | --- |
| Three.js 0.180.0 | [MIT](https://github.com/mrdoob/three.js/blob/r180/LICENSE) | Scene, WebGL rendering and geometry |
| Mediabunny 1.66.7 | [Exact source package](https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.7.tgz) · [MPL 2.0](https://www.mozilla.org/en-US/MPL/2.0/) | Unmodified recording library bundled into the game |
| Amiri 5.3.1 | [Fontsource package](https://www.npmjs.com/package/@fontsource/amiri/v/5.3.1) · [SIL OFL 1.1](https://openfontlicense.org/open-font-license-official-text/) | Arabic WOFF2 subset |
| Aref Ruqaa 5.3.1 | [Fontsource package](https://www.npmjs.com/package/@fontsource/aref-ruqaa/v/5.3.1) · [SIL OFL 1.1](https://openfontlicense.org/open-font-license-official-text/) | Arabic WOFF2 subset |

[build.cjs](build.cjs) reads each of these packages’ license files and embeds them in the standalone HTML along with the Mediabunny source link. Preserve those notices when distributing builds. If you update or change a covered library, keep its version, license and corresponding source information current. Include the project [LICENSE](LICENSE) with copies of the project.

## Material maps

Poly Haven publishes these maps under [CC0](https://polyhaven.com/license).

| Files | Original material |
| --- | --- |
| `floor.jpg` and `floorn.jpg` | [Monastery Stone Floor](https://polyhaven.com/a/monastery_stone_floor) |
| `plaster.jpg` and `plastern.jpg` | [White Plaster Rough 01](https://polyhaven.com/a/white_plaster_rough_01) |

[Textures.md](Textures.md) documents the seven project maps made with OpenAI ImageGen. The cloud panorama comes from [tools/clouds.cjs](tools/clouds.cjs). The sculpture meshes, lighting data and fountain reflections come from the [project generation tools](docs/GUIDE.md#building-the-baked-assets). The screenshots in `docs/images` were captured from the game.

## Field recordings

All three original recordings are available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| In-game bank | Source on Freesound | Processing |
| --- | --- | --- |
| `canopy.pcm` | [Leaves_Rustling_Edited.wav by AmberdeMeillon](https://freesound.org/people/AmberdeMeillon/sounds/443065/) and [Leaves Rustling by ericnorcross81](https://freesound.org/people/ericnorcross81/sounds/570759/) | Selected, filtered, levelled and faded into seven canopy and leaf clips |
| `stone.pcm` | [Footsteps stone + sneaker by xkeril](https://freesound.org/s/677069/) | Eighteen stone footfalls trimmed, equalized and balanced for the limestone walkways |

## Build tools

[esbuild](https://github.com/evanw/esbuild/blob/main/LICENSE.md) uses MIT. [Playwright](https://github.com/microsoft/playwright/blob/main/LICENSE) uses Apache 2.0. npm installs the versions in the lockfile. Google Chrome, Blender and FFmpeg are external tools for specific tests or asset generation. The HTML runs independently of them in a compatible browser.
