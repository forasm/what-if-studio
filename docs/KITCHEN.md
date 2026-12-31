# Kitchen | One more wish

Use the supplied Three.js project. The default room is dressed for tea. All dimensions are metres. The floor is Y=0 and actors face +Z before yaw. Set the renderer size first.

Inside film({k}), use `k.place(makeHero({age:"child"}),"table")`. The kitchen is the default. Choose `k.light("evening")`, `"noon"` or `"night"`. The runner ticks the room and renders your scene.

**Blocking** · Each mark in `k.spots` has pos (XYZ feet), yaw in radians, dir and seat. Stand on the raised bench at table. Use left and right for the adults, or window, hearth, pantry, door, aisle and front for floor positions. westSeat and eastSeat resize their chair to .29 × actor scale and apply the seated pose. Reapply that pose if acting replaces it. `k.clear()` hides both cakes and the whole table setting. Bare wood is at `k.top`. Put your own props in the scene. Pass `solids:k.solids` to makeCatcher.

**Things on the table** · The table is not at the origin (its top covers X −1.36 to 1.36, Z 0.19 to 1.53, Y 0.88). `const s=k.onTable('front'|'back'|'left'|'right', along, inset)` returns `{pos, side}`. Put the object at `s.pos`, then `M.stage(person,'grab',object,{side:s.side})`. The bench is on the far side.

**Cameras** · Use a perspective camera, 16:9. Pass shot-local seconds and a cast member as on. The camera takes its mark from the actor's root, so the frame holds through a jump. Keep that root planted. Override focus with world XYZ, a Vector3 or an Object3D. Side is +1 or −1 via `side`.

| Shot | Use |
|---|---|
| flyIn | Through the garden window to the table, stops at 1.42 s |
| lowHero | Look up past the cake |
| faceClose | Five-second slow push |
| handsClose | Supply focus at the contact for inserts |
| twoShot | Set other to the scene partner |
| overShoulder | Set from to the near actor and on to the speaker |
| wide | All placed actors, or supply actors explicitly |
| whip | Starts on from, pans to on from .27 to .56 s |

**Behind the table.** Put the lens on +Z. Use `const spot=k.onTable("back",-.43,.20)` for a prop at (−.43,.88,.39) with side 0. The raised bench spans x ±1.115 at z −.145. For an adult lower it with `k.room.bench.scale.y=.235/.525` and stage with `floor:.235`. A shorter actor may need .37 or a separate step. Use `k.surface("bench").pos[1]` for the actual height. Check the feet and clearance before going wide.
