# Rune of Swiftness · Meshy image-to-3D prompt

Regular pointy-top hexagonal rune insert, shallow hexagonal prism, flat bevelled front face, slightly narrower back, aged bronze hexagonal bezel, glowing crystal core in #8FE8FF with one large thick emblem in low relief: two bold chevrons pointing right. Perfectly symmetrical hexagonal body, clean stylized hand-painted game asset, single closed object, no base, no spikes, no text, front view. The emblem spans at least 60% of the insert width. Make the emblem emissive and the remaining crystal darker in the same hue. Reuse the bronze bezel from Rune of Might at the same scale.

## References and export

- Generate one rune. Use rune_swiftness_front.png as primary input, with rune_swiftness_34.png and rune_swiftness_side.png as shape references.
- Use +Z for the front and +Y for up, with the origin at the centre of the insert. Across flats 1.0, tip to tip 2/√3 (≈1.155), total depth 0.45.
- Front to back, use 0.02 relief, 0.08 bevel, 0.25 straight body and 0.10 rear insert. Rear width 0.85. Place the seating plane at the base of the bevel so the maximum protrusion is 0.10.
- Export Rune_Swiftness.glb. Target 300–600 triangles, one 512 × 512 colour atlas plus a 512 × 512 emissive mask and under 150 KB. Check the profile against the supplied reference GLB after generation.
