> **Actualizacion 18-11-2026:** el [alcance V1 vigente](v1-scope-delivery.md) sustituye las reglas y compromisos de entrega incompatibles de este antecedente. Tres especies capturables, tres runas recibidas, cuatro recetas de equipo, trabajo conectado; tres roles Zeno y un jefe. Intervalo 3 min, proteccion 3 min, aviso incluido 20 s; entrada libre y sin cinematica obligatoria. No implementar las cifras antiguas ni exigir materiales aplazados.

# V1 · Recursos por nivel, hordas alienígenas y jefes

Origen: playtest del 3 de noviembre de 2026 (V0 validado). Objetivo de la V1: atacar la repetitividad, la rejugabilidad y
la sensación de progreso por niveles. Las cifras son puntos de partida para ajustar en los playtests. El nombre de la raza
alienígena está por decidir (provisional: "Vórax").

## 1. Recursos según el nivel del pueblo

Madera, piedra y fruta siguen siendo la base. Cada tramo añade recursos nuevos y cada nivel pide una combinación concreta
("Nivel 23: 30 madera, 10 cuarzo, 5 bayas de éter"), siempre con un recurso nuevo y uno viejo.

| Tramo | Recurso nuevo | Herramienta | Dónde aparece | Para qué sirve |
|---|---|---|---|---|
| 1–9 | Madera, piedra, fruta | Hacha, pico, mano | Todo el mapa | Pedidos básicos |
| 10–19 | Resina luminosa | Hacha, árboles grandes | Bosque | Pedidos y antorchas defensivas |
| 10–19 | Cuarzo azul | Pico, rocas con vetas | Junto al lago | Pedidos y muros |
| 20–34 | Bayas de éter | Mano, de noche o tras una horda | Prado | Curar el árbol |
| 20–34 | Hierro estelar | Pico, restos de meteorito | Cráteres de hordas | Torres defensivas |
| 35–49 | Madera antigua | Hacha, 2 jugadores a la vez | Árboles gigantes, pocos | Pedidos de nivel alto |
| 35–49 | Fragmento de núcleo alienígena | Botín de las hordas | Lo sueltan los aliens | Mejorar torres |
| 50–74 | Semillas de Pangea | Botín de jefe | Jefes | Hitos del árbol (cada 5 niveles) |
| 75–100 | Cristal del Primer Árbol | Pico, zona nueva | Zona que se desbloquea | Últimos niveles |

Complejidad gradual: pedidos rotativos, escasez (pocos nodos y reaparición lenta, para repartirse el mapa) y nodos grandes que
piden más golpes pero dan más.

## 2. Nuevos enemigos (no alienígenas)

- **Agente élite:** mismo modelo, más grande y con aura roja; golpea más fuerte y suelta más fragmentos.
- **Guardián de recurso:** vigila un nodo raro y hay que derrotarlo para recolectarlo.
- **Agente corrompido por los aliens:** aparece tras una horda perdida; puente narrativo entre las dos amenazas.

## 3. Hordas alienígenas

Los aliens vienen del vacío atraídos por la energía del árbol central. Van a por el árbol, no a por los jugadores.

### Ritmo y tamaño
- Una horda **cada 5 minutos**, corta (60–90 s), con aviso de 20 s (cielo, alarma, Pandora, portales en los bordes).
- El reloj se para si no hay ningún jugador con el tutorial terminado en la escena.
- Tamaño según jugadores con el tutorial terminado:

| Jugadores | Aliens por horda | Portales |
|---|---|---|
| 1 (horda reducida) | 3 | 1 |
| 2 | 5 | 2 |
| 3–4 | 8 | 2 |
| 5–7 | 10 | 3 |
| 8 o más | 12 (tope por rendimiento) | 3–4 |

- El tipo de alien depende del nivel del pueblo; el número de jugadores solo cambia la cantidad.
- Con un jugador solo, los aliens hacen menos daño al árbol, de modo que un jugador atento pueda defenderlo.

### Unidades por tramo de dificultad

| Unidad | Desde tramo | Comportamiento |
|---|---|---|
| Larva | I | Rápida y débil, va en grupo al árbol |
| Zángano | I | Vuela bajo y ataca al jugador más cercano |
| Escupidor | II | Ataca el árbol a distancia |
| Acorazado | II | Lento y tanque, frontal blindado |
| Portaescudos | III | Protege a los aliens cercanos |
| Zapador | III | Corre al árbol y explota |
| Sembrador | IV | Planta huevos que se vuelven larvas |

| Tramo | Niveles del pueblo | Composición |
|---|---|---|
| I · Exploradores | 5–14 | Larvas y zánganos |
| II · Asalto | 15–29 | + escupidores y acorazados |
| III · Invasión | 30–49 | + portaescudos y zapadores |
| IV · Plaga | 50–74 | + sembradores, dos frentes |
| V · Colmena | 75–100 | Todo a la vez, portales que se mueven |

