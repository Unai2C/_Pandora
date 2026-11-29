# Pangea Agents — Borrador de alcance V1

Fecha: 16 de noviembre de 2026. Estado: propuesta de alcance, pendiente de revisión del propietario. No autoriza cambios de código ni recorta decisiones anteriores por sí sola.

## 1. Qué debe ser V1

**[agent-decided] Recomendación:** primera versión pública jugable, con el bucle distintivo completo y un primer capítulo de contenido. Debe poder entenderse, jugarse y retomarse sin que el equipo explique sus sistemas. El criterio es la experiencia conectada, no disponer de todos los elementos del catálogo.

**[decidido por el propietario, 16-11-2026] El pueblo sigue subiendo de nivel en V1, sin corte por versión.** V2 introduciría más dinámicas o variantes de las existentes, nuevos objetos, zonas y agentes. La propuesta de corte en nivel 20 queda retirada. El alcance se define por sistemas y variedad de contenido.

## 2. Base que preservamos

Fuentes principales: `v1-companeros-camara-inventario.md`, `v1-hordas-y-recursos.md`, `current-gameplay.md` y `catalog/preguntas.md`. El GDD de octubre conserva antecedentes, pero sus reglas de monedas, runas de jugador y ciclo no deben imponerse a las revisiones posteriores.

- Pangea es el mundo; Novaterra, la base compartida; Pangea Agents, el título solicitado. Pandora permanece como nombre del proyecto.
- Exploración, recolección, combate y desarrollo compartido alrededor del árbol, con progreso personal persistente.
- Brazalete integrado para hackear, sin cápsulas ni objetos especiales de captura.
- Una copia por especie y jugador; un compañero activo; los demás pueden trabajar en Novaterra. Sentinel Core sigue siendo guía amistoso, fuera de captura y despiece.
- Cada compañero tiene una habilidad nativa pasiva y hasta tres runas; las runas se equipan en agentes.
- Destruir agentes proporciona piezas; inventario y banco conectan esas piezas con armas, herramientas y runas.
- La cámara registra descubrimientos y logros; no guarda fotografías reales.
- La defensa del árbol añade riesgo al progreso colectivo. Las reglas de pérdida de nivel descritas como cerradas se conservan.
- Se conserva el alcance previo de Bosque, Cuevas y Ruinas, accesibles desde el inicio; este borrador no exige ampliar el mapa.

## 3. Bucle que debe poder completarse

Explorar → fotografiar y conocer → elegir entre hackear un agente o destruirlo → conseguir piezas y recursos → fabricar → elegir compañero y runas → asignar otros agentes a tareas → contribuir a Novaterra → defender el árbol → acceder a nuevos recursos y opciones.

**[agent-decided] Condición de alcance:** ninguna función entra solo como menú o promesa. Una herramienta necesita una acción útil; una receta, ingredientes obtenibles; un compañero, un efecto perceptible; una horda, consecuencias y recuperación claras.

## 4. Contenido propuesto para cerrar V1

La progresión continua está decidida por el propietario. Las demás selecciones y cantidades de esta tabla siguen siendo **[agent-decided]**, pendientes de aprobación; acotan variedad, no niveles accesibles.

| Área | Entrega V1 propuesta | Límite |
|---|---|---|
| Inicio e historia | Llegada, tutorial retomable y presentación de Novaterra, agentes y árbol | Primer arco de descubrimiento; sin resolver la Singularidad ni producir una campaña completa |
| Mundo | Bosque, Cuevas y Ruinas existentes, con rutas y objetivos legibles | Sin biomas o islas adicionales |
| Progresión compartida | **[decidido]** El pueblo sigue subiendo de nivel | Sin corte en 20 ni máximo aprobado en 100; fórmula de continuación pendiente |
| Recursos | Selección inicial con obtención y usos completos | Sin exigir un recurso nuevo por nivel; continuación de pedidos pendiente |
| Inventario y banco | Apilado, capacidad visible, fabricación validada, avisos de faltantes y guardado | Sin comercio entre jugadores ni mercado |
| Equipo | Espada, hacha y pico existentes, cámara y una nueva arma fabricable | Pala, detector y otras herramientas solo entran si su actividad queda completa; tener modelo o receta no basta |
| Fotografía | Sujetos identificables, registro, feedback y logros; biblioteca conectada con recetas | Sin capturas de pantalla, subida de fotos ni galería de imágenes reales |
| Captura y colección | Hackeo, límite de copia, elección de compañero y persistencia | Colección de 17 especies como objetivo heredado; no introducir especies nuevas |
| Compañeros | Seguimiento, pasiva nativa funcional y gestión de activo/trabajador | Las 17 pasivas requieren revisión de dependencias; no declarar terminada una especie con efectos ficticios |
| Runas | Tres huecos y una selección inicial de seis: ofensiva, defensa, curación, movimiento, recolección y detección | Elegir seis del catálogo; sin obligación de implementar las once de golpe |
| Trabajo | Recolección y defensa, con asignación, rendimiento, límite y recogida visibles | La producción desconectado sigue siendo propuesta previa; resolverla antes de prometerla. Banco avanzado y automatizaciones complejas después |
| Hordas | Primeros dos tramos: larva, zángano, escupidor y acorazado; aviso, integridad, recompensa y pérdida/recuperación | Cadencia de cinco minutos y cantidades son balance pendiente, no requisito de diversión demostrado |
| Jefe | Madre Larva y su interacción cooperativa | Solo con dos o más jugadores; partida individual puede avanzar sin derrotarla |
| Defensas | Una defensa sencilla con colocación acotada y reglas claras | Elegir torre, muro o antorcha; sin sistema libre de construcción |
| Interfaz | Inventario, banco, biblioteca, brazalete y compañeros coherentes con el HUD | Texto visible en inglés; sin nueva interfaz para cada subfunción |

