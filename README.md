# Canopy · Island Survival

A local 3D jungle survival game for desktop browsers with WebGL 2.

## Play

Open **Canopy.html** for the portable, single-file game. You can also open **index.html** to play from the source files. On Windows, double-click **Start Canopy.cmd** to launch. Click the game to look around and press Esc to release the pointer. Right-dragging also moves the camera. Sound begins after your first interaction.

The opening cinematic follows you and Elena from a survey voyage through a storm to the jungle shore. Select **Play opening** for the 30-second animated sequence with synchronized ocean, storm, impact and wildlife sounds. Pause, seek, replay, mute sound, or turn dialogue voices off using the controls. Dialogue captions remain visible. Skip to the mission screen to choose **Normal** or **Story** mode and start or continue the expedition. Replay the opening from the pause menu.

| Control | Action |
| --- | --- |
| WASD or arrow keys | Move |
| Mouse | Look |
| Left click | Gather or cut a targeted tree. Hold to mine a targeted boulder with the mining pick equipped. Click a completed boat to start the escape story. Other placed structures can be dismantled for a partial refund |
| Right click | Place the selected structure after choosing it in the build menu |
| Shift | Sprint |
| Space | Jump |
| E | Gather and interact. Tap to break a tree, then collect its pieces. Hold to assemble the boat. Offer feed to deer or mount and dismount them. |
| I or Tab | Inventory and food or water use |
| 1–8 | Select a hotbar slot and hold its item |
| F | Eat or drink the selected supply |
| C | Craft rope or cook near a campfire |
| B | Build a campfire, shelter, garden bed, or boat. Choose a structure, aim at the ground, and right-click to place it |
| V | Cycle third-person, first-person and character views |
| Mouse wheel | Zoom in character view |
| T | Talk with Elena |
| G | Cycle equipped field tools |
| M | Island map |
| H | Field guide |
| J | Full crafting and building guide |
| Esc | Release the mouse or open the pause menu, including graphics settings |
| R / Q | Rotate or cancel a structure placement |

## Expedition

Your final goal is to build a boat near the shore and escape the island with Elena. Craft a woodcutting axe and mining pick at a workbench before building the boat. Assemble it in three stages, then interact with it to watch both survivors board and sail away. The ending can be skipped or replayed from the completion screen.

**Story mode** slows hunger, thirst and cold losses and restores stamina faster. Wildlife is peaceful in Story mode. In Normal mode, wolves and tigers pursue and damage nearby survivors. Gold rings and floating markers identify nearby supplies needed for the next objective. The expedition panel shows material counts and a direction arrow to the nearest target. Gather fiber and craft rope with C, then build a jungle shelter with B. Follow the guide to build a workbench, craft both field tools, and collect materials for the escape boat. Switch modes anytime in the pause menu. The selected mode is saved with your expedition.

Elena follows you through the jungle. Gather stones, branches, leaves, fibers, and fruit. Break trees, then collect the fallen logs, branches, and leaves. Rabbits, foxes, wolves and tigers roam the island. Keep your distance from predators. Collect water from the pond, cook near a campfire, and use inventory supplies to replenish hunger and thirst.

The hotbar shows held supplies and tools. Select an item in the inventory and choose Hold to assign it. Eating and cooking play character animations. Both survivors share health and respawn together near camp, keeping their supplies and structures.

Build a crafting workbench from branches and stones. Interact with it to craft a wood saw, woodcutting axe, mining pick, gathering basket, or garden trowel. Tools equip automatically when crafted and can be changed with G or in the illustrated inventory.

To mine, equip the mining pick in the hotbar or choose **Equip & return to island** in the crafting journal. Aim the crosshair at a nearby boulder. A gold ring marks the target. Hold the left mouse button or E for three swings to collect five stone. Small loose stones can be gathered by hand.

The daylight cycle changes the sun direction and colors at sunrise and sunset. Clouds move with the weather, and the renderer uses shadow maps and screen-space sunlight shafts. These effects run in WebGL and do not require a ray-tracing graphics card.

Press J for every recipe, ingredient count and step-by-step instructions. The build menu includes a jungle shelter, canvas tent, timber home, garden bed, workbench, campfire and escape boat. Place structures on clear ground with E, rotate with R, or cancel with Q.

Craft trail feed and a riding saddle at the workbench. Carry feed to approach a deer or elk, then tap E three times to earn its trust. Press E again with a saddle to ride. Press E to dismount. Tamed animals follow you and keep their saddle across saves.

Press T to talk with Elena when she is nearby. She also comments on the weather and expedition. Dialogue appears on screen. In the pause menu, choose and preview a voice for each character. Automatic selection favors recognizable male and female voices and uses slower speech with natural punctuation. Available voices depend on the browser and device. Online voices are optional and may send dialogue to the browser’s voice provider. When only one voice is available, both characters share it with different pitch settings.

The pause menu also accepts your own audio recordings for individual dialogue lines, including the opening. Select a line and choose an audio file under 8 MB. Recordings stay in browser storage on this device when supported.

In character view, drag to orbit and scroll to zoom. Wildlife calls are positional when sound is enabled.

Rain and thunderstorms reduce warmth. A shelter or campfire helps you recover. Plant seeds from fruit in garden beds and harvest the crops when they mature.

Craft rope from fiber. Once you have both required field tools and the materials, place an escape boat on clear ground near the shoreline. Hold E at the boat for each of its three assembly stages, then click it or press E to watch the four-chapter escape story. The completion screen offers a replay.

Equip the mining pick and strike a large stone deposit three times to collect five stone. Small stones can be gathered by hand. A woodcutting axe speeds up tree cutting. Survivors and wildlife collide with trees, rocks, stone deposits and structures.

The crafting journal has illustrated recipe categories and a material inspector. The default adaptive graphics setting adjusts resolution to the frame rate. Graphics quality can be changed in the pause menu.

Progress is saved in your browser about every 30 seconds during play. The pause menu also offers save, load, and a new expedition. Browser settings can affect local saving, especially when opening files directly.

## Files

All scenery, character models, animation, music, and environmental sounds are generated locally. The game uses procedural material textures, directional shadows, wet surfaces, and distance-based foliage detail. Walking uses alternating planted feet on the terrain, and gathering includes a crouch and reach.

Wildlife uses continuous anatomical meshes with procedural fur and species-specific markings. The survivors have distinct facial proportions, sculpted hair and field scarves. The crosshair turns green over a gatherable object or valid placement and red for invalid placement.

Open the pause menu with Esc to change graphics quality. Auto is the default and adjusts resolution with frame rate. Ultra needs more graphics memory, and Performance reduces the rendering load. The game needs no downloads or external services.

For a logic check with Node.js, run `node tests/smoke.cjs` from this folder.
Run `node tests/cinema.cjs` to check the opening soundtrack and playback timing. The original soundtrack data can be regenerated with `node build_cinema_audio.cjs`.
Run `node tests/voices.cjs` to check dialogue voice selection and settings.

After editing the source files, run `python build_standalone.py` to regenerate the portable game.