### El árbol pierde nivel (reglas cerradas)
1. Durante la horda el árbol tiene una barra de integridad visible para todos. Cada alien que llega al árbol la baja
   mientras siga vivo.
2. Cuando la barra se vacía, **el pueblo pierde 1 nivel** y la barra se rellena a la mitad.
3. **Tope: 2 niveles por horda.** El nivel mínimo es 1 y nunca baja de ahí.
4. **El árbol no cambia de forma al bajar de nivel**: solo se actualiza el contador y suena un aviso corto
   ("¡El árbol pierde fuerza!"). Sin cámara ni bloqueo de controles.
5. **Cinemática de reset:** se lanza cuando la horda ha bajado 2 niveles o cuando el pueblo llega al nivel 1 durante la
   horda. Es la transformación del árbol (7 s) hacia abajo, de la forma anterior a la del nivel final. Tras ella, la horda
   se da por terminada y los aliens restantes desaparecen. Solo entonces el árbol cambia de forma.
6. Si la horda baja 1 nivel o ninguno, no hay cinemática y el árbol sigue como estaba.
7. **Qué se pierde:** solo el pueblo (nivel y stock del nivel en curso). **Los jugadores conservan todo:** XP, herramientas
   y recursos que llevan encima.
8. **Protección tras el reset:** el reloj de la siguiente horda empieza de cero, con un mínimo de 2 minutos antes del aviso.

### Victoria
Se gana eliminando la horda antes de que la barra del árbol llegue a 0. Recompensa: fragmentos de núcleo alienígena, botín
en el suelo para todos, XP extra y una línea en el feed de la comunidad.

## 4. Jefes (solo con 2 o más jugadores)

Cada sexta horda (cada 30 minutos) y a partir del tramo IV el jefe puede salir en cualquier horda. **Solo baja del portal si
hay al menos 2 jugadores en la zona de pelea**; si no, esa horda es normal y se avisa: "Se necesitan 2 exploradores para
enfrentar a…". La mecánica de cada jefe obliga a cooperar:

| Jefe | Tramo | Mecánica cooperativa |
|---|---|---|
| Madre Larva | I–II | Dos sacos de huevos a los lados; hay que romperlos casi a la vez |
| Coloso Acorazado | II–III | El escudo solo cae si uno lo distrae por delante y otro pega por la espalda |
| Tejedor del Vacío | III–IV | Ata a un jugador con un rayo; el compañero tiene que cortarlo |
| Reina Vórax | IV–V | Tres fases; en la última abre portales que se cierran entre varios mientras alguien defiende el árbol |

Botín: semillas de Pangea y un cosmético o título visible para los demás.

## 5. Encaje técnico
- Todo autoritativo en el servidor (`src/server/pandoraServer.ts`), como los agentes actuales.
- Presupuesto de triángulos: hoy unos 837.000 de 1.000.000. Aliens de 2.000–3.000 triángulos, máximo 12 a la vez, variantes
  de color del mismo modelo; jefes de unos 15.000. Para ganar margen: reducir altares (63.000) y pájaros posados.
- Defensas (torres, muros, antorchas) con los recursos nuevos, como segundo uso además de entregarlos al árbol.

## 6. Pendiente
- Nombre de la raza alienígena.
- Prototipo de la horda básica (tramo I, sin jefes) para probar el ritmo de 5 minutos.
- Criterios de éxito medibles por fase para el siguiente playtest (por ejemplo, "en 20 minutos, al menos la mitad de los
  recursos especiales se consiguen entre varios").

## Revisión del propietario — 16 de noviembre de 2026: enemigos sin insectos

**[decidido]** Las hordas y sus enemigos no deben tener temática de larvas o insectos. Quedan descartadas como dirección visual las larvas y variantes insectoides. Las unidades y jefes anteriores con esa identidad (incluidos Madre Larva, huevos y temática de colmena/reina insectoide) quedan como antecedentes sustituidos, no como contenido de V1 aprobado.

Se conserva el diseño de defensa de Novaterra; esta revisión no cambia por sí sola la frecuencia, cantidades, reglas de daño o pérdida de nivel. La nueva identidad de los enemigos, sus unidades y jefes queda abierta para conversación. No se interpreta que deban ser humanoides, robots ni una raza concreta.

## Dirección Zeno — 16 de noviembre de 2026

**[decidido por el propietario]** La raza enemiga se llama Zeno. Las referencias aportadas muestran alienígenas verdes humanoides con armadura tecnológica. Tienen armas y máquinas propias, variantes de su especie más grandes y fuertes, y variantes animales: pantera, perro guardián y volador. Se mantiene la exclusión de larvas e insectos. Esta dirección sustituye los nombres y diseños insectoides anteriores; roles, cantidades y balance no quedan aprobados por las imágenes.

Referencias: dos imágenes adjuntas del propietario en esta conversación, humanoide con armadura azul gris y humanoide con armadura púrpura acompañado de dron; ojos oscuros, piel verde, formas redondeadas y módulos rojos circulares. Las nuevas imágenes son propuestas visuales pendientes de elección, no modelos listos para el juego.
