# Credits and provenance

Haring Dagundong is an original browser game made for Joshua Co with Codex. The premise, title, supplied Baybayin spelling, safety line and eight shell themes come from the build brief. The story is a creative adaptation of the Philippine Bakunawa tradition. The spelling has not been independently reviewed by a language specialist.

- Original Blender models of the jeepney, bahay na bato, parol, bell tower and potted plants were built with [art/plaza.py](art/plaza.py) in [Blender 5.2.2](https://www.blender.org/) (GPL, authoring tool). The compressed mesh library is [public/plaza.glb](public/plaza.glb). The sky, firework motion, vegetation, interface and materials use original code. No third-party models, photographs or AI image assets are included.
- [glTF Transform CLI](https://gltf-transform.dev/) 4.5.1 (MIT, build tool) compresses the WebGL models. [Meshoptimizer](https://github.com/zeux/meshoptimizer) by Arseny Kapoulkine (MIT) decodes the geometry via the Three.js addon. [Notice](public/licenses/Meshoptimizer.txt).
- The preview shows the playable WebGL scene. The optional plucked-string music is an original Web Audio composition in src/sound.js.
- Original game code, artwork and audio remain under their authors' rights. No blanket reuse license is granted for original material.
- [Three.js](https://threejs.org/) by the Three.js authors, MIT. [Notice](public/licenses/Three.txt).
- [Cinzel](https://github.com/NDISCOVER/Cinzel) by the Cinzel Project Authors, SIL Open Font License 1.1. [Notice](public/licenses/Cinzel.txt).
- [Noto Sans Tagalog](https://github.com/notofonts/tagalog) by the Noto Project Authors, SIL Open Font License 1.1. [Notice](public/licenses/Tagalog.txt).
- [Fontsource](https://fontsource.org/), MIT for packaging. Font licenses above apply to the local subsets.
- [Vite](https://vite.dev/) by the Vite contributors, MIT, for development and bundling. The lockfile fixes package versions.
- GitHub Actions [checkout](https://github.com/actions/checkout), [setup-node](https://github.com/actions/setup-node), [configure-pages](https://github.com/actions/configure-pages), [upload-pages-artifact](https://github.com/actions/upload-pages-artifact) and [deploy-pages](https://github.com/actions/deploy-pages), MIT, for publishing.

## Fireworks recordings

These Freesound recordings are released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Short excerpts of the high-quality MP3 previews were trimmed, filtered, faded and level-adjusted with FFmpeg. Web Audio layers them with positional delay and pitch variation.

| Local sound | Source | Recordist |
| --- | --- | --- |
| lift | [Firework Single Rocket #2](https://freesound.org/people/Kinoton/sounds/455547/) | Kinoton |
| whistle | [Whistle and Explosion Single_Firework](https://freesound.org/people/Rudmer_Rotteveel/sounds/336008/) | Rudmer_Rotteveel |
| thunder | [Fireworks3](https://freesound.org/people/vialgames/sounds/736643/) | vialgames |
| snap, peony, volley | [Fireworks in foreground](https://freesound.org/people/MilanKovanda/sounds/455462/) | MilanKovanda |
| sparks | [4th of july firework_distant E.wav](https://freesound.org/people/snapssound/sounds/649296/) | snapssound |
| valley | [Fireworks Show Conclusion And Cheering, Ambience](https://freesound.org/people/Posples/sounds/861407/) | Posples |
