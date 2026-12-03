# "This is your space": the room builds itself (Google Flow prompts)

Idea for the home page, in the spirit of the Groundwork site but for interiors: the visitor lands on a bare,
unfinished room; one button, "See it designed", and the room builds itself into the finished M Prime Living Hall
in a few seconds. The finished frame is exactly the Living Hall's opening view, so "Step inside" goes straight into
the 360 tour with no cut. The two stills also make a before and after slider further down.

All in Google Flow (your plan, no other credits), **16:9**.

## 1. AFTER still (already done)

`brand/hero-film/living-hall-finished.jpg`: the Living Hall's opening view, taken from the walk-in film's last frame.

## 2. BEFORE still → save as `room-before.jpg`

Flow: Create image, add `living-hall-finished.jpg` as the reference, 16:9.

```
Exactly the same room, same camera position, same lens and framing, same curved floor-to-ceiling windows and the same olive tree and hills outside, but as an unfinished construction site before any interior work: bare grey concrete floor with dust and a few puddles of curing water, raw unplastered walls, exposed electrical conduits and a hanging work light, no furniture, no rug, no decor, no curtains, a stepladder, stacked tiles on a pallet, rolls of plastic sheeting and a few paint buckets. Soft daylight through the glass. Photorealistic, no people, no text.
```

## 3. The build film → save as `room-build.mp4`

Flow: Frames to Video, **start frame `room-before.jpg`, end frame `living-hall-finished.jpg`**, 8 seconds, 16:9.

```
A locked-off camera, no camera movement at all. The empty construction room designs and builds itself in a fast, satisfying sequence: the dust sweeps away and the concrete floor turns into warm travertine tiles that flip into place in a wave, the walls smooth into soft limewash, the stepladder, pallet and buckets slide out of frame, a large soft rug rolls out across the floor, the low cream curved sofa slides in and settles, the travertine coffee table rises up from the floor, cushions and a throw drop onto the sofa, a vase of olive branches and books appear on the table, sheer curtains unfurl beside the windows, and warm lights fade on. Same room, same windows, same angle throughout, ending exactly on the finished living room. Photorealistic, no people, no text.
```

Make 2 to 4 versions and keep the one where the camera stays still and the end matches the finished picture best.

## Then

Put `room-before.jpg` and `room-build.mp4` in `public/assets/hero-film/` and tell Claude. Claude builds:

- the opening: the bare room full screen, "This is your space." and a frosted "See it designed" button;
- the build playing on press (and "Back to bare" playing it backwards, from a reversed copy made here);
- "Step inside" handing over to the 360 Living Hall;
- a before and after slider on the same two pictures.
