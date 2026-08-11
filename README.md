# The Declivitous Aetiologist's Pigeonwood

A generative dusk garden, made of nothing but HTML, CSS, and vanilla JavaScript.

Open `index.html`, or serve the folder (`python3 -m http.server`).

## What it is

A pigeonwood tree clings to the top of a steep descent. Its fruit is made of
causes. Every fruit that falls, bounces, and rolls down the slope roots itself
as a small glowing sapling, and each rooted fruit writes a cause into the
Aetiologist's Ledger. Click the garden to drop a fruit; the tree also drops
its own. Move the mouse across the sky and the fruits feel a wind.

## Step-by-step reasoning

### 1. Reading the name
Three words, three prompts:

- **declivitous** — a steep downward slope.
- **aetiologist** — one who studies causes.
- **pigeonwood** — a tree.

The pun that ties them: in *causal* reasoning, things "fall" from causes to
effects. So the whole app is a machine where falling *is* causation. The tree
produces fruit, fruit falls down a slope, and the moment a fruit comes to rest
it has, by definition, found its cause. The aetiologist doesn't study the
garden — the garden *is* the aetiologist, writing its own ledger.

### 2. Choosing the form
The three words map naturally onto three layers:

| word | form |
|------|------|
| declivitous | a polyline terrain descending from top-left to bottom-right |
| pigeonwood | a procedural tree gripping the top of that slope |
| aetiologist | a text generator + a ledger panel that records causes |

A canvas for the garden, an HTML overlay for the ledger. Text is easier to
make beautiful in HTML than in canvas; the scenery is easier in canvas than in
HTML. No frameworks — the whole scene is ~40 canvas drawing calls and a few
divs.

### 3. The scene
Dusk palette: deep violet sky, warm amber horizon, a low sun, three layers of
hills, a dark plum cliff whose top edge is rim-lit in orange so the slope reads
clearly against the sky. A vignette pulls the edges down into the night.

The terrain is just 8 points. It descends from top-left to bottom-right and
flattens out at the bottom — the flat tail is load-bearing: fruits need a place
to *stop*, or nothing ever roots.

### 4. The tree
A recursive branching structure (two trunks, ~6 levels deep). Branch widths
taper each level; terminal nodes carry clusters of leaves. The tree sways: each
branch segment is rotated around its own start by a sine that depends on depth
and position, so the whole canopy waves gently without any keyframes.

The one pitfall: leaf clusters were drawn with fresh random offsets every
frame, which shimmered distractingly. Fix: bake the leaf offsets into the tree
once at generation time.

### 5. The falling = causation machine
Each fruit is a tiny physics body: gravity, bounce reflection against the
terrain normal, rolling friction, and a gravity-projected slide force that
makes it roll *downhill* (this is the whole trick — fruit must descend, not
just fall). When a fruit's speed drops below a threshold while touching the
ground, it roots: a glowing sapling appears where it stopped, and the ledger
gains a cause.

Two bugs found by simulation (the app is verified headlessly in Node with a
stubbed canvas):

1. **Fruit never settled.** Rolling friction was too weak against the slope's
   slide force, so fruit rolled at ~275 px/s forever. Fixed by flattening the
   terrain's tail and adding *stiction* — strong damping applied only to
   near-stationary fruit. Now fruit rolls dramatically down the steep parts and
   quietly comes to rest at the bottom.
2. **Foliage shimmer** (see step 4).

### 6. The ledger
A cause generator stitches poetic pseudo-causal sentences from noun/verb/way
word lists over five templates ("Because the tide spoke precisely, the evening
turned."). The newest cause is always on top, the list caps at five, and a
counter records the total established. Each cause appears with a blur-up
animation, styled in a literary serif with a subtle glass panel.

### 7. Interaction
- **Click** anywhere: drops a fruit aimed toward your click and sends a wind
  gust through the canopy.
- **Hover**: the fruits drift with a breeze that follows your cursor.
- **Beseech the tree**: button that begs for a single cause.
- The tree drops fruit on its own every seven seconds, so the garden fills with
  causes even if you do nothing.

### 8. The point
Nothing here is useful. It is a machine for watching causes roll downhill and
take root, which is honestly as close to a theory of the world as the app is
going to get.

## Files

- `index.html` — page, canvas, overlay UI, font.
- `style.css` — typography, ledger panel, button.
- `script.js` — the whole garden: terrain, tree, physics, cause generator.
- `README.md` — this reasoning.

## Try it

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Click the sky. Watch a cause take root.
