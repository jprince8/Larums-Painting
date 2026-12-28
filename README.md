# Larums Painting

[Autumn Water](https://jprince8.github.io/Larums-Painting/) follows a woodland river through a minute of moving water, wind and wildlife, with sound.

[Evening Passage](https://jprince8.github.io/Larums-Painting/evening.html) follows sailing junks at sunset. Gulls glide past drifting clouds as the boats roll independently. Listen for faint creaks and fluttering canvas beyond the wash of water.

Click or tap a painting to start it, or focus it and press Enter or Space. Use the arrows near the screen edges or the left and right arrow keys to switch paintings. The frames turn sideways on portrait phones.

Both paintings run in a WebGL 2 browser. To use the gallery offline, save `index.html` and `evening.html` in the same folder. Each also works on its own. Autumn Water includes Three.js and its MIT licence notice.

## Evening Passage recordings

Freesound [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recordings, excerpted, filtered, levelled and mixed for the scene.

- [WavesOnTheShore.wav](https://freesound.org/people/richardemoore/sounds/260263/) by richardemoore, recorded beside a boat launch dock
- [LargeWoodenShip.mp3](https://freesound.org/people/PimFeijen/sounds/195193/) by PimFeijen, wooden creaks and sea
- [Waving Flag.wav](https://freesound.org/people/Chelly01/sounds/541088/) by Chelly01 and [flag.wav](https://freesound.org/people/GeorgeHopkins/sounds/448975/) by GeorgeHopkins, fabric used for the sails
- [Large Splash](https://freesound.org/people/roboroo/sounds/436792/) by roboroo
- [Crashing Waves into Rocks 3](https://freesound.org/people/amholma/sounds/376794/) by amholma

The whale effects also use excerpts of *Flipper Slap* and *Vocals and wheeze-blow*, recorded by NPS / C. Gabriele in [Glacier Bay National Park and Preserve](https://www.nps.gov/glba/learn/nature/soundclips.htm). The mix combines filtered humpback sounds with the water recordings above. It recreates the breach from separate recordings.

[View Autumn Water in AR](https://jprince8.github.io/Larums-Painting/ar/) on a phone in landscape. Tap Start camera and frame the original painting or the [reference image](ar/target.jpg) on a second screen. Recognition runs on the device using MindAR 1.2.5 and Three.js 0.160.0. The one-minute film uses an earlier animation export. Sound is enabled by default. Use browser Back to return to the gallery.

**Green band** looks for the flat painted strip between the gold rails on the original Autumn Water frame. Each visible side can refine the alignment independently. The correction fades when there is too little frame in view. **Painting only** uses the painting detail alone. Both modes keep camera images on the device.

With all four corners on screen both modes use the current tracker position directly. For cropped views, smoothing depends on the projected size of the painting and how far the missing corners extend beyond the display. The green band detector can also use the highlight and shadow beside the opening when the green strip is hard to distinguish. Run `node tests/motion.mjs` to exercise shake, isolated jumps, camera pans, visibility and reacquisition.

[View Evening Passage in AR](https://jprince8.github.io/Larums-Painting/ar/?painting=evening) uses a two-minute loop of the gallery animation and its sound. **Gold frame** looks for the dark groove just outside the opening. Select **Painting only** to compare or to try the [unframed reference](ar/evening.jpg) on another screen. Run `node tests/gilt.mjs` to check frame alignment.

## Automatic visits and triple tap

In the gallery and both AR views, each encounter starts after 30 seconds of playback and repeats every two minutes. The engine starts at 30 seconds and the plane enters at about 40 seconds. The whale surfaces at about 34 seconds. A triple tap starts the same sequence early and resets the repeat timer.

Once the animation is visible, tap the camera view three times in quick succession. This works in both Original and 3D parallax. Keep the frame in view. Losing tracking pauses the action until the painting returns.

- **Autumn Water** starts with the sound of an approaching engine. The flypast enters from the left after about ten seconds. The [3D robin](https://jprince8.github.io/Larums-Painting/ar/robin-preview.mp4) lands on the lower frame about 47 seconds after the taps, then flies out towards the viewer at about 52 seconds. The preview uses a simulated camera.
- **Evening Passage** gives you four seconds after the third tap before the [whale surfaces](https://jprince8.github.io/Larums-Painting/ar/breach-preview.mp4). If dolphins are still crossing, the whale waits until the last one dives. In 3D parallax the whale bends and rolls in front of the boats. Move sideways to see the flukes and flippers from different angles. The swell reaches the boats behind it in turn. In both AR views, heavier spray arcs past the sides and falls below the frame. Leave some wall visible beneath the painting to see it. Fine mist travels towards the lens for about three seconds. A few drops come into focus, hit the glass and drain towards the lower edge of the painting. The same timing applies in the gallery. The preview uses a simulated camera.

Extra taps during an encounter are ignored. Run `node tests/flight-clock.mjs` and `node tests/taps.mjs` to check gesture timing and the whale's replay window.

The gallery and both AR views use the same articulated mesh. An original generated oil study supplies the surface texture. The spine bends with constant segment length, and the flippers move independently. Original AR plays the recorded front view and dissolves across a manual cue. In 3D parallax the three foreground boats move continuously while the background blends into the whale sequence. Where supported, a worker renders the whale one frame at a time so tracking can continue during the breach. Run `node tests/fleet-clock.mjs` to check continuity. In 3D, the phone projects the animal from the current eye position over the recorded water and reflection. Run `node tests/whale.mjs` to check the changing curvature and the order in which the head and tail cross the waterline. Run `node tests/spray.mjs` for gallery rotation and tilted AR views.

## 3D parallax

On the camera start screen, choose **3D parallax** for [Autumn Water](https://jprince8.github.io/Larums-Painting/ar/) or [Evening Passage](https://jprince8.github.io/Larums-Painting/ar/?painting=evening). Keep the frame in view and take a small step sideways. **Original** remains the default. Either view works with frame assistance or painting-only tracking.

The [12-second preview](https://jprince8.github.io/Larums-Painting/ar/parallax-preview.mp4) moves the virtual viewpoint over a paused moment in each scene. The [sky close-up](https://jprince8.github.io/Larums-Painting/ar/sky-preview.mp4) holds the camera still while the clouds drift behind the branches. The live version includes motion and sound.

The camera position is estimated relative to the whole canvas, including when a detail is recognised. In Autumn Water the near birches stand forward of the frame plane. The cloud animation extends across the opening. The extra woodland at the sides and the landscape revealed behind the trees use generated extensions based on the painting. In 3D parallax Evening Passage has three independently moving vessels and starts on open water without the original reveal. Both views are limited at steep angles. Run `node tests/relief.mjs` to check projection, depth, edge coverage and crop coordinates.
