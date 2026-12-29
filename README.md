# [Larums Paintings](https://jprince8.github.io/Larums-Painting/)

[Autumn Water](https://jprince8.github.io/Larums-Painting/autumn.html) follows a woodland river through a minute of moving water, wind and wildlife, with sound.

[Evening Passage](https://jprince8.github.io/Larums-Painting/evening.html) follows sailing junks at sunset. Gulls glide past drifting clouds as the boats roll independently. Listen for faint creaks and fluttering canvas beyond the wash of water.

[River 1](https://jprince8.github.io/Larums-Painting/river1.html) follows a market boat out from under the bridge. In [River 2](https://jprince8.github.io/Larums-Painting/river2.html) a rowing boat heads upstream as mallards take flight. Tap to hear water, birds and rowing. The mix uses CC0 [woodland stream](https://freesound.org/people/turbostream/sounds/220528/) by turbostream, [mallards](https://freesound.org/people/TRP/sounds/616827/) by TRP and [rowing](https://freesound.org/people/Fenodyrie/sounds/588307/) by Fenodyrie. Drag to change the viewpoint.

[Gypsy Caravan](https://jprince8.github.io/Larums-Painting/caravan.html) follows a horse and caravan at dusk. Look out for a tree, a traveller and three rooks along the way. The painting is silent.

Click or tap a painting to start it, or focus it and press Enter or Space. Use browser Back to return to the gallery and choose another painting. The frames turn sideways on portrait phones.

All five paintings run in a WebGL 2 browser. For offline viewing, save `autumn.html`, `evening.html`, `river1.html`, `river2.html` or `caravan.html`. Each works on its own. Autumn Water includes Three.js and its MIT licence notice.

## Evening Passage recordings

Freesound [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recordings, excerpted, filtered, levelled and mixed for the scene.

- [WavesOnTheShore.wav](https://freesound.org/people/richardemoore/sounds/260263/) by richardemoore, recorded beside a boat launch dock
- [LargeWoodenShip.mp3](https://freesound.org/people/PimFeijen/sounds/195193/) by PimFeijen, wooden creaks and sea
- [Waving Flag.wav](https://freesound.org/people/Chelly01/sounds/541088/) by Chelly01 and [flag.wav](https://freesound.org/people/GeorgeHopkins/sounds/448975/) by GeorgeHopkins, fabric used for the sails
- [Large Splash](https://freesound.org/people/roboroo/sounds/436792/) by roboroo
- [Crashing Waves into Rocks 3](https://freesound.org/people/amholma/sounds/376794/) by amholma

The whale effects also use excerpts of *Flipper Slap* and *Vocals and wheeze-blow*, recorded by NPS / C. Gabriele in [Glacier Bay National Park and Preserve](https://www.nps.gov/glba/learn/nature/soundclips.htm). The mix combines filtered humpback sounds with the water recordings above. It recreates the breach from separate recordings.

## One camera for all five paintings

Choose [Open camera](https://jprince8.github.io/Larums-Painting/ar/) on the gallery page. Allow camera access, then point at a painting. You can also use the [Autumn Water reference](ar/target.jpg), [Evening Passage reference](ar/evening.jpg), [River 1](gallery/river1.jpg), [River 2](gallery/river2.jpg) or [Gypsy Caravan](ar/caravan.jpg) on a second screen. Move between paintings without leaving the camera. Each animation pauses while out of view. Tap the camera view if the browser asks you to enable sound. Use browser Back to return to the gallery.

Recognition runs on the device with MindAR and Three.js. Camera images stay on the device. The shared target file contains a full view of every painting, seven details each for Autumn Water, Evening Passage and Gypsy Caravan, and three details each for River 1 and River 2. Only one painting is tracked at a time. Its animation loads on first recognition. All five paintings use 3D parallax and painting-only tracking. Run `node tests/motion.mjs` to check the close-up smoothing and full-view tracking.

## Automatic visits

In the gallery and AR, each encounter starts after 30 seconds of playback and repeats every two minutes. The engine starts at 30 seconds and the plane enters at about 40 seconds. The whale surfaces at about 34 seconds. In the normal gallery only, a triple tap starts the same sequence early and resets the repeat timer.

In AR, visits start automatically. Keep the frame in view. Losing tracking pauses the action until the painting returns.

- **Autumn Water** starts with the sound of an approaching engine. The flypast enters from the left after about ten seconds. In AR the gallery’s painted robin flies in, hops along the left branch and crosses to the right tree on its first visit. On subsequent visits the close-up model takes over as it launches from the branch towards the viewer. The [3D robin](https://jprince8.github.io/Larums-Painting/ar/robin-preview.mp4) lands on the lower frame about 47 seconds after the engine starts, then flies out towards the viewer at about 52 seconds. The preview uses a simulated camera.
- **Evening Passage** has a four-second lead-in before the [whale surfaces](https://jprince8.github.io/Larums-Painting/ar/breach-preview.mp4). If dolphins are still crossing, the whale waits until the last one dives. In 3D parallax the whale bends and rolls in front of the boats. Move sideways to see the flukes and flippers from different angles. The swell reaches the boats behind it in turn. In AR, heavier spray arcs past the sides and falls below the frame. Leave some wall visible beneath the painting to see it. Fine mist travels towards the lens for about three seconds. A few drops come into focus, hit the glass and drain towards the lower edge of the painting. The same timing applies in the gallery. The preview uses a simulated camera.

Autumn Water AR uses one two-minute film with the river, engine and wing sounds mixed together. The plane and robin remain live 3D models driven by the film position. Run `node tests/flight-clock.mjs` to check the cue, seek and loop timing.

The gallery and AR use the same articulated mesh. An original generated oil study supplies the surface texture. The spine bends with constant segment length, and the flippers move independently. In 3D parallax the three foreground boats move continuously through the whale sequence. Where supported, a worker renders the whale one frame at a time so tracking can continue during the breach. Run `node tests/fleet-clock.mjs` to check continuity. In 3D, the phone projects the animal from the current eye position over the recorded water and reflection. Run `node tests/whale.mjs` to check the changing curvature and the order in which the head and tail cross the waterline. Run `node tests/spray.mjs` for gallery rotation and tilted AR views.

## 3D parallax

Keep the painting in view and take a small step sideways to see the depth.

The [12-second preview](https://jprince8.github.io/Larums-Painting/ar/parallax-preview.mp4) moves the virtual viewpoint over a paused moment in each scene. The [sky close-up](https://jprince8.github.io/Larums-Painting/ar/sky-preview.mp4) holds the camera still while the clouds drift behind the branches. The live version includes motion and sound.

The camera position is estimated relative to the whole canvas, including when a detail is recognised. In Autumn Water the near birches stand forward of the frame plane. The cloud animation extends across the opening. The extra woodland at the sides and the landscape revealed behind the trees use generated extensions based on the painting. In 3D parallax Evening Passage has three independently moving vessels and starts on open water without the original reveal. Both views are limited at steep angles. Run `node tests/relief.mjs` to check projection, depth, edge coverage and crop coordinates.
