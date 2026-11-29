# Pandora — Catálogo visual: fotografía, agentes e inventario

Fecha: 11 de noviembre de 2026. Propuesta de producción visual para las nuevas dinámicas.

Este documento contiene únicamente elementos para crear imágenes y, cuando corresponda, modelos en Meshy. No modifica código ni define recetas, probabilidades, costes o equilibrio. Los nombres y diseños nuevos son propuestas; no implican funcionalidades adicionales aprobadas.

Base solicitada: cámara y biblioteca fotográfica común; agentes capturados que acompañan al jugador y aportan una habilidad nativa más hasta tres mediante runas; piezas recuperables al destruir agentes; inventario y crafting en banco de trabajo; nuevas herramientas y armas.

## Criterio visual común

Tecnología ancestral de Pandora: piedra tallada, cerámica, aleaciones envejecidas, cristales y geometría rúnica. Siluetas claras, piezas robustas y detalles luminosos contenidos. Cada objeto debe distinguirse también por forma, no solo por color. La apariencia concreta se ajustará con referencias de los modelos existentes antes de generar imágenes.

- **3D + icono:** imagen de referencia aislada para Meshy y representación legible en inventario.
- **2D:** icono o interfaz; no requiere Meshy.
- **Reutilizar:** existe un modelo en el proyecto; revisar antes de encargar otro.
- **Inicial:** primera tanda visual propuesta. **Ampliación:** catálogo posterior, para no producir todo de golpe.
- Las fotografías reales de jugadores serán contenido del juego, no imágenes que debamos generar previamente.

## 1. Fotografía y biblioteca común

| ID | Elemento | Descripción para la imagen | Entrega | Tanda |
|---|---|---|---|---|
| photo_camera | Cámara de exploración | Cámara compacta con empuñadura lateral, lente circular de cristal y carcasa de aleación con un sello rúnico | 3D + icono | Inicial |
| photo_archive | Terminal de biblioteca fotográfica común | Atril de piedra y metal, pantalla enmarcada y lente superior; espacio de pantalla limpio para mostrar fotos | 3D + icono | Inicial |
| photo_frame | Marco de exposición | Marco rectangular independiente sobre pedestal bajo, con superficie interior plana para fotografías | 3D + icono | Ampliación |
| photo_ui | Controles de fotografía | Familia de iconos: cámara, disparador, guardar, aportar a biblioteca, galería y fotografía pendiente | 2D | Inicial |

No generar fotografías ficticias como si ya fueran aportaciones de jugadores. El terminal y el marco son soportes visuales propuestos para acceder o exponer la biblioteca.

## 2. Captura y acompañamiento

| ID | Elemento | Descripción para la imagen | Entrega | Tanda |
|---|---|---|---|---|
| capture_gauntlet | Capturador de resonancia | Dispositivo de mano con arco abierto frontal y emisor central; diferente de un arma de proyectiles | 3D + icono | Inicial |
| capture_vessel | Receptáculo de agente | Cápsula hexagonal con núcleo visible y cierre de tres brazos; un solo diseño para las distintas especies | 3D + icono | Inicial |
| companion_rune_mount | Soporte de tres runas | Pequeño arnés orbital con tres engastes separados alrededor de un núcleo; adaptable a los agentes existentes | 3D + icono | Inicial |
| companion_dock | Pedestal de vínculo | Base circular de piedra y metal con tres alojamientos de runa, sin incluir al agente dentro del modelo | 3D + icono | Ampliación |
| companion_ui | Iconos de acompañante | Agente capturado, acompañar, guardar, habilidad nativa y ranuras de runa vacías/ocupadas | 2D | Inicial |

El máximo de tres corresponde a las habilidades concedidas por runas, además de la nativa; no se interpreta como tres acompañantes simultáneos. El número de agentes activos lo resolverá el diseño de juego.

## 3. Agentes existentes y piezas distintivas

Se reutiliza el cuerpo de cada agente. Para su pieza recuperable se prepara una imagen propia: debe parecer un fragmento de su carcasa o mecanismo, no una miniatura del agente entero. Las formas siguientes son propuestas para contrastar con el modelo existente.

La columna de habilidad nativa propone un nombre y un motivo para su icono. No fija efectos ni estadísticas. Cada agente necesita una sola habilidad nativa, no una runa nativa adicional.

