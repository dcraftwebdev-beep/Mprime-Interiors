# Choose your room: Google Flow prompts

All media is made in Google Flow (your premium plan, no other credits). Set every image and video to **16:9 landscape**.
Save the files with the names below into `public/assets/hero-film/` and tell Claude when they are in.

The page rests on one sharp still of the villa. Hovering a room lights it (drawn by code), and "Enter" plays that
room's short flight video. So the master still must show four clearly separate rooms, straight on.

---

## 1. Master still (make 4, pick the best) → `villa-dusk.jpg`

Flow: Create image, 16:9.

```
16:9 landscape architectural photograph, perfectly straight-on front elevation of a modern two-storey luxury villa in South India at blue-hour dusk, camera level and centred, no perspective tilt, the whole house fully visible with space around it. Flat roofs, cream limestone walls, warm teak wood screens, slim bronze window frames. Four clearly separate glass-fronted rooms, each lit warmly from inside: ground floor left a living room with a low cream sofa behind full-height glass; ground floor right a dining room and kitchen with a long table and pendant lights; first floor left a master bedroom with a small balcony; first floor right a study with bookshelves. On the roof a terrace with a pergola and a small turquoise plunge pool. Coconut palms on both sides, a calm reflecting pool in front mirroring the house, deep blue sky with the last warm glow on the horizon. Photorealistic, high-end architectural photography, sharp details, no people, no text, no logos.
```

## 2. The same view in other light (use the chosen master as the reference image)

Flow: Create image, add `villa-dusk.jpg` as the reference / ingredient, 16:9.

**Morning** → `villa-morning.jpg`
```
Exactly the same photograph, same house, same camera position and framing, change only the light: soft early morning daylight, pale blue sky with light clouds, gentle sunlight on the limestone, interior lights off. Nothing else changes. 16:9.
```

**Golden hour** → `villa-golden.jpg`
```
Exactly the same photograph, same house, same camera position and framing, change only the light: warm golden-hour sunset, long soft shadows from the palms across the walls, a few interior lamps glowing. Nothing else changes. 16:9.
```

**Night** → `villa-night.jpg`
```
Exactly the same photograph, same house, same camera position and framing, change only the light: clear night with a few stars, every room glowing warmly, garden uplights on the palms, the front pool reflecting the lit house. Nothing else changes. 16:9.
```

---

## 3. One flight per room (Frames to Video, start frame = `villa-dusk.jpg`)

Flow: Frames to Video, start frame `villa-dusk.jpg`, 16:9, 8 seconds. Make 2 to 4 versions of each and keep the smoothest.
If a clip ends too early, use Extend with: "The camera keeps gliding slowly through the room and settles."

**Living room** → `room-living.mp4`
```
16:9, one continuous smooth camera move with no cuts. Starting on this exact photograph of the villa, the camera glides slowly forward across the reflecting pool toward the glowing living room on the ground floor left, passes through the open full-height glass and floats into a serene living room: travertine floor, low cream linen sofa, oak and teak furniture, a sculptural pendant light, warm evening light. The camera slows and settles on the calm, finished room. Photorealistic, steady graceful movement, no people, no text.
```

**Dining and kitchen** → `room-dining.mp4`
```
16:9, one continuous smooth camera move with no cuts. Starting on this exact photograph of the villa, the camera glides slowly forward toward the glowing dining room and kitchen on the ground floor right, passes through the glass and floats into an elegant dining space: a long walnut table with linen chairs, warm pendant lights, a travertine kitchen island beyond, warm evening light. The camera slows and settles on the table. Photorealistic, steady graceful movement, no people, no text.
```

**Master bedroom** → `room-bedroom.mp4`
```
16:9, one continuous smooth camera move with no cuts. Starting on this exact photograph of the villa, the camera rises gently and glides toward the glowing master bedroom on the first floor left, past the small balcony and through the glass into a calm bedroom: a low oak bed with soft linen, limewash walls, warm bedside lamps, palm shadows on the curtains. The camera slows and settles on the bed. Photorealistic, steady graceful movement, no people, no text.
```

**Study** → `room-study.mp4`
```
16:9, one continuous smooth camera move with no cuts. Starting on this exact photograph of the villa, the camera rises gently and glides toward the glowing study on the first floor right, through the glass into a quiet study: walnut desk, built-in bookshelves, a leather lounge chair, a brass reading lamp, warm evening light. The camera slows and settles on the desk. Photorealistic, steady graceful movement, no people, no text.
```

**Rooftop terrace** → `room-terrace.mp4`
```
16:9, one continuous smooth camera move with no cuts. Starting on this exact photograph of the villa, the camera rises smoothly up the front of the house, crests the roof and settles over the rooftop terrace: a teak pergola, a small turquoise plunge pool, low outdoor sofas, lanterns, palm tops and the deep blue dusk sky around. The camera slows and settles on the pool. Photorealistic, steady graceful movement, no people, no text.
```

---

## Checklist

- [ ] `villa-dusk.jpg` (the master, the sharpest you can download)
- [ ] `villa-morning.jpg`, `villa-golden.jpg`, `villa-night.jpg` (same framing as the master)
- [ ] `room-living.mp4`, `room-dining.mp4`, `room-bedroom.mp4`, `room-study.mp4`, `room-terrace.mp4`
