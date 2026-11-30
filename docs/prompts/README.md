# Gitgamesh Asset & Prompt Guides

Visual assets follow [`brand-assets/cast`](https://github.com/SoulCraft-Org/brand-assets) modularity, stylized proportions, and zero-overage compute routing (`rules/comfy.md`).

```mermaid
flowchart LR
  F["FIBO 2.0 (VGL JSON, HF Space $0)"] --> ICON["docs/gitgamesh-icon.png"]
  ICON --> LTX["LTX-2.5 (conv, 832px, do_enhance off)"]
  GLB["Procedural glTF 2.0 ($0, 1,572 tris)"] --> GAME["Workers 3D Game (game/)"]
  C["Comfy Cloud (video_ltx2_5_i2v)"] -->|"guard check first"| LTX
```

| Pipeline | Tool / Lane | Spec (`2026-11-29`) | File |
| --- | --- | --- | --- |
| **FIBO 2.0** | `briaai/FIBO-2.0-T2I` HF Space (`$0`) | Strictly valid VGL JSON (`short_description`, `objects`, `aesthetics`, `lighting`, no `text` in background) | [`gitgamesh-fibo.json`](gitgamesh-fibo.json) |
| **LTX-2.5** | `Lightricks/LTX-2.5` HF Space (`$0`) | Present-tense motion + light prompt, multiples of 64 (`832px` short side), `decoder="conv"`, `auto_len=false`, `do_enhance=false` | [`gitgamesh-ltx.txt`](gitgamesh-ltx.txt) |
| **Comfy Cloud** | `video_ltx2_5_i2v` (Tier 2, `~5` credits Est.) | Check `compute.comfy.guard` (`usage-guard`) and confirm credit estimate before running (`rules/comfy.md`) | [`rules/comfy.md`](../../rules/comfy.md) |
| **Meshy** | Image-to-3D / Text-to-3D (`15`-`30` credits Est.) | Target `<= 25,000` tris (`topology="triangle"`, `target_polycount=25000`); require owner yes before spending paid credits (`2,601` balance `2026-11-29`) | [`gitgamesh-meshy.txt`](gitgamesh-meshy.txt) |
| **Procedural GLB** | Offline Node builder (`$0`) | `1,572`-triangle binary glTF 2.0 character + bronze/lapis PNG baseColor texture for `game/` | [`game/public/assets/gitgamesh.glb`](../../game/public/assets/gitgamesh.glb) |