| Agente existente — reutilizar | ID de pieza nueva | Pieza recuperable: propuesta visual | Icono nativo propuesto — solo 2D |
|---|---|---|---|
| Aqua_Sigil_Wisp | part_aqua_sigil | Sello acuático: aro segmentado con gota cristalina | Marea: onda circular |
| Celestial_Orbweaver | part_orbweaver_filament | Bobina estelar: carrete compacto con filamentos gruesos | Tejido estelar: nodos unidos |
| Celestial_Prism_Orb | part_prism_lens | Lente prismática: prisma engastado en montura triangular | Refracción: rayo dividido |
| Celestial_Resonance_B | part_resonance_fork | Horquilla de resonancia: dos brazos curvos sobre una base | Resonancia: ondas gemelas |
| Ember_Golem_Orb | part_ember_chamber | Cámara de brasa: contenedor pétreo con núcleo naranja | Brasa: núcleo ardiente |
| Mosslit_Sentinel | part_moss_plate | Placa de musgo: fragmento de armadura con inserciones vegetales | Reverdecimiento: brote y círculo |
| Rose_Quartz_Arcana | part_rose_focus | Foco de cuarzo rosa: cristal tallado sobre base de cerámica | Armonía: cristal entre dos ondas |
| Void_Sentinel | part_void_ring | Anillo del vacío: aro oscuro interrumpido por tres juntas | Vacío: círculo eclipsado |
| Aegis_Core | part_aegis_plate | Placa égida: escudo convexo con emblema geométrico | Égida: escudo central |
| Arcane_Data_Core | part_data_matrix | Matriz arcana: bloque con pistas geométricas y cavidades | Análisis: retícula con ojo |
| Aureate_Sentinel | part_aureate_crown | Corona áurea: segmento de aro dorado con tres puntas romas | Fulgor: disco radiante |
| Smiling_Skybot | part_sky_stabilizer | Estabilizador celeste: módulo corto con dos aletas anchas | Corriente aérea: espiral ascendente |
| Aegis_Drone | part_drone_projector | Proyector égida: emisor corto con frente hexagonal | Intercepción: escudo ante un impacto |
| Aethercore_Sentinel | part_aether_heart | Corazón etéreo: núcleo suspendido dentro de una jaula gruesa | Flujo etéreo: doble espiral |
| Orbital_Cipher | part_cipher_disc | Disco cifrado: disco sólido con anillos concéntricos grabados | Descifrado: sello que se abre |
| Pulse_Sentinel | part_pulse_capacitor | Condensador de pulso: cilindro corto con bandas separadas | Pulso: ondas desde un punto |
| Triad_Sentinel | part_triad_connector | Conector tríada: pieza en Y con tres terminales robustos | Tríada: tres puntas enlazadas |

Las 17 piezas: **3D + icono, tanda ampliación**; seleccionar tres para la primera tanda junto a tres agentes de prueba. Los 17 iconos nativos se realizan conforme entren sus agentes en producción.

**Sentinel_Core:** el proyecto lo identifica como agente amistoso y guía. Reutilizar su modelo y retrato; no incluirlo por defecto en captura, destrucción o botín.

## 4. Piezas comunes obtenidas de agentes

Todas requieren **3D + icono**. Son tipos de material propuestos, no una obligación de que cada agente suelte todos.

| ID | Elemento | Descripción para la imagen | Tanda |
|---|---|---|---|
| scrap_alloy | Fragmento de aleación | Tres placas irregulares gruesas con bordes rotos | Inicial |
| scrap_shell | Segmento de carcasa | Placa curva de cerámica técnica con una junta expuesta | Inicial |
| scrap_circuit | Circuito rúnico | Placa rectangular con canales grabados, sin texto | Inicial |
| scrap_core | Núcleo de energía | Cristal pequeño dentro de un marco metálico compacto | Inicial |
| scrap_joint | Articulación mecánica | Rótula con dos soportes cortos | Inicial |
| scrap_coil | Bobina conductora | Espiral gruesa enrollada en un núcleo cerámico | Inicial |
| scrap_optic | Lente óptica | Disco de cristal en montura circular desmontada | Inicial |
| scrap_fiber | Haz de fibra conductora | Tramo corto de tres cables gruesos unidos | Ampliación |
| scrap_emitter | Emisor averiado | Cabezal cilíndrico con abertura frontal y carcasa fracturada | Ampliación |
| scrap_rune_dust | Polvo rúnico | Cuenco pequeño con granulado cristalino; forma sólida para modelar | Ampliación |

