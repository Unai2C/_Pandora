# Prompt para el rediseño de la UI (v3: profesional, minimalista, con sabor RPG)

Adjunta: capturas actuales del HUD, del inventario y del banco en Explorer, y la carpeta `assets/images/ui-rpg/v2/`.

```
Eres director/a de arte de UI de "Pangea Agents", un RPG cooperativo en Decentraland (SDK7) en Novaterra: piedra clara, bronce
envejecido, energía turquesa. Rediseña la interfaz para que se vea profesional y minimalista sin perder el sabor RPG. Hoy se ve
recargada (marcos gruesos, muchos colores, tamaños desiguales, textos pequeños sobre fondos ornamentados).

## Principios
1. Menos marco, más contenido: bordes finos (1-2 px a 1x) en bronce, adornos solo en las esquinas de las ventanas principales.
2. Una jerarquía clara: un color de acento (turquesa #3FE0C9) para acciones; oro #FFD98E solo para títulos y valores; rojo #D93342
   para vida y peligro; el resto, azules noche y grises. Nada de degradados fuertes ni brillos permanentes.
3. Fondos: azul noche #0B111B al 90 %. Superficies secundarias #131C2A. Separadores #2A3446.
4. El mundo 3D manda: el HUD ocupa como máximo el 18 % de la altura en escritorio y el 22 % en móvil; el centro queda libre.
5. Un solo sistema de espaciado: múltiplos de 4 px.
6. Texto en inglés con la fuente del motor; sin texto horneado en las texturas.

## Tamaños (en píxeles lógicos a 1080p; entrega tabla para 1440x900, 1280x720 y móvil apaisado 844x390)
- Tipografía: título de ventana 28; sección 18; cuerpo 16; secundario 14; mínimo absoluto 13 (12 en móvil).
- Botón principal: alto 48, ancho mínimo 160; secundario: alto 40. Zona táctil mínima 44x44.
- Casillas de rejilla: 96x96 (icono 64) en escritorio; 64x64 (icono 44) en móvil; separación 8.
- Ventana de inventario: hasta 820x880 en 1080p, siempre dentro de la zona segura (5 % a los lados, 9 % arriba y abajo).
- Ventana de detalle: 460x560, centrada sobre la rejilla atenuada, con X arriba a la derecha.
- HUD: barra inferior alta 72; casillas de herramienta 64x64; tarjeta de héroe 320x120; botón INVENTORY 176x48; barra de objetivo 520x40;
  mensaje 480x40; banner de horda 520x72.
- Márgenes de seguridad: 16 px mínimo a los bordes; no tapar la minimapa ni el chat del Explorer (zona superior izquierda).

## Pantallas a rediseñar (mockup + piezas)
HUD en juego (héroe, objetivo, mensajes, feed, recursos del pueblo, hotbar con 3 herramientas + 1 gadget, botón INVENTORY, HACK),
banner de horda (aviso, activa, victoria, derrota), INVENTORY (pestañas ITEMS, AGENTS, LIBRARY, GUIDE, rejilla y ventana de detalle),
WORKBENCH (pestañas SWORD, AXE, PICKAXE, CAMERA, SCANNER), runas (rejilla de 10), visor de cámara, barra de hackeo, Game Over,
subida de nivel, recuerdo del pueblo, menú de inicio y tutorial (barra de objetivo y subtítulos).

## Entregables
1. Guía de estilo de una página (colores, tipografía, espaciado, estados normal/activo/deshabilitado).
2. Mockups 1920x1080 y 844x390 de todas las pantallas anteriores.
3. Texturas nine-slice en PNG (marco de ventana, superficie, botón primario/secundario en 3 estados, pestaña, casilla en 3 estados,
   barra de progreso) e iconos 128/256 monocromos coherentes. Cada archivo <= 150 KB; total <= 3 MB.
4. manifest.json con nombre, tamaño, márgenes nine-slice y uso de cada archivo, en assets/images/ui-rpg/v3/, con el mismo formato
   que v2 (campo "group": "runtime" en las que usa el juego).
5. Tabla de tamaños (la de arriba, ajustada) para las cuatro resoluciones.

## Criterios de aceptación
- Se lee todo a 1280x720 y en móvil sin superposiciones.
- Cualquier botón se distingue de un panel y se entiende su estado en escala de grises.
- Nada tapa el centro de la pantalla durante el juego.
- Entrega primero el mockup del HUD y el del inventario para aprobarlos; después el resto.
```
