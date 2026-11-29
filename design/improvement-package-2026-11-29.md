# Paquete de mejoras — 2026-11-29

Cinemáticas, música de batalla y herramientas de prueba. Compilación (`npm run build`) sin errores; 215 de 217 tests pasan. Los 2 que fallan ya fallaban antes de estos cambios (ver «Pendiente»). Nada se ha probado aún en el cliente de Decentraland: la validación es por tests con terreno, layout y pájaros reales sobre un ECS simulado.

## Aplicado

### Sistema de cinemáticas por keyframes (reutilizable)
- Nuevo `src/cinematicDirector.ts`. Cada keyframe fija tiempo, posición de cámara, punto de enfoque o rotación, interpolación (`linear`, `in`, `out`, `inOut`), corte con fundido a negro y evento opcional. Posiciones y focos pueden ser funciones: siguen a un sujeto en movimiento hasta su tiempo y luego se congelan.
- Trayectoria con spline de Hermite consciente del tiempo (la velocidad se conserva entre keys). Giro amortiguado, limitado a 180°/s y a 75° de inclinación, para evitar latigazos y vuelcos mirando hacia abajo.
- La cámara no baja del terreno (el suelo cercano se trata como rampa), rodea troncos lateralmente, pasa por debajo de las copas o por encima, y se mantiene dentro de los límites de la escena.
- Durante la reproducción: controles bloqueados, HUD oculto, bandas negras con título y subtítulo, botón SKIP (o E). Solo una cinemática a la vez (comparte `cinematicLock` con el tutorial y el árbol). Al terminar o con Skip: fundido, cámara y controles restaurados. Con Reset o muerte: devuelve la cámara al instante sin quitar el bloqueo de la intro o de la pantalla de muerte. Nunca mueve el avatar; todo es local, no afecta a otros jugadores.
- Parámetros generales en `DIRECTOR`. Overlay en `src/cinematicUI.tsx`.
- Limitación del SDK: `VirtualCamera` no tiene campo de visión (solo transición y `lookAtEntity`). Todos los efectos son desplazamiento real de cámara.

### Cinemáticas de demostración (fuera de la progresión, solo TEST MODE)
- `src/demoCinematics.ts`, con todos los parámetros en `DEMO_CINEMATICS`.
- **BIRDS CINEMATIC (7 s):** usa un pájaro real de las rocas (uno en vuelo o uno posado, que despega). Acercamiento (con fundido si está lejos o fuera de vista), seguimiento de lado a detrás, ascenso girando hacia el árbol y panorámica alta de Novaterra.
- **PLAYER ZOOM OUT (8 s):** rodea al avatar por el lado despejado hasta un plano 3/4 frontal a 2,6 m y hace un dolly out con órbita de 55° hasta unos 56 m de distancia y 40 m de altura. Elige ángulo según obstáculos y espacio; cerca de los bordes se aleja menos.
- `ambientLife.ts` expone los pájaros (`getAmbientBirds`); `birdLoop.ts` añade `birdLapLeft` y `launchBirdLoop`.

### Cinemática de llegada de la horda (gameplay normal)
- `src/hordeCinematic.ts`, parámetros en `HORDE_CINEMATIC`. Al aterrizar una horda: vuelo al portal, zoom in cuando sale el primer Zeno y plano sostenido hasta 0,9 s después del último (entre 4,5 y 10 s según el tamaño). La cámara queda a un lado del camino de los Zeno.
- Una vez por horda y solo en el aterrizaje (no al unirse a una ya en marcha). Solo para quien terminó el tutorial y no está entrenando, y nunca encima de otra cinemática. Los Zeno siguen quietos en el servidor hasta salir del todo, así que nadie es atacado durante la secuencia.