La descomposición de un agente no exige crear otro personaje roto: estas piezas y los fragmentos derivados de su malla pueden cubrir el resultado visual. La animación de destrucción queda fuera de este catálogo de imágenes.

## 5. Runas para los agentes

Todas: **3D + icono**. Un cuerpo pétreo común puede reutilizarse, pero cada runa tendrá relieve y silueta de inserto distinguibles. Las habilidades indicadas son temas propuestos, pendientes del otro trabajo de diseño/código.

| ID | Runa | Motivo visual | Tema de habilidad | Tanda |
|---|---|---|---|---|
| rune_precision | Precisión | Rombo con tres marcas convergentes | Disparo preciso | Inicial |
| rune_boost | Impulso | Cuña con dos trazos ascendentes | Impulso de movimiento | Inicial |
| rune_healing | Sanación | Semilla con dos hojas en círculo abierto | Curación | Inicial |
| rune_shield | Égida | Hexágono con placa central elevada | Protección | Ampliación |
| rune_pulse | Pulso | Disco con tres anillos escalonados | Onda de impacto | Ampliación |
| rune_arcane | Descarga arcana | Rombo quebrado con relieve de rayo | Proyectil arcano | Ampliación |
| rune_link | Vínculo | Dos rombos unidos por un puente sólido | Apoyo entre aliados | Ampliación |
| rune_ascension | Ascensión | Piedra alargada con tres peldaños | Elevación | Ampliación |
| rune_phase | Fase | Dos semicírculos desplazados | Desplazamiento de fase | Ampliación |
| rune_harvest | Recolección | Piedra pentagonal con hoja y diente de engranaje | Ayuda de recolección | Ampliación |

Preparar además el **icono 2D de ranura vacía** y el **icono de habilidad nativa** con marcos diferentes. Así se distingue visualmente la habilidad propia del agente de las tres añadidas.

## 6. Materiales del inventario y componentes fabricados

Los recursos del escenario no sustituyen automáticamente su imagen de inventario: un árbol y un haz de madera son assets diferentes. Estas son representaciones portátiles propuestas.

| ID | Elemento | Descripción para la imagen | Entrega | Tanda |
|---|---|---|---|---|
| item_wood | Haz de madera | Tres tramos cortos de madera atados | 3D + icono | Inicial |
| item_stone | Piedra en bruto | Roca pequeña facetada de base estable | 3D + icono | Inicial |
| item_fruit | Fruto de Pandora | Fruto individual con forma y hoja reconocibles | 3D + icono | Inicial |
| item_ingot | Lingote de aleación recuperada | Bloque trapezoidal con sello geométrico sin letras | 3D + icono | Inicial |
| item_plank | Tabla preparada | Tabla corta de madera con extremos rectos | 3D + icono | Ampliación |
| item_handle | Mango universal | Empuñadura robusta con terminal de acoplamiento | 3D + icono | Inicial |
| item_power_cell | Celda de energía ensamblada | Cartucho cerrado con ventana central; distinto del núcleo recuperado | 3D + icono | Inicial |
| item_binding | Abrazadera de montaje | Banda metálica gruesa con cierre rectangular | 3D + icono | Ampliación |
| item_memory_shard | Fragmento de memoria | Reutilizar Memory_Shard_anim.glb; preparar su icono | Reutilizar + icono | Inicial |

## 7. Banco de trabajo y almacenamiento

| ID | Elemento | Descripción para la imagen | Entrega | Tanda |
|---|---|---|---|---|
| station_workbench | Banco de trabajo | Mesa de madera y aleación con mordaza lateral, zona central despejada y tres engastes rúnicos | 3D + icono | Inicial |
| station_parts_tray | Bandeja de componentes | Bandeja gruesa con seis compartimentos vacíos; sin modelar piezas dentro | 3D + icono | Ampliación |
| storage_chest | Cofre de componentes | Arcón rectangular con cierres mecánicos e inserto rúnico | 3D + icono | Ampliación |
| inventory_ui | Familia de inventario y crafting | Mochila, materiales, piezas, runas, agentes, herramientas, armas, fabricar y ordenar | 2D | Inicial |

