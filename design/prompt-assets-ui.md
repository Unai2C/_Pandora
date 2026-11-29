# Prompt para el agente de arte de UI

Copia el bloque siguiente tal cual. Está pensado para un agente que genera imágenes y las entrega como archivos.

```
Eres el artista de UI de "Pangea Agents", un RPG cooperativo en Decentraland (SDK7) ambientado en Novaterra, una ciudad antigua en ruinas
que los jugadores reconstruyen con ayuda de agentes (robots amistosos de tecnología alienígena) y defienden de los Zeno (alienígenas
humanoides de armadura violeta y naranja). Crea TODOS los activos gráficos de interfaz del juego como archivos PNG listos para usar.

## 1. Estilo (continúa el que ya existe)
- Fantasía sci-fi cálida: marcos de bronce/oro envejecido con esquinas ornamentadas, centros oscuros azul noche translúcidos, brillos
  turquesa y cian para tecnología, naranja para acentos de peligro/Zeno, violeta para lo épico. Aspecto pintado a mano, limpio, legible.
- Mira primero las referencias del proyecto en assets/images/ui-rpg/ (panel.png, button.png, button-active.png, hud.png, header.png,
  slot.png, menu-panel-v3.png, inventory-card-v3.png) y respeta su lenguaje visual, pero hazlo MÁS LIGERO y consistente.
- Paleta base (hex aproximados): azul noche #060C14 (centro de paneles, 85-95 % opaco), bronce #7A5929 (bordes), oro #FFD98E (texto
  destacado), verde azulado #14504F (botón normal), turquesa #3FE0C9 (activo), cian #40E6FF (energía/scan), rojo #D93342 (vida/peligro),
  naranja #F28A1A (Zeno), violeta #7B3FD9 (épico), dorado #FFC933 (legendario), gris #6B7480 (bloqueado).
- Los textos del juego se escriben con la fuente del motor (inglés). NO incluyas texto horneado en ningún activo salvo los logotipos
  que se indiquen. Deja zonas vacías para etiquetas.

## 2. Restricciones técnicas (obligatorias)
- PNG con transparencia (RGBA). Marcos y botones redimensionables como "nine-slice": cada uno debe poder estirarse en el centro sin
  deformar esquinas; indica en el manifiesto los márgenes (top, bottom, left, right) en fracción 0-1 de la imagen.
- Peso: cada archivo <= 250 KB (los actuales pesan 1-2,7 MB y son demasiado; optimiza con paleta/compresión sin banding visible).
  Tamaños: marcos y botones 512x512 (o 512x170 para botones anchos); iconos 128x128 y 256x256; retratos 256x256; fondos de pantalla
  completa 1672x941 en JPG (<= 400 KB). Presupuesto total de todos los activos nuevos: <= 8 MB.
- Móvil y escritorio: botones táctiles con zona útil >= 44 px a escala 1x; marcos que funcionen con 1x y 2x. Todo debe leerse sobre
  el mundo 3D (fondos claros y oscuros), así que usa contornos o centros semitransparentes oscuros.
- Estados de cada botón: normal, hover/seleccionado (active), pulsado (opcional), deshabilitado (gris, sin brillo).
- Sin sombras proyectadas contra un fondo de color: la transparencia debe ser limpia (sin halos blancos).

## 3. Lista de activos (nombre de archivo -> descripción)
Carpeta de salida: assets/images/ui-rpg/v2/ (créala). Nombres en minúsculas con guiones.

### 3.1 Marcos y botones base
- panel-modal.png (marco grande para INVENTORY y WORKBENCH), panel-modal-compact.png (versión sin ornamento lateral para móvil)
- panel-hud-bottom.png (barra inferior del pueblo, ancha), panel-hud-hero.png (tarjeta del héroe arriba a la derecha)
- panel-message.png (barra de mensajes), chip-feed.png (línea del feed comunitario), banner-objective.png (objetivo arriba al centro)
- button-primary.png, button-primary-active.png, button-primary-disabled.png, button-secondary.png (+ -active, -disabled)
- tab-inactive.png, tab-active.png (pestañas ITEMS / COMPANIONS / LIBRARY / SWORD / AXE / PICKAXE / DETECTOR)
- slot-empty.png, slot-selected.png, slot-locked.png (casillas de herramienta y objeto)
- divider-ornate.png (separador horizontal), row-list.png (fila de lista), progress-frame.png y progress-fill-{health,xp,village,
  integrity}.png (marco y rellenos de barras; el relleno se recorta en el motor)

### 3.2 Botones de acción del HUD (con icono, 3 estados cada uno)
INVENTORY, CAMERA (con variante ON), SCAN (con cuenta atrás), HACK (con variante "recargando"), CLOSE.
Entrega button-<nombre>.png + icon-<nombre>.png por separado para poder rotular encima.

### 3.3 Iconos (128 y 256)
- Piezas de agente: gear, circuit, alloy-plate, energy-crystal, core, y zeno-cell (cápsula violeta con anillos naranja y núcleo cian).
- Recursos: wood, stone, fruit, memory-shard.
- Herramientas: sword, axe, pickaxe y sus versiones improved-* (marco dorado o brillo), tech-detector, camera, scan.
- Runas: rune-might (combate), rune-ward (resistencia), rune-harvest (recolección) + rune-locked.
- Compañeros: portrait-ember-golem, portrait-void-sentinel, portrait-rose-quartz (256, fondo transparente, marco incluido opcional).
- Biblioteca: library-ember-golem, library-void-sentinel, library-rose-quartz, library-zeno-soldier, library-zeno-shooter,
  library-zeno-brute, library-zeno-warlord-unknown (silueta "???"), + badge-achievement (check/medalla personal) y badge-undiscovered.
- Rarezas de pieza: frame-rarity-common, -rare, -epic, -legendary (marco de casilla con el color de la paleta).
- Estados: icon-lock, icon-check, icon-warning (Zeno), icon-tree-integrity, icon-horde-incoming.

### 3.4 Pantallas y banners
- start-menu-background.jpg (escritorio) y start-menu-background-mobile.jpg (vertical 941x1672): rediseño más ligero; logotipo existente.
- start-button.png (3 estados).
- banner-horde-warning.png ("ZENO INCOMING", fondo rojo oscuro con borde naranja, 520x80) y banner-horde-active.png (mismo con barra de
  integridad integrada), banner-horde-victory.png ("NOVATERRA DEFENDED", dorado) y banner-horde-defeat.png ("THE TREE FELL", gris/rojo).
  Aquí SÍ puede ir el texto horneado en inglés, en mayúsculas, con fuente display del estilo del logotipo.
- screen-game-over.png (marco y fondo), screen-level-up.png (banner "LEVEL UP"), screen-village-memory-frame.png (marco del recuerdo
  restaurado del pueblo, 16:9 con ficha de agente a la derecha).
- overlay-hack-progress.png (marco de la barra de hackeo con estética de glitch cian), overlay-viewfinder.png (visor de cámara:
  esquinas y retícula, transparente en el centro) y overlay-flash.png (destello blanco con bordes suaves).
- marker-detector.png (rombo cian emisivo, 128x128, para el marcador del Tech Detector), marker-alert.png ("!" naranja).

### 3.5 Pantallas de referencia (mockups, no son activos finales)
Entrega 4 mockups PNG de 1920x1080 y 2 de móvil (844x390 apaisado) que muestren: HUD completo en juego, INVENTORY con la pestaña
COMPANIONS, WORKBENCH con la pestaña AXE, y la horde activa. Sirven para validar proporciones, no se usan en el juego.

## 4. Entrega
1. Todos los PNG/JPG en assets/images/ui-rpg/v2/.
2. manifest.json con, para cada archivo: nombre, tamaño en píxeles, peso en KB, márgenes nine-slice (si aplica), estados disponibles y
   dónde se usa (elemento de la lista anterior).
3. Una hoja de contacto contact-sheet.png con todos los activos sobre un fondo cuadriculado (para detectar halos) y otra sobre una
   captura del juego.
4. Un README breve con la paleta final, decisiones de estilo y cualquier activo que hayas simplificado u omitido.

## 5. Criterios de aceptación
- Ningún archivo supera 250 KB (fondos JPG 400 KB); total <= 8 MB.
- Sin texto horneado salvo los banners y logotipos indicados; ninguna palabra en otro idioma que no sea inglés.
- Los marcos se estiran en nine-slice sin deformar esquinas a 3 tamaños distintos (compruébalo y adjunta la prueba).
- Todos los botones se distinguen entre normal, activo y deshabilitado incluso en escala de grises.
- Coherencia: las cinco piezas de agente y la Zeno Cell se reconocen entre sí como un mismo set; los tres compañeros y las tres runas
  también. Evita copiar logotipos o personajes de otros juegos.
- No inventes mecánicas: solo lo listado existe en V1. El Zeno Warlord solo aparece como silueta desconocida.
```

## Notas para quien lo lance
- Los nombres de la carpeta v2 no están enlazados todavía en el código; al recibir los activos se sustituyen en `src/ui.tsx`, `src/workbenchUI.tsx`, `src/companionUI.tsx` y `src/cameraUI.tsx`, que hoy dibujan casi todo con rectángulos de color.
- Los textos de los banners de horda coinciden con los que muestra el juego hoy ("ZENO INCOMING", "DEFEND THE TREE").
- Pide primero la hoja de contacto y el manifiesto: permiten comprobar peso y nine-slice antes de integrar.
