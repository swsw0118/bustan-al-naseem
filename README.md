# Bustan Al Naseem · بُستان النَّسيم

**[Play in your browser](https://bustan-al-naseem.n200n.chatgpt.site/) · [Download the offline game](https://github.com/n201n/bustan-al-naseem/releases/latest/download/Grand-Conservatory.html) · [الدليل العربي](README.ar.md) · [Prompts](prompts/README.md)**

[![Late sunlight falling through the glass roof onto the Arabic entrance sign, olive trees and first fountain](docs/images/garden.jpg)](https://bustan-al-naseem.n200n.chatgpt.site/)

**The Grand Conservatory** is a single-player, first-person garden built with Three.js. Follow the marble path under the 74-metre glass dome, climb to a shaded gallery, or stop at the pool and listen to the water. The hall stretches 220 metres from end to end.

The entire garden fits in one HTML file, including Arabic fonts, carved stone meshes, baked lighting, textures and audio. Open the [download](https://github.com/n201n/bustan-al-naseem/releases/latest/download/Grand-Conservatory.html) in a browser with hardware-accelerated WebGL 2. You can play offline without an account or a server.

## Take a walk

| On desktop | Action |
| --- | --- |
| Click once, then move the mouse | Look around. Press `Esc` to free the pointer and open the menu. |
| `W A S D` · hold `Shift` | Walk or run |
| `T` · `G` · `J` | Tour the main hall, olive arcade or upper gallery. Press again to pause. |
| `H` · `M` | Open the menu or mute sound |
| `R` · `F` | Return to the entrance or toggle fullscreen |
| `V` | Start a recording. Press again to save it locally. |

**On a phone**, move with the left stick and look with the right. Tap the water for ripples. The menu opens the mixer, recording controls and eleven viewpoints.

**For a first shot**, press `R`, then `V`, then `T`. Stop with `V` as the camera tilts toward the chandelier. The recorder captures the canvas and garden sound, leaving the interface and cursor out of the frame. Resolution and frame rate depend on your device.

<img src="docs/images/dome.jpg" width="49%" alt="Looking up at the chandelier through the central dome"> <img src="docs/images/gallery.jpg" width="49%" alt="The garden from the upper gallery, framed by white columns and blue banners">

## Build your own version

Use Git, Node.js 24 and npm. The first install downloads the locked packages. The normal build uses the included meshes, texture maps and lighting data.

```sh
git clone https://github.com/n201n/bustan-al-naseem.git
cd bustan-al-naseem
npm ci
npm start
```

Open [the local preview](http://127.0.0.1:4173/). Leave it running. After editing, run `npm run build` in a second terminal and refresh. The build replaces `The Grand Conservatory.html` at the project root. You can open that file directly or copy it to another computer. [index.html](index.html) is the template.

### Try a small change

In [banners.js](banners.js), replace the entrance plaque text `بُستان النَّسيم` with `ظِلُّ الزَّيْتُونِ`. Rebuild and return to the entrance with `R`. Check the vowel marks and the space around the letters. [signs.js](signs.js) controls the right-to-left lettering and border.

| What would you like to change? | Start here |
| --- | --- |
| Architecture, glass vault and upper galleries | [world.js](world.js), [vault.js](vault.js), [gallery.js](gallery.js), [mezzanine.js](mezzanine.js) |
| Trees, flowers and planting beds | [grove.js](grove.js), [trees.js](trees.js), [flora.js](flora.js) |
| Water, fountains and polished stone | [pool.js](pool.js), [fountain.js](fountain.js), [surfaces.js](surfaces.js) |
| Sun, indirect light and bloom | [sun.js](sun.js), [bounce.js](bounce.js), [bloom.js](bloom.js), [Cycles bake](gi-bake/README.md) |
| Movement, collisions and guided camera paths | [walk.js](walk.js), [navigation.js](navigation.js), [route.js](route.js) |
| Sound and video capture | [sound.js](sound.js), [mixer.js](mixer.js), [recorder.js](recorder.js) |

Run `npm test` to rebuild and check the bundle, fonts, audio banks and camera paths. With Google Chrome installed, `npm run test:browser` also opens the offline file in headless Chrome at desktop and emulated phone sizes.

## How the garden was made

- [Development guide](docs/GUIDE.md) covers the renderer, audio samples, controls, optional Blender and sky generation steps, and performance trade-offs.
- Codex selected [15 prompts in chronological order](prompts/history.md) from a longer conversation about the single-player game. The first came with two images of an overgrown train station. The [original Afterlight file, Prompt.md](prompts/Prompt.md), belongs to entry 06.
- The [prompt collection](prompts/README.md) includes the [seven texture prompts](Textures.md), a reconstructed design brief and bilingual examples for editing the game.
- [Contributing](CONTRIBUTING.md) explains how to share a change and compare the same view before and after.

## License

The original project is released under the [MIT license](LICENSE). Libraries, fonts and third-party assets retain their own terms. See [credits and licenses](THIRD_PARTY.md) for sources and distribution notes.
