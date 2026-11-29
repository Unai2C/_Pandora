> **Actualizacion 18-11-2026:** el [alcance V1 vigente](v1-scope-delivery.md) sustituye las reglas y compromisos de entrega incompatibles de este antecedente. Tres especies capturables, tres runas recibidas, cuatro recetas de equipo, trabajo conectado; tres roles Zeno y un jefe. Intervalo 3 min, proteccion 3 min, aviso incluido 20 s; entrada libre y sin cinematica obligatoria. No implementar las cifras antiguas ni exigir materiales aplazados.

# V1 · Brazalete, cámara y biblioteca, compañeros, inventario y crafting

Decisiones del dueño del 11 de noviembre de 2026. Lo marcado **[decidido]** viene de él; lo marcado **[propuesto]** son valores
míos para validar en playtests. Este documento complementa [v1-hordas-y-recursos.md](v1-hordas-y-recursos.md). El catálogo
de armas y objetos lo prepara otro agente: aquí solo se define cómo encaja, no su contenido.

**Sustituye, para esta V1:** las runas de personaje de `economy-and-items.md` (tres casillas del jugador) y el "robot
compañero" de `class-paths-proposal.md`. Esos archivos no se han modificado.

## El bucle

Fotografiar → conocer al agente → elegir entre hackearlo (compañero) o destruirlo (piezas) → piezas al inventario → craftear
en el banco (armas, herramientas, runas) → mejorar al compañero y salir a por el siguiente. Los compañeros que no usas
trabajan en el pueblo.

## 1. El brazalete

**[decidido]** Todos los avatares llevan un brazalete tipo smartwatch con el que "hacen cosas". Capturar un agente es un
hackeo hecho con él, sin ningún objeto especial.

**[propuesto]** El brazalete es también el menú de las nuevas funciones: hackear, gestionar compañeros y ver la biblioteca y
los logros. Pandora lo entrega durante el tutorial. La cámara no es parte del brazalete: se equipa como una herramienta.

## 2. Cámara y biblioteca común

**[decidido]**
- Se equipa la cámara y se hace clic en un objeto fotografiable. No se guarda ninguna imagen.
- Si ese objeto tiene "foto", su entrada queda **completada** en la biblioteca, se asigna el **logro** y se reproduce una
  animación en el momento.

**[propuesto]**
- **Entrada compartida y logro personal:** la entrada de la biblioteca se completa para todo el pueblo, con el nombre de quien
  la descubrió, y cada jugador gana además su propio logro la primera vez que fotografía cada sujeto. Así los que llegan
  tarde también tienen algo que hacer.
- **Sujetos:** agentes, aliens, recursos raros, jefes, criaturas y lugares. Cada alien o jefe nuevo es una entrada nueva.
- **Recompensas:** la primera foto de un agente revela su nivel y debilidad a todos; completar páginas desbloquea recetas del
  banco, zonas o bonus del pueblo.
- **Interfaz:** la cámara ocupa un cuarto hueco en la barra de herramientas (en móvil hay que reajustar el ancho), y mientras
  está equipada el clic fotografía en lugar de atacar o recolectar.
- **Técnica:** los sujetos necesitan colisión de puntero; los efectos ambientales de hoy (pájaros, mariposas) no la tienen.

## 3. Captura de agentes (hackeo)

**[decidido]** Con el brazalete, sin objetos. Destruir a un agente sigue siendo posible: da piezas.

**[propuesto]** Como no hay coste en objetos, el equilibrio viene del propio hackeo:
- Se mantiene unos 4 s a corta distancia (unos 8 m) y se interrumpe si recibes daño o te alejas.
- No se puede hackear a un agente de nivel mayor que el tuyo más 2.
- Si falla, el agente se alerta. Tras un intento, el brazalete espera unos 30 s.
- Si funciona, el agente del mundo queda "apagado" unos segundos y reaparece (como cuando lo destruyes), y tú recibes una copia
  como compañero.
- **[decidido] Una sola copia por especie y jugador.** Con los 17 agentes actuales, la colección máxima de un jugador es de 17
  compañeros. Si ya tienes esa especie, el brazalete lo indica y no inicia el hackeo; ese agente se puede seguir destruyendo
  para conseguir piezas. Cada jugador captura su propia copia: que otro jugador ya tenga la especie no la bloquea.
- **[propuesto]** Como no hay duplicados, el compañero sube de nivel con el uso (combate y trabajo) en lugar de fundir copias.

## 4. Compañeros

**[decidido]**
- **Las runas solo las llevan los agentes**: cada compañero lleva hasta **3 runas**, cada una con una habilidad, más una
  **habilidad nativa** propia de su especie. Máximo cuatro habilidades.
- **Uno activo a la vez**, que te acompaña. Puedes tener **varios** en total y poner el resto a **trabajar en tareas del pueblo**.
- Al ser destruidos, los agentes se descomponen en piezas para craftear.
- **La habilidad nativa de cada compañero es concreta y pasiva:** la hace sola, sin que el jugador la active. Las tres runas
  añaden el resto de sus habilidades.

**[propuesto] Una sola pasiva, dos usos.** Cada especie tiene una única pasiva y la usa de dos maneras, así hay una sola
entrada de datos por especie:
- **Acompañándote:** efecto continuo y pequeño sobre ti (y sobre los aliados cercanos si es de apoyo).
- **Trabajando en el pueblo:** la misma habilidad se convierte en producción o defensa. Esto responde a qué producen los
  compañeros en sus puestos.

Las pasivas deben ser modestas (en torno a un 10 % o menos de efecto) para que ningún compañero resuelva el juego por sí solo.

