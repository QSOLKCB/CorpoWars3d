# Donor provenance

| Source | Exact source commit | Reuse |
| --- | --- | --- |
| QSOLKCB/CorpoWars | `815b609cd6c2eb5c789a78ebe3e91d0438807b79` | Simulation, campaign/economy, challenges, agent profiles and fiction; adapted controlled-agent hook |
| QSOLKCB/CorpoWars | `289ba406e56fbc983b27613005bc12fedfeb6752` | `src/objectives.js` (capture order), control-node routes/defenders and reserve trauma patch economy and save ledger; adapted to the FPS HUD/renderers |
| QSOLKCB/VANILLAJS | `1f965f4e5b6669de0f954e3a39b11aa679e56720` | FixedClock copied to `src/vendor/time.js`; retained GPU buffer/input reset/pointer-ownership patterns adapted |
| QSOLKCB/QUICKSCOPER | `7c406e2545d82ee6bdc5fda5f198eb22fa183a84` | `math.js`, `audio.js`, `music.js`, `controller.js`; raw WebGL/camera/input architecture consulted |
| QSOLKCB/OPT | `7556dd36acd53ed3ed538fd03b1db44e5c1ec869` | Conceptual invariant-driven reuse, bounded working set and cache invalidation; OPT-INV-001 (per-tick distance reuse) and OPT-REDUCE-001 (exact early reject, allocation removal) records applied to the simulation; no source copied |

All copied QSOL source is Apache-2.0. Existing attribution is retained in NOTICE.
CorpoWars' rendering reuse credits VANILLAJS and OPT; VANILLAJS' rendering notice
credits OPT's invariant/signature concepts. These inherited acknowledgements are
retained. No Wonderbuild or GPL source is introduced.

The FPS adapter, instanced renderer, software compatibility renderer, procedural
3D city/sign atlas, interface, tests and packaging are new work for CorpoWars3d.
The software path uses conventional perspective projection and near clipping;
the inverse-square-root experiment is the conventional IEEE-754 bit estimate
with one Newton step, confined to the benchmark. No historical game source is
included. Syndicate/FreeSynd are genre inspiration only, not asset/code donors.

Character skins (`src/skins.js`) are new work. Sharing one skin data module
between every renderer follows the pattern used for INERTIA ZERO's hull skins
in QSOLKCB/GAMES (same author); no GAMES source is copied. The colour lookup
table and three-word seed "twist" follow techniques publicly described for
Elite (Acornsoft, 1984); no Elite code, data, seeds or assets are used.

## Night Shift reference builds

These snapshots informed the new implementation. The street art, meshes, synth
cues and GLSL are original to this change. All surfaces are built locally.
No additional libraries, third-party game art, sample packs or models are shipped.

| QSOLKCB repository | Revision | Reference and application |
| --- | --- | --- |
| Seclusion | `7c68b4294ed74262cb238e7bc77eb75f2bf335ee` | `src/shift/streetscape.js` inspired canvas-painted pavement, storefronts and district lighting |
| BlackSector | `4914276742188da1e317b0b99a84ef904a3e0461` | `src/audio/spatial.js` and `src/render/shift-route.js` informed local stereo cues, field supplies and cached directions |
| VANILLAJS | `a44fba969df9af058d778e92fea87824ffb574f8` | Four-neighbour `modules/navigation` pattern applied through the game's existing pathfinder |
| FPSJS | `f0cc54bb5b9df01b3a65ea1c90f3cbedb43050e12c1107b0c112890bff8862e7` | `modules/fx/impacts.js` informed simulation-timed impact effects and separation of hit results from visuals |
| FOUNDRY | `366eeb755ec2dfcaad4fa8af287f48352a447064` | AF-006 visual budgeting informed footprint, model size and sight clearance tests. No asset conversion or formal FOUNDRY qualification was performed. |
| QwakeTF | `3852d20c9744350b883e38560f492a5683f2e492` | `src/lightmap.js` inspired a once-per-district light bake. CorpoWars uses a planar paint pass for the road. |