### END ZENO HORDE (TEST MODE)
- Nuevo mensaje `testEndHordeRequest` y su handler en el servidor. Con horda activa: elimina todos los Zeno, también los que aún salen del portal, y termina con `endHorde` (el mismo cierre de una victoria). Muestra el banner de resultado sin dar recompensas. En fase de aviso: cancela la horda y reinicia el intervalo. Sin horda: solo un mensaje, sin cambios.

### Música
- **Batalla:** «Zeno at the Gates (Heavy Mix)» (76,8 s, en bucle) suena mientras la horda está activa, con fundido cruzado de 1,5 s. La playlist sigue avanzando en silencio y vuelve donde iba. `HORDE_TRACK` en `musicTracks.ts`, volumen `HORDE_VOLUME` (0,5) en `audio.ts`, disparo desde `zenoEnemy.ts`.
- **Botón MUSIC · ON / OFF:** en el panel de TEST MODE y en la pantalla de inicio. Silencia playlist, celebración del árbol y música de batalla con un fundido. No silencia los efectos ni la narración. El estado se mantiene durante la sesión (no se guarda entre sesiones).

### Interfaz
- Panel de TEST MODE: los botones pasan a un helper común. Nuevos botones: END ZENO HORDE, BIRDS CINEMATIC, PLAYER ZOOM OUT y MUSIC. El feed de la comunidad baja para dejar sitio.
- Pantalla de inicio: tercer botón (MUSIC). En móvil el logo es algo más pequeño para que los tres botones queden por encima de los controles táctiles.

## Archivos
- Nuevos: `src/cinematicDirector.ts`, `src/cinematicUI.tsx`, `src/demoCinematics.ts`, `src/hordeCinematic.ts`, `tests/demo-cinematics.test.cjs`, `assets/sounds/Zeno at the Gates (Heavy Mix) (1).mp3`.
- Modificados: `src/ui.tsx`, `src/startMenu.tsx`, `src/audio.ts`, `src/shared/musicTracks.ts`, `src/zenoEnemy.ts`, `src/ambientLife.ts`, `src/birdLoop.ts`, `src/gameState.ts`, `src/index.ts`, `src/server/pandoraServer.ts`, `src/shared/pandoraMessages.ts`, `tests/audio.test.cjs`, `tests/gameplay-rules.test.cjs`, `tests/start-menu.test.cjs`.
- `package.json`, `scene.json` y `assets/scene/main.composite` aparecen modificados, pero solo cambia el fin de línea (LF/CRLF), no el contenido. Se pueden dejar fuera del commit.

## Tests añadidos
- Cinemáticas: duración, sin saltos de posición ni de giro, siempre sobre el suelo, plano cercano y alejamiento desde seis posiciones, seguimiento del pájaro, exclusión mutua, repeticiones, Skip, Reset y muerte.
- Llegada de la horda: encuadre del portal para 3, 5 y 10 Zeno; una sola vez; no en tutorial; no encima de otra cinemática; no al unirse tarde.
- Servidor: END ZENO HORDE sin horda, en aviso y activa con Zeno pendientes, sin recompensas y sin resultado duplicado.
- Audio: botón de música, bucle de batalla con fundido y vuelta a la playlist. Pantalla de inicio: tres botones dentro de pantalla y el conmutador de música.

## Pendiente / decisiones
- Probar en el cliente de Decentraland la calidad visual de las tres cinemáticas y el volumen de la música de batalla.
- E salta las cinemáticas; quien pulse E para usar herramientas al llegar la horda puede saltarla sin querer. Valorar dejarla solo con el botón SKIP.
- Decidir si la música de batalla debe empezar ya con el aviso del portal (20 s antes) en lugar de en el aterrizaje.
- Tests que ya fallaban: `src/shared/catalog.ts` no está regenerado desde su JSON, y el test que exige `TEST_TOOLS = false` en la escena publicada falla porque el modo de pruebas está activo. Antes de publicar, desactivar `TEST_TOOLS`.
- No hay colisiones de edificios disponibles para la cámara: se evitan terreno, árboles, rocas y arbustos. Las panorámicas van por encima de todo.