El cofre y la bandeja son propuestas visuales de ampliación. La existencia del inventario no obliga a fabricar una mochila 3D ni a añadir almacenamiento físico al juego.

## 8. Herramientas

| ID | Elemento | Descripción para la imagen | Entrega | Tanda |
|---|---|---|---|---|
| tool_axe_base | Hacha básica | Revisar Axe.glb y PP_Axe.glb y elegir el modelo vigente | Reutilizar + icono | Inicial |
| tool_pickaxe_base | Pico básico | Reutilizar Pickaxe.glb | Reutilizar + icono | Inicial |
| tool_salvage | Desmontador | Herramienta corta con cabeza de pinza y cuña; silueta industrial robusta | 3D + icono | Inicial |
| tool_hammer | Martillo de ensamblaje | Cabeza rectangular asimétrica con cara plana y punta roma | 3D + icono | Inicial |
| tool_axe_runic | Hacha rúnica | Cabeza ancha con canal de cristal protegido y mango reforzado | 3D + icono | Ampliación |
| tool_pickaxe_resonant | Pico resonante | Dos puntas gruesas, contrapeso y núcleo central visible | 3D + icono | Ampliación |
| tool_drill | Taladro de resonancia | Cuerpo de dos empuñaduras con broca corta y gruesa | 3D + icono | Ampliación |

La cámara y el capturador ya están en sus apartados: no duplicar su producción aquí.

## 9. Armas

| ID | Elemento | Descripción para la imagen | Entrega | Tanda |
|---|---|---|---|---|
| weapon_sword_base | Espada básica | Revisar Sword.glb y PP_Sword.glb y elegir el modelo vigente | Reutilizar + icono | Inicial |
| weapon_spear | Lanza de resonancia | Asta con cabeza romboidal de cristal protegida por dos aletas | 3D + icono | Inicial |
| weapon_pulse | Proyector de pulso | Arma compacta con cámara circular frontal y empuñadura; sin copiar la forma del capturador | 3D + icono | Inicial |
| weapon_staff | Bastón arcano | Vara gruesa coronada por un aro sólido con cristal central | 3D + icono | Ampliación |
| weapon_blade | Espada de aleación rúnica | Hoja facetada con inserto longitudinal y guarda geométrica | 3D + icono | Ampliación |
| weapon_hammer | Martillo de impacto | Arma a dos manos, cabeza grande con placas y condensador posterior | 3D + icono | Ampliación |
| weapon_shield | Escudo de égida | Escudo de antebrazo hexagonal, centro convexo y tres placas periféricas | 3D + icono | Ampliación |

## 10. Primera tanda propuesta

**29 objetos nuevos para imagen y posterior modelado:** cámara, terminal fotográfico, capturador, receptáculo, soporte de tres runas; siete piezas comunes (aleación, carcasa, circuito, núcleo, articulación, bobina y lente); tres piezas distintivas de agentes seleccionados; tres runas (Precisión, Impulso, Sanación); seis materiales/componentes (madera, piedra, fruto, lingote, mango y celda); banco de trabajo; desmontador y martillo de ensamblaje; lanza y proyector de pulso.

Los iconos 2D y los modelos existentes no se cuentan como modelos nuevos. Las piezas distintivas pueden seleccionarse inicialmente de Aqua_Sigil_Wisp, Ember_Golem_Orb y Mosslit_Sentinel para cubrir tres identidades diferentes.

## 11. Ficha que acompañará cada imagen

Conservar el ID de la tabla como nombre base. Para cada objeto nuevo: una imagen individual en tres cuartos, objeto completo, fondo neutro, sin manos, sin letras ni interfaz; referencias frontal y lateral coherentes si la forma lo necesita. No enviar una lámina de varios objetos a Meshy como si fuera uno solo.

Para herramientas y armas: empuñadura visible y sin efectos que oculten la forma. Para piezas: fracturas gruesas y silueta clara. Para runas: símbolo en relieve visible, sin depender del brillo. Para estaciones: superficie de trabajo libre. Para agentes existentes: usar capturas de sus modelos como referencia, no rediseñar su cuerpo al crear la pieza recuperable.

Estado de todas las entradas nuevas: **pendiente de imagen**. No se han generado imágenes ni modelos con este catálogo.