**[decidido como base] Pasivas por especie** (según el tema de cada agente; el dueño lo acepta como punto de partida y se
ajustará en pruebas):

| Agente | Acompañándote | Trabajando en el pueblo |
|---|---|---|
| Mosslit_Sentinel | Regenera vida despacio | Produce fruta |
| Aqua_Sigil_Wisp | Regenera aura | Cura al árbol en las hordas |
| Ember_Golem_Orb | Algo más de daño | Refuerza las defensas del árbol |
| Rose_Quartz_Arcana | Probabilidad de piedra extra | Produce piedra |
| Celestial_Orbweaver | Atrae el botín cercano | Produce madera |
| Celestial_Prism_Orb | Marca los recursos raros cercanos | Explora y revela nodos raros |
| Celestial_Resonance_B | Algo más de XP | Acelera a los compañeros vecinos |
| Void_Sentinel | Reduce el daño recibido | Absorbe daño al árbol en hordas |
| Aegis_Core | Escudo breve tras recibir un golpe | Defiende el árbol |
| Aegis_Drone | Recoge recursos pequeños cercanos | Produce un poco de todo |
| Arcane_Data_Core | Avisa de sujetos sin fotografiar | Acelera el desbloqueo de recetas |
| Aureate_Sentinel | Más fragmentos al derrotar agentes | Produce fragmentos |
| Smiling_Skybot | Más velocidad de movimiento | Reparte las tareas más rápido |
| Aethercore_Sentinel | Algo más de vida máxima | Mejora la reserva del almacén |
| Orbital_Cipher | Acorta la espera del brazalete | Acelera el hackeo de otros agentes |
| Pulse_Sentinel | Pulso suave de daño en área | Avisa de la próxima horda |
| Triad_Sentinel | Probabilidad de recoger una unidad extra | Acelera el crafting en el banco |

**[propuesto] Trabajo en el pueblo**
- Puestos: recolectar (madera, piedra, fruta), defender el árbol durante las hordas y ayudar en el banco de trabajo.
  La cantidad de puestos aumenta con el nivel del pueblo.
- La producción se calcula en el servidor con marcas de tiempo (sin simular nada), con un tope de almacén, de modo que
  también funciona con el jugador desconectado. Rinde según la habilidad nativa, las runas y el nivel del compañero.
- Para que no sustituya al jugador, un compañero trabajando rinde una fracción de lo que recoge un jugador activo
  (unos 20–30 %).
- La producción va a un almacén personal en el pueblo y hay que recogerla.
- Los trabajadores se ven en el pueblo solo cerca y con un tope de visibles.
- Los que defienden el árbol cuentan en la integridad durante las hordas.

## 5. Inventario, piezas y banco de trabajo

**[decidido]** Se introduce un inventario con muchos objetos diferentes, un banco de trabajo para craftear y nuevas armas y
herramientas.

**[propuesto]**
- Madera, piedra, fruta y fragmentos siguen siendo contadores aparte, para que la entrega al pueblo no cambie. Lo nuevo
  (piezas, runas, objetos, armas) va a un inventario con casillas y apilado.
- Cada agente da piezas según su especie. **[decidido] La rareza de las piezas depende del nivel del pueblo**, no del nivel
  del agente (que sigue a los jugadores conectados y habría dejado las piezas épicas fuera de alcance): común hasta el nivel
  9, rara desde el 10, épica desde el 35 y legendaria desde el 75. Los aliens de las hordas usan la misma regla. Así una receta
  desbloqueada en el nivel N siempre puede conseguir las piezas que pide. El catálogo (`design/catalog/pieces.json`) y su
  validador (`scripts/build-catalog.cjs`) lo hacen cumplir.
- Banco único y visible junto al árbol, con recetas que se desbloquean con la biblioteca.
- **Contrato con el catálogo del otro agente:** cada objeto con identificador, categoría, apilado, rareza y origen, y cada
  receta con entradas, resultado y estación, en un archivo bajo `src/shared/` que el juego lea. Pendiente de acordar el formato.

## 6. Técnica y rendimiento

- **Triángulos:** hoy unos 837.000 de 1.000.000. Los agentes pesan unos 10.000 cada uno, así que los compañeros necesitan una
  versión ligera (menos de 3.000) y un tope de unos 6 visibles ajenos.
- **Servidor autoritativo:** inventario, compañeros, hackeos, trabajo y biblioteca, como el resto de la V0.
- **Datos:** perfil de cada jugador (inventario, compañeros) y biblioteca compartida en el almacenamiento, guardados de forma
  compacta.
- **Móvil:** inventario, compañeros y biblioteca con la misma UI fina que el resto.

## 7. Fases

1. Inventario, piezas, banco y las primeras armas y herramientas del catálogo.
2. Cámara y biblioteca.
3. Brazalete, hackeo y compañeros (con runas crafteables).
4. Trabajo en el pueblo y, después, las hordas y jefes.

## 8. Pendiente

- ~~¿Una copia por especie o duplicados?~~ Resuelto: una sola copia por especie y jugador.
- Cómo sube de nivel un compañero y hasta dónde (propuesto: con el uso, con un máximo ligado al nivel del jugador).
- ~~¿Qué producen los compañeros en el trabajo?~~ Su pasiva (tabla por especie arriba, aceptada como base). Falta fijar la fracción de rendimiento.
- Formato del catálogo del otro agente.
- Qué pasa con las runas de atributo que ya describía `economy-and-items.md`: ¿desaparecen o pasan a los agentes?
