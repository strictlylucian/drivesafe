# DriveSafe in Blender

The editable projects use Blender 5.0 and Eevee. The 14 practice routes and the tutorial each have their own file. School road contains two events. Local previews live in `output/blender/Eevee/` and are independent of the published videos.

The projects use 16 samples per frame at 1280 × 720. Screen-space ray tracing is enabled for rain, showers, dusk and night. Some reflections disappear when their source leaves the screen. The movement paths and hazard markers come from the original scenarios. The deer and sheep use custom stride shape keys on static CC0 models. Their gait approximates foot contact. The new vehicles reuse the original steering, wheel motion and signal timing. Some models have stylised details.

## Review a scene

Open `Preview.html` from the local output folder. Each still opens at full size. The Blend link points to that scene. The 32-second MP4 reel uses 640 × 360 previews at 12.5 fps. These are 2-second excerpts at normal speed with fewer samples than the full-size stills.

- Open a file under `Scenes/` and use the camera view (Numpad 0) and timeline. The files start in solid view for editing. Press F12 to see Eevee lighting, textures, haze and foliage. Solid view can show opaque planes around leaves.
- The scene runs at 25 fps. Timeline markers identify the first frame of each developing hazard. Time zero is frame 1. Changing the point where the hazard develops also affects scoring, so check `src/road/scenarios.js` before producing a replacement video.
- **Driver** contains the camera and any precipitation. The app adds its own bonnet, rain wipers and red flags at playback.
- **Traffic and pedestrians** contains the animated road users. Each scored actor has a root object named Hazard followed by its index and type. Movement uses keyframes. Pedestrians use absolute shape keys for the gait, so the exported walk can play without a rig plug-in.
- **Buildings and planting** contains linked scenery meshes and road sections. Editing a linked mesh changes its other instances. Use Make Single User for an individual copy.
- **Lighting** contains the sun, lamps and lights for low visibility. Weather, materials and sky lighting are Blender-specific approximations. The packed textures and native actions need no external scripts to play.

## Recreate the projects

The export page is a local development tool. Publishing the web app does not regenerate these files. Build into a new directory if you have hand-edited projects to preserve.

1. Run `npm ci`, then `npm run dev`. Open `/tools/blender/export.html` on the Vite server in a WebGL 2 browser. Select a route and download its JSON. Keep the original filename and put the files together under `output/blender/Eevee/`.
2. In PowerShell, run each build in a separate background process. This isolates meshes, actions and temporary images between scenes.

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.0\blender.exe'
node tools/blender/cars.mjs output/blender/Eevee/cars.json
if ($LASTEXITCODE) { throw 'Vehicle conversion failed' }
foreach ($file in (Get-ChildItem output/blender/Eevee -Filter *.json -File | Where-Object { $_.BaseName -match '^(drive-\d+|tutorial)$' })) {
    & $blender --background --factory-startup --python-exit-code 1 --python tools/blender/build.py -- $file.FullName
    if ($LASTEXITCODE) { throw $file.Name }
}
& $blender --background --factory-startup --python-exit-code 1 --python tools/blender/verify.py -- output/blender/Eevee/Scenes
```

3. The verifier checks the camera origin and direction, hazard locations around each marker, packed image data, actions, frame count and resolution.
4. Render previews. To render only selected scenes, append `--only 0 4 14` for the first clip, School road and the tutorial respectively.

```powershell
& $blender --background --factory-startup --python-exit-code 1 --python tools/blender/preview.py -- output/blender/Eevee/Scenes
& $blender --background --factory-startup --python-exit-code 1 --python tools/blender/preview.py -- output/blender/Eevee/Scenes --reel
node tools/blender/gallery.mjs output/blender/Eevee
ffmpeg -f concat -safe 0 -r 25/2 -i output/blender/Eevee/reel.txt -an -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart output/blender/Eevee/DriveSafe-preview.mp4
```

## Production render for GitHub Pages

Use the verified Eevee projects from step 3. Run the following from the repository root in PowerShell on Windows with Blender 5, Node and an FFmpeg build with libx264. Use the absolute executable path for each tool.

```powershell
$env:FFMPEG = (Get-Command ffmpeg.exe -ErrorAction Stop).Source
$names = @('tutorial') + (0..13 | ForEach-Object { "drive-$_" })
& tools/blender/render.ps1 -Blender $blender -FFmpeg $env:FFMPEG -Names $names
& $blender -b --factory-startup --python-exit-code 1 -P tools/blender/verify.py -- output/production/Scenes --production output/blender/Eevee
if ($LASTEXITCODE) { throw 'Production scene validation failed' }
node tools/blender/delivery.mjs output/production
```

- Each scene runs in its own hidden Blender process with a graphics context. GPU offscreen rendering needs a graphical session. The original Eevee files stay in place. Optimised copies go to `output/production/Scenes/`. Rerender a subset by passing its stems to the PowerShell script and appending the same stems to the delivery command.
- When building in a separate folder, pass its scene path to `render.ps1` with `-Source output/roads/Scenes`. Point `verify.py --production` at the corresponding JSON folder. Include the original JSON for any unchanged clips that are still in the production set.
- Trees share mesh data and rotate slightly around grouped wind pivots. Other animation stays on the original timeline. Each frame uses Eevee scene lights, scene world, camera matrices and colour management. Daylight runs at 1920 × 1080 with a single sample and a Lanczos downscale. Night and dusk use two samples at 720p. Rain and showers use four samples at 720p. The video clock remains 25 fps throughout.
- The renderer streams pixels to FFmpeg, writes intermediate H.264 clips to `output/production/clips/` and checks that the GPU produced picture data. Standard F12 renders can look different because the production pipeline uses the offscreen view and per-condition sampling.
- Delivery makes H.264 fast-start files in `output/production/web/`, checks the decoded frame count, scans for black and frozen sections and reports SSIM against the intermediate. Inspect the clips before release. Update the clip index after copying to the public directory.

## Connection and credits

The optional [MCP for Blender](https://github.com/ahujasid/mcp-for-blender) integration can run Python in a live Blender session. Keep the server local and use trusted clients. In Blender's 3D View, press N, open **MCP for Blender**, then choose **Connect to MCP server**. Disconnect after use. The standalone projects and batch renderer work with the add-on disabled.

The models, textures and sign credits are documented in [the source overview](../../README.md) and [scenery credits](../../SCENERY.md). Original independent practice simulations. No official test footage or DVSA scoring calibration is included.
