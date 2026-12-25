# Pop-up book: image prompts

The 3D version (`/yeni3d/`) makes figures stand up out of each story picture like a
paper pop-up book. For now the figures are cut automatically from the current
paintings (`public/resimler/pop/`), and a die-cut "hole" is left in the picture where
each one stood. With hand-made layers it can look cleaner and have more depth:
an empty background, the characters, and a few props in front.

## How to make them

- **Always attach the current picture** from `public/resimler/` as a reference, and say
  *"same characters, same faces, same clothes, same art style as the reference"*.
  The faces must stay the same as today.
- Ask for a **transparent PNG** for every cut-out. If your tool can't do transparency,
  ask for a **plain flat pure-white background** (#FFFFFF) with no shadow on the ground, and I'll remove it.
- **Feet / bottom edge fully visible**, nothing cut off at the edges, a little empty space around.
  The figure stands up from its bottom edge, so that edge must be flat on the ground.
- Size: at least **1500 px** on the long side.
- Put the files anywhere in the repo (or send them in chat) using the names below. I'll
  place them and set up how high each one stands and the order they pop up.

Style line to put at the start of **every** prompt:

> Hand-drawn storybook illustration, fine dark-brown ink outlines, soft gouache and
> watercolour colours, warm cream paper tones, medieval fairy-tale folk-art style with
> swirling vines and tulips, like the reference image.

## Status

| Scene | Layers | On `/yeni3d/` |
|---|---|---|
| 1 Göl / kulübe | ground, back, cottage, Uğur, front flowers, 2 swallows | full layered pop-up |
| 2 Bahçe | ground, wall + gate, 2 bougainvilleas, Fatma, tulips, swallow | full layered pop-up |
| 3 Tanışma | meadow ground, back hills, 2 trees (one mirrored), couple, vine strip, 2 swallows | full layered pop-up |
| 4 Deniz | rocky shore ground, sea panel, rock, ship, couple, front rocks, 2 swallows | full layered pop-up |
| 5 Kral & kraliçe | meadow ground, sea panel, 2 tulip columns (one mirrored), king and queen, 2 swallows | full layered pop-up |

All five scenes have their layers.


How they behave on `/yeni3d/`: a scene stands up, layer by layer, when you reach its
page and stays up while you read on; turning back past it folds it flat again. On a
phone, tilting it moves the view over the layers (it asks for motion access on iPhone).

---

## 1. Background plates (no people)

The same scene as today with the people **removed** and the space behind them painted
in. Same framing and size as the current picture, cream background.

| File | Reference | Prompt (after the style line) |
|---|---|---|
| `1-bataklik-bg.png` | `1-bataklik.jpg` | The same lakeside scene without the young man: the calm blue lake, distant grey mountains, the thatched cottage on the right, reeds and cattails, tulips and swirling vines in the front left, two swallows, curly clouds. Fill in the lake and grass where the man stood. |
| `2-bahce-bg.png` | `2-bahce.jpg` | The same garden gate without the princess: the open black wrought-iron gate, white walls, pink bougainvillea arches on both sides, flower beds with tulips at the bottom. Show the garden path through the open gate where she stood. |
| `3-tanisma-bg.png` | `3-tanisma.jpg` | The same rolling green hills without the couple: the winding cream path, the golden sun, swallows, curly clouds, tulips along the path. **Also without the two trees** (they become their own pop-ups, see section 3). |
| `4-deniz-bg.png` | `4-deniz.jpg` | The same seaside cliff without the couple: grey-blue sea with gentle waves, the little sailing ship, the sunset sun, distant mountains, rocky cliff on the left with flowering vines. |
| `5-kral-kralice-bg.png` | `5-kral-kralice.jpg` | The same royal background without the king and queen: swirling turquoise sea pattern, tulip and vine borders on both sides, swallows, grassy ground. |

## 2. Characters (the main pop-ups)

Full body, standing, facing the viewer, **transparent background**, nothing else in the picture.

| File | Reference | Prompt (after the style line) |
|---|---|---|
| `1-ugur.png` | `1-bataklik.jpg` | Only the young man: messy dark curly hair, backwards black cap, big smile, short beard, brown medieval tunic with a belt over a cream long-sleeved shirt, standing, full body with feet. |
| `2-fatma.png` | `2-bahce.jpg` | Only the princess: long dark curly hair, small gold tiara, long orange-red medieval dress with gold floral embroidery, hands folded, standing, full body including the hem of the dress. |
| `3-cift.png` | `3-tanisma.jpg` | Only the couple holding hands: the young man in the brown tunic and the princess in the red dress with white ermine trim and gold crown, the small red heart between them, full bodies with feet. |
| `4-cift.png` | `4-deniz.jpg` | Only the hugging couple: the man in the dark-blue embroidered tunic and the woman with curly hair in the orange-red dress with gold fleur-de-lis pattern, cropped at the knees with a flat straight bottom edge. |
| `5-kral-kralice.png` | `5-kral-kralice.jpg` | Only the king and queen holding hands: king in the blue fleur-de-lis robe with ermine cape and gold crown, queen in the red and cream embroidered gown with gold crown, full bodies with the robe hems. |

## 3. Extra layers (optional: more depth)

Each of these stands up separately, behind or in front of the characters. Transparent background.

| File | Reference | Prompt (after the style line) | Where |
|---|---|---|---|
| `1-kulube.png` | `1-bataklik.jpg` | Only the thatched cottage with its chimney and small door, with a little patch of grass under it. | behind |
| `1-on-cicek.png` | `1-bataklik.jpg` | A wide low strip of foreground plants: red and blue tulips, swirling vines and cattails, flat bottom edge. | in front |
| `2-kapi.png` | `2-bahce.jpg` | Only the open wrought-iron garden gate with the white pillars and the pink bougainvillea arching over it. | behind |
| `3-agac-sol.png`, `3-agac-sag.png` | `3-tanisma.jpg` | Only the round fruit tree with red flowers and a thin trunk, standing on a small tuft of grass. (one file each, left and right tree) | behind |
| `3-on-lale.png` | `3-tanisma.jpg` | A wide low strip of red tulips and green swirling vines, flat bottom edge. | in front |
| `4-gemi.png` | `4-deniz.jpg` | Only the small sailing ship with white sails, sitting on a little bit of sea. | far behind |
| `4-kaya.png` | `4-deniz.jpg` | Only the rocky cliff on the left with the flowering vines on it. | behind |
| `5-lale-sol.png`, `5-lale-sag.png` | `5-kral-kralice.jpg` | A tall stem of tulips and swirling vines, like the border on the left (right) side. | in front |

## 4. Other parts (optional)

| File | Prompt |
|---|---|
| `kus.png` | Only one blue swallow in flight, wings spread, same style. Transparent background. I'll make a few of them flutter above the pop-ups. |
| `masa.jpg` | Top-down photo-like texture of a dark warm walnut wooden table with soft candle light from the top, no objects, 2000×2000 px, seamless. (For the table the book lies on.) |

---

Priority if you only make some: **section 1 + 2** give the biggest improvement (clean
figures and no visible "hole"). Section 3 adds the layered depth of a real pop-up book.

---

## 5. Cover: the two of you

Done: the picture is the cover on `/yeni3d/` (`art/kapak.jpg`, 4:3), with
"Bir varmış, bir yokmuş…" written on its ribbon.

The picture in the middle of the book's cover (`public/resimler/kapak.jpg`). Keep the
**shape and layout of the current cover picture**: a wide landscape, **16:10**
(for example 1600 × 1000; the current one is 1100 × 694). The cover already writes
"Fatma & Uğur" above it, so **no lettering in the picture**.
Attach the current `public/resimler/kapak.jpg` (layout) and `art/popup/4-cift.webp` and
`art/popup/5-kral.webp` (faces) as references.

> Hand-drawn storybook illustration, fine dark-brown ink outlines, soft gouache and
> watercolour colours, warm cream paper tones, medieval fairy-tale folk-art style with
> swirling vines and tulips, like the reference image.
> Wide landscape picture, 16:10, laid out like the first reference image: the same young
> couple as in the face references, same faces, same hair, same smiles, shown full length
> from head to feet, standing side by side and smiling at the viewer, a little apart, each
> on a small round green grassy mound. The man on the left: short dark wavy hair, trimmed
> dark beard, big warm smile, a long royal blue robe with small gold fleur-de-lis, white
> ermine collar and trim, dark boots. The woman on the right: long dark-brown curly hair,
> gentle smile, a red-orange medieval gown with gold swirling vine and tulip embroidery,
> white ermine trim on the neckline and wide sleeves. Tall swirling tulip vines with red
> and orange tulips frame both sides, a few tulips grow between them, two or three blue
> swallows fly at the edges, three curly cream clouds float across the top, and gentle
> stylised blue-green waves run along the bottom left and right corners. Lots of plain
> cream paper background around them, flat and calm, no frame, no border.
> No text, no letters, no banner, no watermark.

---

## 6. The round invitation card (under the lily)

The first thing guests see: a round card with the lily pinned to its top. Today it is a
plain lilac circle drawn by the site; a painted paper card makes it feel real. The site
writes the names, the invitation line and the date on it, so the **middle must stay empty
and light**, and **no text**. The lily is pinned at the top centre, so keep that spot plain.
Square, **2048 × 2048**, on a **plain pure-white background** (I'll cut it out).

> A single round invitation card seen straight from above, flat, filling most of the
> square, on a plain pure-white background with no shadow. Thick handmade cotton paper
> with a soft deckled, hand-torn edge all the way round, visible paper fibres and a gentle
> tooth, a few tiny pressed petals in the paper. Very pale ivory with a faint lilac-pink
> watercolour wash that is a little stronger towards the edge. A thin hand-painted ring of
> lilac ink just inside the edge, with a delicate gold leaf line next to it, and small
> folk-art lily buds and swirling vines painted in lilac, soft pink and sage green along
> the bottom of the ring only. The middle three quarters of the card are plain, smooth and
> light, completely empty. Soft natural light, photographed like real paper.
> No text, no letters, no lily on top, no watermark.

Optional: the same card in the storybook style instead (to match the book): warm cream
parchment, fine dark-brown ink ring, tulip vines along the bottom.

## 7. WhatsApp link preview

Done on `/yeni3d/`: the picture (`art/onizleme-kaynak.jpg`, square) is cropped to
1200 × 630, with wood added at the sides and "Fatma & Uğur · 4 Temmuz 2027" set at the top.

The picture WhatsApp shows when the link is pasted (`public/onizleme.jpg`, the
`og:image`). The current one still shows the old leather book. Make it **1200 × 630**
(wide, 1.91:1). WhatsApp sometimes crops it to a **square from the middle**, so keep the
couple inside the centre square. Ask for **no lettering**: the names and the date
("Fatma & Uğur · 4 Temmuz 2027") are added afterwards in the site's own font, because
image models often misspell "Uğur".
Attach `public/resimler/kapak.jpg` (the cover) as the reference.

> An open hand-made pop-up storybook lying on a dark wooden table, seen from slightly
> above and in front, lit warmly by a single candle on the left. Rising out of the open
> pages, as layered cut-paper pop-up pieces with visible paper edges and soft shadows, is
> the scene from the reference image: the same young couple, same faces, same clothes
> (the man in the royal blue tunic with gold fleur-de-lis, the woman in the red gown),
> standing close together under a paper arch of tulip vines and pink flowers, with paper
> tulips, a small paper sailing ship on paper waves and two blue paper swallows around
> them. Hand-drawn storybook style: fine dark-brown ink outlines, gouache and watercolour
> colours, cream paper. The book and the couple sit in the centre of the picture, the
> couple inside the middle square; calm dark wooden table around it, with some empty
> dark space at the top for a title.
> Wide landscape picture, 1200 × 630 (1.91:1). No text, no letters, no banner, no watermark.

When it is done, send it and it goes in as `public/onizleme.jpg`, with the names and the
date set on it. WhatsApp keeps old previews for a while: test with a new link such as
`…/dugun-davetiye/?v=2`.

## 8. More moving parts (optional)

On `/yeni3d/`, while a page is read, the flower strips, trees and tulips sway, the
ship bobs and the water shimmers. The clouds, the sea waves and the sun are painted
into the back panels, so they can't move on their own. Each picture below makes
something new move. Same style words as before, **on plain white** (it is cut out
automatically), no text.

Style words for all of them:
> Hand-drawn storybook illustration, fine dark-brown ink outlines, soft gouache and
> watercolour colours, warm cream paper tones, medieval fairy-tale folk-art style,
> on a plain pure white background, no text.

**a. Clouds that drift** (one picture, 4–5 clouds; for all scenes). Done: `art/popup/bulut.jpg`.
> Four or five separate curly storybook clouds, cream and white with soft grey-blue
> shading and swirling ink curls, different sizes, spread out with white space between
> them so each can be cut out on its own.

**b. Sea waves that roll** (three pictures, wide 4:1; for scenes 4 and 5). Done: `art/popup/dalga-1…3`.
> A long, thin horizontal strip of stylised sea waves, teal and deep blue with white
> foam curls on the crests, folk-art pattern, the bottom edge straight and flat,
> the strip fills the whole width.

Make three: one dark and low (back), one middle, one light with big foam curls (front).
They will slide gently back and forth against each other, like a toy theatre.

**c. Back panels without clouds and sea** (scenes 4 and 5)
The same back pictures as now (`art/popup/4-arka`, `5-arka` as reference) but with
**only the sky, the sun and the far hills**: no clouds, no sea. The clouds and waves
from a and b then go in front of them.

**d. The sun** (scene 4)
> A round storybook sun with a calm smiling face and wavy golden rays, like the
> reference.
It would glow and turn very slowly.

**e. Small living things** (they fly or hop like the birds). Done: `art/popup/canlilar.webp` (butterflies in scenes 1, 2, 3, 5; the frog hops on the pond in scene 1; a fish leaps in scene 4).
> Three small butterflies with open wings, red, blue and yellow, each separate.
> A small green frog sitting on a lily pad (scene 1, the pond).
> Two small fish jumping out of the water in an arc (scene 4).

## 9. Table and book cover

Done on `/yeni3d/`: the table (`art/masa.jpg`; turned a quarter on tall phones) and the
leather cover (`art/kapak-deri.jpg`; its empty middle frame painted out so the names and
the picture sit on plain leather; mirrored for the back cover).

**Table:** today it is a dark wood background drawn by the page itself. A painted one
would be warmer:
> Top-down view of a dark old oak table, seen straight from above, lit warmly by
> candlelight from the top left: a piece of cream lace runner across it, a few
> scattered pink rose petals, a sprig of dried lavender, a red wax seal and a small
> brass key near the edges. The middle stays plain dark wood (the book lies there).
> Photographic, soft and moody, 16:9, no text.

**Book cover:** the leather is drawn by the page too. A picture would give real
tooling:
> The front cover of an old book seen straight on, flat, filling the picture: dark
> red-brown worn leather, gold-tooled border of tulips and swirling vines, small brass
> corner protectors, a plain smooth panel in the middle (the cover picture goes
> there). Portrait 3:4, photographic, even light, no text.

Without new pictures: a silk ribbon bookmark hanging out of the book, gilded page
edges, and a candle glow that flickers softly.

## 10. Personal links (done on /yeni3d/)

A name can be put on the lily card, only through the link (nothing is saved on
the phone; the plain link greets nobody):

- `…/yeni3d/?misafir=Ayşe%20Teyze` → "Sevgili Ayşe Teyze," / "Kjære …,"
- add `&sen` for "sen" instead of "siz", `&aile` for a family or couple
  (Norwegian "dere" instead of "du"), `&lang=no` or `&lang=tr` for the language.
- `…/yeni3d/?link` opens a small form that builds the link and copies it.

Tilting the phone moves the pop-up layers against each other. iPhone asks for
motion access on a tap, and asks again on later taps until it is allowed. Open the
link with `?tilt` (e.g. `…/yeni3d/?tilt`) to see what the phone sends, bottom left.

## 11. Families and time (done on /yeni3d/)

The invitation page names both families above the couple (bride's first):
Ebru & Özkan ÇETİNKAYA, Havva & Muhsin CENAR. The time is 20.00 (also in
"Takvime ekle"). Both are in `src/content.js` (`families`, `timeText`, `dateISO`).

The couple's names on the lily card and the invitation page use Allura, an easier
to read script than Pinyon (Pinyon stays only in the small F&U monogram).

The lily turns by itself about 1.5 seconds after the page has loaded (it was 10 s).

## 12. Lily card text and patchy connections

The lily card shows the printed card's text (`cardNames`, `cardDate`, `cardVenue` and
`families` in `src/content.js`). Pop-up pictures are fetched scene by scene and tried
again if the connection drops one; a missing plant, bird or cloud is left out instead
of the whole scene falling back to the flat picture.

## 13. Paper look (on /yeni/)

Each standing pop-up picture is drawn as a piece of card: a darker sliver under its
edges for the card's thickness, a little shade toward the fold, light on top, and a
deeper shadow on the page.

## 14. Opening: the room with a fireplace (on /yeni/)

The lily card now opens on a dark background; when it is put away a warm glow flares,
the room lights up and the view glides in onto the table where the book lies. Until
the pictures below exist the table photo is used, with a fire's glow drawn at the top.

Put the files in `public/resimler/` with these names; then the place of the table
and of the fire in the picture are set in `src/content.js` (`room`).

**a. Room, landscape (`oda.jpg`, 16:9, about 2400×1350):**
> A cosy old room at night, seen from a little above, in warm candle and firelight.
> In the background in the middle, a stone fireplace with a burning fire. In the
> front lower half, the same dark old oak table as before, seen from above at an
> angle: a cream lace runner, scattered pink rose petals, a sprig of dried lavender,
> a red wax seal and a small brass key near the edges; the middle of the table stays
> empty (the book will lie there). Soft shadows, a few candles, photographic,
> romantic and moody, no people, no text.

**b. Room, portrait for phones (`oda-dikey.jpg`, 9:16, about 1350×2400):** the same
room and table, framed tall: the fireplace in the upper third, the table filling
the lower half.

**c. The fire (`somine.mp4`, 5–8 seconds, looping, at most about 1 MB):**
> Close-up of the flames in the same stone fireplace, filmed straight on, burning
> logs, warm orange light, steady camera, no smoke clouds, seamless loop, dark
> background around the flames.

Send them to me and I'll place the fire and the table precisely.

Done: `oda.jpg`, `oda-dikey.jpg` (sources in `art/oda-*kaynak.jpg`; the loose flame and
sparks above the fire painted out) and `somine.mp4` (9 s seamless loop, 0.56 MB).

## 15. The ending: the garden party at dusk (on /yeni/)

The invitation page has its own pop-up (`davet` in `src/dioramas.js`), for now made from
the paintings of the other scenes. These would make it its own. Start each prompt with the style line
at the top of this file.

| File | Attach | Prompt (after the style line) |
|---|---|---|
| `6-cift.png` | `5-kral-kralice.jpg` | The same two people, same faces and hair, now as bride and groom having their first dance, holding each other and smiling. She wears a white lace wedding gown with a long skirt and small flowers in her hair; he wears a dark navy suit with a flower on the lapel. Full figures from head to shoes, feet visible. Only the couple, nothing else. Plain flat pure white background, no shadow on the ground. |
| `6-masa.png` | `2-bahce.jpg` | One small round wedding table seen slightly from above, long ivory tablecloth with lace edge falling in soft folds to the ground, a low bouquet of pink roses and tulips, two lit candles, two glasses and plates, two simple wooden chairs with ribbons. Only the table and chairs, whole and not cut off. Plain flat pure light green background, no shadow. |
| `6-arka.png` | `1-bataklik.jpg` | Wide panorama, 21:9: the bay of Izmir seen from a hillside garden just after sunset. Orange and pink light on the horizon, deep violet sky above with a few stars and a thin crescent moon, soft hills, the small lights of the city around the water and their reflections. No people, no trees in front, no text. |
| `6-zemin.png` | `2-bahce.jpg` | An oval garden dance floor seen from above at an angle: pale stone paving in the middle with scattered rose petals, grass and small flowers around the edge, warm evening light. Nothing standing on it. Plain flat pure white background. |
