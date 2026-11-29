# Rune of Might · Meshy image-to-3D prompt

Regular pointy-top hexagonal rune insert, shallow hexagonal prism, flat bevelled front face, slightly narrower back, aged bronze hexagonal bezel, glowing orange (#F28A1A) crystal core with one large thick vertical lightning-bolt emblem in low relief, perfectly symmetrical body, clean stylized hand-painted game asset, single closed object, no base, no spikes, no text, front view. Match the uploaded front, three-quarter and side references. The bolt spans at least 60% of the insert width. Keep the inset darker burnt orange and the bolt emissive. The relief rises 0.02 units above the flat face and stays inside the hexagonal outline.

## Reference images and finish

- Generate one rune. Use rune_might_front.png as the main input and the other two views as shape references.
- Use X for width, Y for height and +Z for the front. Set the origin at the centre of the full insert. Width across flats 1.0. Height tip to tip 2/√3 (≈1.155). Overall depth 0.45.
- From frontmost to backmost, use 0.02 for the low relief, 0.08 for the bevel, 0.25 for the straight main body and 0.10 for the rear insert (0.85 across flats). Place the seating plane at the base of the bevel for a maximum protrusion of 0.10.
- Export Rune_Might.glb. Target 300–600 triangles, one 512 × 512 colour atlas plus a 512 × 512 emissive mask and less than 150 KB. Confirm the profile dimensions after generation against the supplied reference GLB.
