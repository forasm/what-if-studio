# Place maps

Use `export const place='street'` at the top of src/film.js. Use `k.place(actor,'left')` or set feet from `k.spots.left.pos` and `rotation.y` from `k.spots.left.yaw`. Floor coordinates below are (x,z) in metres. +Y is up, +Z faces a front camera. `k.surface(key,dx,dz).pos` returns world XYZ from a surface centre. `k.ground(x,z)` gives floor Y. Use `k.light('evening')`, 'noon' or 'night'. Sample `k.joke(p)` on every frame of a gag, with zero before it. Query moving surfaces afterwards. `k.clear()` hides loose tableware or cart tools.

## Kitchen

Table x ±1.36, z .19 to 1.53, y .88. Bench centre (0,−.145), top .735. Table mark (.204,−.15), left (−1.33,−.17), right (1.57,−.79), window (2.12,−1.52), hearth (−2.77,−.71), pantry (−.99,−1.21), door (−.6,5.57), aisle (2.48,.89), front (−.1,2.26), westSeat/eastSeat (±1.47,1.88). The cake rises 1.15 × p. See KITCHEN.md for the far edge and MOVES.md for a grip.

## Street

The road slopes down .12 m per metre of +Z. Use k.ground and pitch the feet with k.tilt. Left (−.32,0), right (.98,−.18), lead (1.77,−.36), start (.91,−10), finish (0,5), lane (.67,1.84), plaza (1.63,−5), bakery (1.86,7), crossing (−.4,3), tower (.48,−15). Pedestal (1.57,.47), .54 across. Van x −1.06, local z −9 + 9p. Stop at .7 to keep left clear. Use roof and hood for moving tops.

## Garden

Keep action within x ±3.39, z −1.88 to 7. Left/right (±.68,2.97), lead (−1.56,.7), roses (1.58,.88), front (0,1.72), path (−.95,3.25), gate (.97,3.25), lawn (0,4.2), east (1.6,−.86), west (−1.63,−.84). Pedestal (−.8,2.28). Rock at (0,0) spans x ±1.43 and z ±1.16. It rises 2.24 × p.

## School hallway

Room x ±4.85, z −8 to 12, height 5.45. Left (−.48,.32), right (1.07,.32), lead (1.77,−.45), handle (1.6,−.53), arch (−2.68,.23), stairs (1.13,−3.47), through (1.13,−2.2), lamp (−1.04,3.4), window (−3.13,4.71), front (.16,5.56), east (3.32,2.81). Pedestal (−1.35,1.33). Avoid the door swing near z −1.53. The door turns 1.51 × p radians. Steps 1–10 start at (1.13,−4.7), spacing −.32, rise .174 from .09.

## School lunch hall

Room x ±5.36, z −4.3 to 9.2, height 5.65. Left/right (±.53,.06), lead (0,0), lane (0,1), aisle (0,2.03), bowls (.55,3.47), window (−.55,3.47), rear (0,4.65), front (0,6.22), entry (0,7.6). The open aisle runs between x ±.988. Tables left1–4 and right1–4 at x ±2.713 and z −.32, 1.55, 3.42, 5.29 measure 3.45 × .86 at y .844. Add Seat to each key for its bench .648 behind at y .476. The centre spot is free between two diners. Place seated feet at .476 − .29 × actor.scale. Check the bowl and knees. The default table is right1.

Here p is seconds since the wall breaks. To freeze diners without breaking it, call `k.room.childrenEating.forEach(fn=>fn(t,'stare',hit,hit+.18))` after hit. The regular tick restores eating.

## Hospital

Room x ±4.45, z −2.32 to 6.15, height 4.7. Left/right (±.76,1.25), lead (−1.6,.03), visitor (1.62,.21), window (−1.16,−1.24), cart (−2.38,1.6), curtain (2.75,.38), shelf (1.72,−.74), lamp (1.43,2.92), front (0,3).

| Object | Centre (x,z) | Clearance and height |
|---|---|---|
| Bed | (0,0) | 2.46 × 1.19, pillow x −.775. Blanket top y .8515 centred x .46, 1.39 × 1.17. |
| Cart | (−2.28,.77) | 1.01 × .66, tray .295, top 1.075. Tools reach 1.56. |
| Window | (−1.23,−2.06) | Opening about 3.02 wide. Sill 3.54 × .94 at 1.10. |
| Shelves | (1.48,−1.75), (3.25,−1.75) | 1.75 × .64, left1–4 and right1–4 start at 1.216 and rise .55. |
| Plant | (2.64,2.09) | Fixed, built at scale 1.35. Keep falling props and sightlines clear. |
| Lamp | (1.45,2.88) | Radius .373, centre y 3.34, hangs from ceiling. |

`actor.act('lie on ground',1)` points the head toward −Z. Rotate by Math.PI/2 and try x .42 on the blanket. Move the passenger manually with the bed, z = 3.94 × p. Inspect hair and glasses from the side.
