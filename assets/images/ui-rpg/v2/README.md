# Pangea Agents · UI v2

El paquete está preparado para revisión visual antes de enlazar las texturas en el SDK7. Los PNG de juego son RGBA. Los JPG del menú mantienen la ilustración de Pandora, con un encuadre vertical propio para móvil y el logotipo como textura independiente.

## Paleta

| Uso | Color |
| --- | --- |
| Centro de paneles | `#060C14`, 93 % de opacidad |
| Bronce envejecido | `#7A5929` |
| Texto destacado | `#FFD98E` |
| Botón primario normal | `#14504F` |
| Selección y progreso de Novaterra | `#3FE0C9` |
| Escaneo, hackeo y XP | `#40E6FF` |
| Vida | `#D93342` |
| Integridad del árbol y alertas Zeno | `#F28A1A` |
| Rarezas común / rara / épica / legendaria | `#8B98A7` / `#40B4ED` / `#7B3FD9` / `#FFC933` |
| Bloqueo y deshabilitado | `#6B7480` |

## Uso

- [manifest.json](manifest.json) indica dimensiones, tamaño en bytes y KB decimales, estados disponibles y uso de cada imagen. Los márgenes de nine-slice son fracciones de la textura de origen. Mantén un área táctil de al menos 44 × 44 px para los botones.
- Los bordes y gemas se concentran en las esquinas y los laterales son uniformes. Usa `panel-modal-compact.png` en pantallas pequeñas. El separador usa márgenes horizontales y altura fija en la UI.
- Los iconos de 128 px llevan el sufijo `-128`. Los botones del HUD y sus iconos se combinan en la UI. Los temporizadores de escaneo y recarga se dibujan con el texto del motor.
- Para las barras, coloca el relleno recortado sobre el marco. En `banner-horde-active.png`, el hueco visual de la barra ocupa aproximadamente de x=132 a x=388 y de y=50 a y=57, en una textura de 520 × 80.
- Las piezas y herramientas proceden de los GLB del proyecto. Las herramientas mejoradas usan el modelo base dentro de un marco dorado. Los retratos y recursos reutilizan el arte del juego. La entrada del Warlord muestra una silueta con signos de interrogación.
- El menú, los botones y los paneles dejan espacio para rótulos del motor. Los títulos de horda y de nivel, el logotipo y los signos de la silueta y del marcador son parte de sus gráficos.

## Revisión

- [Hoja de transparencia](contact-sheet.png) y [hoja sobre la captura del Explorer](contact-sheet-game.png).
- [Prueba de nine-slice](nine-slice-proof.png) y [estados en escala de grises](button-states-grayscale.png).
- [HUD](mockups/hud-desktop.png), [Inventory / Companions](mockups/inventory-companions-desktop.png), [Workbench / Axe](mockups/workbench-axe-desktop.png) y [horda activa](mockups/horde-active-desktop.png) en 1920 × 1080.
- [HUD móvil](mockups/hud-mobile.png) e [Inventory / Companions móvil](mockups/inventory-companions-mobile.png) en 844 × 390. Los mockups usan una captura existente y valores de ejemplo.

