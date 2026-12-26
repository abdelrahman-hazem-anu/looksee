# Looksee: how it looks and why

**Idea.** The world is a little out of focus until you put the glasses on. Look through a lens and it is sharp.
**Colours**, taken from the third look in the "Color theory" video (one loud colour, only where you want eyes):

| Role | Value | Used for |
|---|---|---|
| Mint | `#6DEAA5` | page |
| Pale | `#D3F8E4` | bars and panels on mint |
| Ink | `#181616` | text, frames, the black panels, the head on the front page |
| Quiet | `#1F4C37` | quieter text on mint |
| Loud | `#7F35EF` | what the lens shows on the front page, the one main button, what is chosen |

On the front page violet is what you see through the glass, so everywhere else it marks what matters now. Text on violet is white (5.7:1), text on black is mint.

**Type.** Anybody, a variable family that gets very wide, for names and headlines. Outfit for reading. The two o's of the logo are a pair of glasses that look where the pointer is.
**Effect.** Focus. The front page is drawn twice with WebGL: once sharp, as the lens sees it, and once soft, for the rest of the world. Real 3D lenses bend their piece of the
sharp picture the way glass does. In plain CSS the same idea is a round loupe over soft letters, and a page change that opens inside a growing lens.
**The pairs themselves.** Wherever a pair is for sale (lists, product pages, the try-on) it is sharp and stands still, and its lenses are plain glass that you can see through, with one slim reflection. The head there is dark grey, so that a black pair stands out on it.
**Signature.** The front page: a black head in front of giant soft letters. Take the glasses off its nose and look through them.
**Motion verb.** Come into focus. 200 to 780 ms, `cubic-bezier(.22,.8,.16,1)`.
**At rest.** On the front page the pair floats a little, and the reflections move with it. Everywhere else a pair only turns when you turn it.
**Without WebGL or with reduced motion.** Photos of the same pairs, sharp from the start, and pages switch at once.
**Pictures.** Each pair is a drawing in millimetres. The same numbers make the outline on the page, the 3D model and the product photos, all to one scale, so a big pair looks big.
**Admin, "Lens room".** The two numbers that matter, sales and orders, are the eyes of a pair of glasses. The menu is a black dock at the bottom with a lens that glides to what you point at. New numbers have to come into focus first.