### Riesgo principal del recorte

Conservar 17 especies y sus pasivas sigue siendo una entrega considerable. **[agent-decided]** Implementar primero tres especies representativas para cerrar el sistema, después integrar las restantes con el mismo contrato. Esa tanda es una etapa interna, no una reducción aprobada de la colección pública. Si alguna pasiva depende de un sistema aplazado, hay que acordar su adaptación o aplazar esa especie explícitamente.

## 5. Nivel de acabado exigible

**[agent-decided] Criterios propuestos para declarar V1 lista:**

- Un jugador nuevo completa el tutorial y el primer recorrido de fotografiar, hackear/destruir, fabricar, equipar y contribuir sin intervención del equipo.
- Un jugador solo tiene progreso útil; hordas y requisitos no lo bloquean por depender de un jefe cooperativo.
- Dos jugadores comparten correctamente enemigos, recursos, biblioteca y estado de Novaterra. Entrada tardía y reconexión muestran el estado vigente.
- Inventario, compañeros, runas, recetas y progreso sobreviven a reconexión y reinicio previstos; sin duplicaciones o pérdidas por fabricar, cambiar equipo o recoger producción.
- Cada nivel entregado tiene recursos alcanzables y una combinación coherente de objetivos. Cada receta publicada puede fabricarse en condiciones normales de ese tramo.
- Perder niveles del pueblo conserva el progreso personal según las reglas cerradas; definir qué sucede con recetas, puestos y compañeros ya desbloqueados.
- Al caer el árbol o desconectarse participantes, la horda termina o continúa según reglas explícitas; sin estados bloqueados.
- Animaciones, iconos, efectos y audio permiten reconocer ataque, recolección, fotografía, hackeo, botín y defensa. Puede haber arte sencillo; no botones esenciales sin función.
- Interfaz comprobada en escritorio y móvil para las acciones incluidas. Rendimiento medido en la escena real con compañeros y horda simultáneos; fijar presupuesto y dispositivos antes de aceptar cifras.
- Sin errores conocidos que impidan terminar el recorrido, destruyan progreso o rompan sincronización. Balance y detalle visual pueden seguir evolucionando.

Estos criterios son objetivos de entrega. No se han ejecutado pruebas ni auditoría del runtime para este borrador. Las notas describen un V0 y un playtest del 3 de noviembre; el registro de experimento antiguo sigue sin veredicto, por lo que aquí no se declara validada la experiencia V1.

## 6. Posibles ampliaciones después de V1

**[decidido]** Una hipotética V2 amplía dinámicas o introduce variantes, objetos, zonas y agentes. No es necesaria para seguir subiendo de nivel. **[agent-decided]** La selección concreta de enemigos, recursos, jefes, defensas y recetas que se aplaza sigue pendiente; nada se aplaza automáticamente por superar el nivel 20.

No se introduce blockchain, comercio ni contenido recurrente para completar esta V1. No se requiere generar de nuevo el hacha o el pico existentes.

## 7. Contradicciones y decisiones que afectan la entrega

