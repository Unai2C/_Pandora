# Prompt para el diseño de las 10 runas

Adjunta al otro agente las tres imágenes de `design/runas/`:
`runas-orificio-detalle.png` (los orificios de cerca), `runas-agentes-1.png` y `runas-agentes-2.png` (los agentes). Copia el bloque tal cual.

```
Eres el diseñador de objetos de "Pangea Agents", un juego en Decentraland ambientado en Novaterra, una ciudad antigua de piedra clara,
bronce envejecido y energía turquesa. Los jugadores capturan agentes (robots flotantes) y les insertan RUNAS en los orificios hexagonales
que tienen en el cuerpo (mira las imágenes adjuntas: casi todos tienen tres orificios en fila con un marco de bronce).
Diseña 10 runas como objetos 3D que se generarán en Meshy. Todas deben encajar EXACTAMENTE en el mismo orificio.

## 1. Geometría común obligatoria (idéntica en las 10)
- Prisma hexagonal REGULAR con la punta hacia arriba y hacia abajo ("pointy-top"): lados izquierdo y derecho verticales, como los
  orificios de la imagen de detalle.
- Proporciones, tomando el ancho entre lados verticales como 1,0: alto (punta a punta) 1,155; profundidad total 0,45.
- Perfil de delante a atrás: una cara frontal plana con un bisel de 0,08 que sobresale como máximo 0,10 del marco; un cuerpo hexagonal
  recto de 0,25; y una parte trasera ligeramente más estrecha (hexágono de 0,85 de ancho) de 0,10 que entra en el orificio.
- Silueta frontal limpia: nada sobresale del hexágono (sin pinchos, alas, anillos, cadenas ni colgantes). Simétrica izquierda-derecha.
- Sin base, soporte, manos ni fondo. Un solo objeto cerrado (manifold), centrado, mirando de frente.
- Pensada para verse diminuta (unos 5 cm en pantalla): un único símbolo grande y grueso en la cara frontal, de al menos el 60 % del
  ancho, en relieve de poca altura. Nada de detalles finos, texto ni números.

## 2. Estilo
- Cristal o esmalte luminoso incrustado en un engaste hexagonal de bronce envejecido con desgaste leve (el mismo lenguaje de los marcos
  de los orificios). El borde de bronce es idéntico en las 10; solo cambian el color del núcleo y el símbolo.
- El símbolo brilla (emisivo) en el color de la runa; el resto del núcleo es el mismo color más oscuro. Aspecto pintado a mano, limpio,
  de videojuego, legible en sombra y a plena luz.
- Cada runa debe distinguirse de las demás por color Y por silueta del símbolo (comprueba en escala de grises).

## 3. Las 10 runas
| Archivo            | Nombre                | Color del núcleo      | Símbolo (grueso y simple)                         |
|--------------------|-----------------------|-----------------------|---------------------------------------------------|
| rune_might         | Rune of Might         | naranja #F28A1A       | rayo vertical                                     |
| rune_ward          | Rune of Ward          | violeta #B45AD9       | escudo con línea central                          |
| rune_harvest       | Rune of Harvest       | verde menta #3FE0A0   | brote de dos hojas                                |
| rune_swiftness     | Rune of Swiftness     | celeste #8FE8FF       | dos galones (chevrons) apuntando a la derecha     |
| rune_vitality      | Rune of Vitality      | rojo #E0394A          | corazón con una cruz recortada                    |
| rune_renewal       | Rune of Renewal       | turquesa #1FB8A8      | espiral de una vuelta y media                     |
| rune_insight       | Rune of Insight       | índigo #5B6CF0        | ojo almendrado con pupila                         |
| rune_fortune       | Rune of Fortune       | dorado #FFC933        | estrella de cuatro puntas                         |
| rune_reach         | Rune of Reach         | amarillo lima #C9E44A | herradura de imán abierta hacia abajo             |
| rune_bracelet      | Rune of the Bracelet  | magenta #F0429A       | dos eslabones entrelazados                        |

Los tres primeros símbolos (rayo, escudo, brote) ya se usan en los iconos del juego: mantenlos.

## 4. Entregables
Para CADA runa:
1. <archivo>_front.png: vista frontal ortográfica, 1024x1024, fondo gris claro liso, luz uniforme, sin sombras proyectadas.
2. <archivo>_34.png: vista en tres cuartos del mismo objeto (para ver la profundidad), mismo fondo.
3. <archivo>_side.png: vista lateral ortográfica (para respetar el perfil de profundidad).
4. Un prompt de Meshy en inglés (imagen a 3D) para esa runa, partiendo de este texto base y cambiando color y símbolo:
   "Regular pointy-top hexagonal rune insert, shallow hexagonal prism, flat bevelled front face, slightly narrower back, aged bronze
   hexagonal bezel, glowing [COLOR] crystal core with one large thick [SYMBOL] emblem in low relief, perfectly symmetrical, clean
   stylized hand-painted game asset, single closed object, no base, no spikes, no text, front view."
5. Un icono 2D (PNG transparente, 256x256 y 128x128) para el inventario, vista frontal, con el mismo estilo.

Además:
- hoja-conjunto.png: las 10 runas de frente en una cuadrícula, a tamaño grande y a 48x48 px (prueba de legibilidad), y la misma hoja en
  escala de grises.
- manifest.json con nombre, color hexadecimal, descripción del símbolo y lista de archivos de cada runa.

## 5. Ajustes técnicos para Meshy
- Una runa por generación (nunca varias en una imagen).
- Objetivo: 300 a 600 triángulos, una sola textura de 512x512, con mapa emisivo para el símbolo; menos de 150 KB por GLB.
- Exportar GLB con el origen en el centro del hexágono, cara frontal hacia +Z, y el ancho entre lados verticales = 1,0 unidad
  (el juego escala cada runa para cada agente).
- Nombres de archivo: Rune_Might.glb, Rune_Ward.glb, Rune_Harvest.glb, Rune_Swiftness.glb, Rune_Vitality.glb, Rune_Renewal.glb,
  Rune_Insight.glb, Rune_Fortune.glb, Rune_Reach.glb, Rune_Bracelet.glb.

## 6. Criterios de aceptación
- Las 10 comparten exactamente la misma silueta y el mismo engaste: superpuestas, solo cambian color y símbolo.
- Ningún elemento sobresale del hexágono ni de la profundidad indicada.
- Cada símbolo se reconoce a 48x48 px y en escala de grises.
- Primero entrega UNA runa completa (rune_might) para aprobarla; solo después genera las otras nueve.
```

## Notas del proyecto (no hace falta pasarlas al otro agente)
- Medida tomada en Umbrek: el hueco mide ≈0,118 unidades entre lados verticales y el marco exterior ≈0,148, en un modelo de 1,44 de ancho (≈8–10 % del agente). En el compañero, de unos 55 cm, cada runa se verá de unos 4–5 cm.
- Casi todos los agentes tienen tres huecos en fila. Cifrón (Arcane Data Core) los tiene en columna, y Ondrel (Aqua Sigil Wisp) tiene placas hexagonales a los lados, algunas macizas.
- Para que las runas se vean puestas, el código necesitará la posición, orientación y tamaño de los huecos de cada agente; hoy no existen como nodos en los modelos.
