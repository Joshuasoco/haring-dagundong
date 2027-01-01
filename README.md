# Happy New Year

[Play on GitHub Pages](https://joshuasoco.github.io/haring-dagundong/)

![A Philippine plaza lit by fireworks and star lanterns](public/preview.jpg)

It’s midnight in the Philippines. Make enough noise to bring the moon serpent out of the dark, then launch the Crown to free the moon.

**Flashing lights.** Select Reduce effects for fewer sparks, lower light intensity, no camera shake, no heat distortion and a simpler finale. This starts enabled when the browser requests reduced motion. Fireworks remain visible.

## Play

- The plaza is playable immediately. Press the sky to begin, or select the play icon for a hands-free show of about 41 seconds. Select it again to take control. Sound starts with a gesture. Music is optional and starts at zero.
- Walk along the plaza with WASD, arrow keys or the round pad. Stay in the open lane between the buildings. You can keep moving while a rocket is in flight.
- Tap the microphone to opt in. Wait for a quiet moment, then blow briefly near the mic. The browser checks sound levels locally and does not store or upload microphone audio. Loud background sounds can also launch a shell. Tap again to stop. Hiding controls, leaving the tab, playing the automatic show or reaching the eclipse switches it off.
- Aim in the scene with a pointer or touch. You can also hold and release Space. Hold for up to one second to increase altitude and size. Release to launch. Allow 0.58 seconds between launches.
- Pick shells in the bottom bar or press 1–8. Each full point sends a spark to one of eight markers around the moon. Changing shells adds one point. Consecutive repeats add 0.65 points. At eight points, watch the eclipse. The Crown selects automatically and a magnifying scope opens. Drag to aim at the dragon, then release to free the moon. A quick tap uses the default aim.
- Right-drag or slide two fingers horizontally for a small orbit along the street. The camera stays within the plaza.
- The speaker mutes all audio. Open settings for separate volume sliders and graphics quality. Press H or use the eye during play to hide the HUD. Press H again or double-tap a corner to bring it back. The finale title remains visible.
- Use Play again to reset. A page reload also resets settings.

## Develop and publish

Use Node 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm test
npm run dev
```

Visit the printed loopback URL. For the production version run `npm run build` and `npm run preview`. The build uses a relative base so dist works under a repository path. Serve over HTTP or HTTPS. Opening index.html directly from disk will fail.

1. Push the repository including .github/workflows/pages.yml to GitHub on main.
2. Under Settings → Pages choose GitHub Actions as the source. A push to main builds and publishes dist. Check the Pages run for the URL.
3. If deploying a fork, update the absolute social metadata in index.html to the fork’s URL. Verify the game and preview.jpg in a clean browser session.

## Rebuilding the Blender assets

The game ships with a compressed model library. Playing or building the site does not require Blender. To regenerate the assets, use Blender 5.2 in a fresh background process and supply an output path without an extension. The editable plaza .blend arranges the pieces side by side. The web export keeps each piece at its own origin for instancing in Three.js.

```sh
mkdir -p build-art
blender --background --factory-startup --python-exit-code 1 --python art/rocket.py -- build-art/rocket
cp build-art/rocket.glb public/rocket.glb
blender --background --factory-startup --python-exit-code 1 --python art/plaza.py -- build-art/plaza
npx --yes @gltf-transform/cli@4.5.1 meshopt build-art/plaza.glb public/plaza.glb
blender --background --factory-startup --python-exit-code 1 --python art/dragon.py -- build-art/dragon
npx --yes @gltf-transform/cli@4.5.1 meshopt build-art/dragon.glb public/dragon.glb --level medium
npm test
```

The dragon uses a 27-bone Blender armature. The game animates the spine, mane, beard, whiskers, skull and jaw in src/story.js. Preserve the bone and material names. The materials rely on baked vertex colors. Keep the mesh names and color attributes when re-exporting. The Jeepney firework samples the same mesh edges as the vehicle on the street.

## Implementation and checks

Three.js WebGL2, custom GLSL and the Web Audio API run entirely in the browser. No runtime CDN or account is required. The three particle budgets are 20,000, 60,000 and 150,000, apportioned over seven concurrent bursts. Auto steps down when a three-second average falls below 49 desktop or 28 touch frames per second. Four pooled flash lights and a directional key light illuminate the town. Wet cobbles use a second, reflected camera pass with spatially varying roughness and water ripples. The camera travels farther back on portrait devices so the jeepney stays in frame. High adds multisampling and heat shimmer.

The test command checks meter rules, cadence and finite particle attributes across presets. To check rendering, play the whole sequence, switch shells, rotate the device, try reduced effects and inspect the browser console. A physical mid-range phone is needed to confirm sustained mobile performance. The optional score uses synthesized doubled plucked strings. All launch and burst sounds use local CC0 field recordings.

See [credits](CREDITS.md) for licenses. The [contest caption](CAPTION.md) omits tags because none were supplied.