1. **Progresión continua:** retirada la propuesta de corte en 20. Los tramos 1–100 describen contenido, no un máximo aprobado. Falta definir pedidos, dificultad y recompensas tras el último desbloqueo, sin bloqueo ni reinicio automático por terminar V1. Esta aclaración no modifica por sí sola la pérdida de niveles en hordas.
2. **Rareza de piezas:** el documento de compañeros fija nivel del pueblo, pero `catalog/preguntas.md` aún describe nivel del agente. Para V1 debe prevalecer la regla cerrada más reciente; comprobar JSON, cargador y validador antes de implementar. Aquí no se han modificado.
3. **Fotografía:** el catálogo visual antiguo propone fotos reales y aparatos de captura, en conflicto con la cámara sin imágenes y el brazalete integrado posteriores. No producir esos elementos obsoletos para V1.
4. **Reparto de botín:** los fragmentos de memoria actuales se dan al rematador; el botín nuevo no tiene reparto cerrado. Definir por separado fragmentos, piezas y recompensa de horda, sin asumir que comparten regla.
5. **Biblioteca y recetas:** definir qué es compartido, qué es personal y cuáles son los desbloqueos. El catálogo usa niveles provisionales; no basta para prometer desbloqueos por fotografía.
6. **Runas y combate:** resolver activación, fuente de aura, acumulación y duplicados. La habilidad del jugador desactivada para playtest no equivale a una decisión sobre las runas de compañeros.
7. **Trabajo y pasivas:** resolver producción desconectado, rendimiento, puestos y efectos dependientes de funciones que aún no entren.
8. **Derrota y desbloqueos:** concretar acceso tras bajar nivel, integridad que queda al sobrevivir con una pérdida y recuperación entre hordas. La condición de victoria escrita no cubre con claridad una defensa que termina con un nivel perdido.
9. **Después del último desbloqueo:** definir cómo continúan pedidos y dificultad con el contenido disponible. No asumir un recurso, modelo o agente nuevo por cada nivel ni una fórmula numérica aprobada.
10. **Capacidad y esfuerzo:** calendario, dedicación del equipo y rendimiento actual no medidos aquí. Este documento define alcance recomendado, no una estimación de semanas o coste.

## 8. Orden de producción propuesto

**[agent-decided]**

1. Alinear reglas y catálogo; inventario, piezas, fabricación y persistencia.
2. Cámara/biblioteca, brazalete y tres compañeros completos con runas.
3. Trabajo y pasivas; integrar el resto de especies y el primer tramo de recursos.
4. Horda básica con victoria, pérdida y recuperación; después segundo tramo, una defensa y Madre Larva.
5. Cerrar progresión continua, incluida la continuación tras el último desbloqueo; presentación narrativa y revisión en escritorio/móvil y multijugador.

No desarrollar todo el catálogo antes de probar que estas piezas se conectan. Una compilación correcta no demuestra que el bucle se entienda ni que el ritmo sea agradable.

## 9. Foco al retomar

Decidido: el pueblo sigue subiendo de nivel; V2 ampliaría dinámicas y contenido. Pendiente: selección de contenido V1 y escalado tras el último desbloqueo. Las demás propuestas de la tabla no quedan aprobadas por esta aclaración. Siguiente paso sugerido: concretar entregables y dependencias sin fijar un nivel final.


## Revisión del propietario — 16 de noviembre de 2026: enemigos sin insectos

**[decidido]** Las hordas y sus enemigos no deben tener temática de larvas o insectos. Quedan descartadas como dirección visual las larvas y variantes insectoides. Las unidades y jefes anteriores con esa identidad (incluidos Madre Larva, huevos y temática de colmena/reina insectoide) quedan como antecedentes sustituidos, no como contenido de V1 aprobado.

Se conserva el diseño de defensa de Novaterra; esta revisión no cambia por sí sola la frecuencia, cantidades, reglas de daño o pérdida de nivel. La nueva identidad de los enemigos, sus unidades y jefes queda abierta para conversación. No se interpreta que deban ser humanoides, robots ni una raza concreta.

## Dirección Zeno — 16 de noviembre de 2026

**[decidido por el propietario]** La raza enemiga se llama Zeno. Las referencias aportadas muestran alienígenas verdes humanoides con armadura tecnológica. Tienen armas y máquinas propias, variantes de su especie más grandes y fuertes, y variantes animales: pantera, perro guardián y volador. Se mantiene la exclusión de larvas e insectos. Esta dirección sustituye los nombres y diseños insectoides anteriores; roles, cantidades y balance no quedan aprobados por las imágenes.

Referencias: dos imágenes adjuntas del propietario en esta conversación, humanoide con armadura azul gris y humanoide con armadura púrpura acompañado de dron; ojos oscuros, piel verde, formas redondeadas y módulos rojos circulares. Las nuevas imágenes son propuestas visuales pendientes de elección, no modelos listos para el juego.
