# Pangea Agents — alcance de entrega V1

18 de noviembre de 2026. Borrador de producción. Alcance y decisiones escritos; implementación, rendimiento y diversión pendientes de validación.

## 1. Objetivo y marco

Una experiencia cooperativa en su propio World: explorar, obtener un compañero, recuperar piezas, fabricar una mejora y contribuir a defender y desarrollar Novaterra. Se puede avanzar solo y colaborar con cualquiera que llegue, sin formar equipo ni esperar una ronda.

Se aplica el marco de **seis semanas aportado por el propietario**: bucle básico individual y multijugador en semana 2; publicación jugable y repositorio público en semana 6. Sustituye las referencias locales antiguas a cuatro semanas. La inversión previa mencionada en la definición del programa queda pendiente de confirmación documental; este borrador no acredita financiación ni constituye una solicitud enviada.

**Premisas del propietario:** pueblo con progresión continua, sin techo por versión; hordas como apariciones en mundo abierto; incorporación libre de jugadores; enemigos Zeno sin insectos; fotografía sin archivos de imagen; brazalete para hackeo; una copia por especie, un compañero activo y hasta tres runas por compañero.

**[agent-decided]** Las cantidades, reglas pendientes y aplazamientos siguientes se fijan bajo la delegación del 18 de noviembre. Son decisiones de producción revisables por el propietario, no afirmaciones de aprobación individual anterior. Este documento prevalece sobre notas y catálogos previos para el alcance de entrega. La visión de expansión se conserva.

## 2. Experiencia y primera llegada

En los primeros **5–10 segundos**, el jugador ve el árbol, un recurso cercano resaltado y una instrucción breve. Puede recogerlo y ve dónde entregarlo. La introducción narrativa es opcional y retomable; no bloquea ese primer contacto.

Después aprende una acción cada vez: recolectar y aportar; fotografiar; hackear un agente o destruirlo; recuperar piezas; fabricar; equipar compañero y runa. No se exige completar todo el tutorial en diez segundos. La defensa ocurre en el mundo, sin retirar el control al empezar o terminar una horda.

El núcleo social es un objetivo visible compartido: desarrollar y defender Novaterra. Unos pueden interceptar enemigos mientras otros recolectan. Solo también hay progreso útil. La razón inicial para repetir es completar la colección, probar combinaciones y resolver nuevos pedidos. Su capacidad de motivar una segunda visita debe medirse; no se da por validada.

## 3. Contenido de lanzamiento

Las cantidades de esta tabla son **[agent-decided]**.

| Sistema | Entrega V1 | Límite |
|---|---|---|
| Mundo | Novaterra y recorridos existentes aprovechables en Bosque, Cuevas y Ruinas | Sin ampliar mapa; concentrar objetivos para evitar trayectos vacíos |
| Recursos | Madera, piedra, fruta y piezas recuperadas | Sin cadena de materiales nuevos por nivel |
| Progreso | Nivel personal y nivel compartido persistentes | Pueblo sin techo por versión; sin nuevas clases |
| Captura | **3 especies** entre los agentes existentes con animaciones aprovechables | Las 17 quedan como colección objetivo de expansión; Sentinel Core sigue fuera de captura |
| Compañeros | Uno activo, seguimiento y una pasiva sencilla por especie: combate, resistencia o recolección | Sin órdenes tácticas, rutas complejas ni nuevas habilidades manuales |
| Runas | **3 runas recibidas como recompensas**, una por función anterior; hasta tres huecos por compañero | No se fabrican; pasivas, sin duplicar la misma runa en un agente |
| Inventario y banco | Apilado, capacidad visible, fabricación y guardado | **4 recetas:** espada, hacha y pico de versión mejorada, y un detector de tecnología; sin mercado |
| Equipo | Espada, hacha y pico básicos y mejorados, cámara y detector | Un escalón de mejora por familia en V1; reutilizar acciones y modelos donde sea viable |
| Descubrimientos | Biblioteca común y logro personal para las tres especies capturables y los cuatro Zeno entregados | Siete entradas; sin fotografías reales ni desbloqueo de zonas |
| Trabajo | Un puesto de recolección para un compañero inactivo | Solo con el propietario conectado; almacenamiento limitado y recogida manual |
| Hordas | **3 roles Zeno:** soldado cuerpo a cuerpo, tirador y bruto resistente | Reutilizar modelo y rig humanoide donde sea viable; ataques anunciados |
| Jefe | **1 jefe jugable: Zeno Warlord** | Reutiliza base humanoide; un patrón principal y dos ataques anunciados |
| Interfaz | HUD y brazalete con inventario, colección, biblioteca y acceso contextual al banco | Mismas acciones en móvil y escritorio; texto del juego en inglés |

El jefe sustituye parte de cada sexta aparición elegible si hay al menos dos jugadores con tutorial terminado; nunca se suma al máximo de enemigos. Si hay uno, aparece un grupo normal y se reinicia el contador de jefe. Si alguien abandona el combate, sigue siendo resoluble solo: no exige acciones simultáneas de dos personas para romper invulnerabilidad.

Los conceptos **Siege Titan y Sky Sovereign**, junto a pantera, perro guardián y volador, se conservan para expansión. Tres propuestas visuales de jefe no se convierten en tres combates comprometidos para seis semanas.

## 4. Progresión y economía

**[agent-decided]**

- Pedidos compartidos rotan entre madera, piedra y fruta. Su coste crece por tramos hasta un presupuesto máximo de esfuerzo; después varía la combinación. El nivel sigue aumentando aunque el coste deje de crecer. Ningún nivel requiere materiales aplazados.
- La dificultad usa una tabla finita de composiciones y estadísticas máximas. No se aumenta indefinidamente el número o la vida de enemigos; no se promete contenido nuevo por nivel.
- Se conserva la rareza de piezas según nivel del pueblo: común, rara desde 10, épica desde 35 y legendaria desde 75. Son variantes de datos; las recetas básicas aceptan cualquier rareza de la familia requerida. Las rarezas altas no bloquean el bucle inicial.
- Las cuatro recetas se enseñan progresivamente y quedan disponibles al terminar tutorial. Fotografiar completa biblioteca y logro, pero no bloquea recetas o captura para quien llega tarde.
- **[owner call, 18-11-2026]** Las runas se reciben; el banco fabrica herramientas nuevas, incluidas versiones mejoradas de las existentes. No se aplica una mejora invisible permanente sobre el objeto básico ni se fabrican runas.
- **[agent-decided]** Primera runa como recompensa garantizada al completar la introducción al compañero; las otras dos por hitos personales de contribución y combate, resolubles solo. Se conservan al perder nivel del pueblo. Sin depender exclusivamente de azar o del jefe cooperativo.
- **[agent-decided]** Cada receta de equipo crea un objeto mejorado identificable usando piezas y recursos; no consume la herramienta básica. Se conserva la básica, pero solo se equipa una versión por familia. Un escalón de mejora en V1; sin degradación, reparación ni cadena infinita de versiones. Fabricación inmediata y personal, con validación del servidor; varios jugadores pueden usar el banco a la vez.
- **[agent-decided] Herramienta nueva: detector de tecnología.** Reutiliza la idea de detector del catálogo. Al equiparlo y activarlo, señala durante unos segundos la dirección y cercanía del agente salvaje más próximo dentro de alcance. Busca entidades ya existentes, excluye compañeros, Sentinel Core y Zeno, y devuelve un aviso si no encuentra nada. Enfriamiento breve, sin baterías consumibles. No revela toda la escena, no identifica debilidades ni completa fotografías; ayuda a localizar agentes para fotografiar, hackear o recuperar piezas. Sin excavación, botín enterrado ni mapa nuevo. Adaptar el identificador y descripción del catálogo al implementar; el JSON provisional no es todavía el contrato actualizado.
- Biblioteca compartida; colección, equipo, recetas aprendidas y logros personales. Perder nivel del pueblo no retira desbloqueos personales.
- El puesto produce madera o piedra, a elección. Se detiene lleno o al desconectarse el propietario; no genera producción retroactiva. Su rendimiento complementa la recolección manual y no resuelve una defensa.
- Las cifras de costes, daño, probabilidades y rendimiento se ajustan en playtests. Son decisiones de implementación y balance delegadas, no un nuevo cuestionario.

## 5. Contrato de hordas

### Confirmado por el propietario

- Intervalo normal de **3 minutos**, con aviso en sus últimos **20 segundos**.
- Tras derrota, **3 minutos de protección y luego 3 minutos de intervalo**: seis minutos hasta la siguiente aparición.
- Sin jugadores con tutorial terminado, el temporizador se reinicia. Al regresar alguien elegible comienza un intervalo completo.
- Si todos se van durante la horda, desaparecen los enemigos y se conservan los niveles perdidos.
- La cantidad se fija al aparecer según jugadores con tutorial terminado presentes. Llegar después permite combatir, pero no añade enemigos.
- Al agotar integridad, el árbol pierde un nivel y recupera la mitad de la barra; máximo dos niveles perdidos por horda, suelo nivel 1. El progreso personal se conserva.

### Cierre delegado [agent-decided]

| Caso | Regla V1 |
|---|---|
| Cantidad inicial | 3 enemigos para uno; 5 para dos; 8 para tres/cuatro; 10 para cinco o más. Máximo diez Zeno activos, incluido el jefe; presupuesto inicial pendiente de medición |
| Fin de defensa | Eliminar todos termina la horda y empieza el intervalo normal, incluso si se perdió un nivel. Se restaura integridad |
| Derrota | Segunda pérdida o llegada al suelo de nivel 1 por daño: retirar enemigos, restaurar integridad y comenzar protección |
| Presentación de derrota | Efecto breve sin cámara forzada ni bloqueo. Sustituye la cinemática obligatoria de reset anterior; no hay rondas o transiciones de juego |
| Pérdidas | Se borra el stock del pedido en curso al perder nivel y se calcula un pedido válido del nivel resultante. Nunca se borran inventario, XP, runas, equipo o colección |
| Escena sin elegibles | Si quedan solo jugadores sin tutorial, cancelar igual que al vaciarse. Sin recompensa final; conservar pérdidas. El retorno inicia un intervalo completo |
| Solapamiento | No aparecen nuevos grupos mientras quedan Zeno de la horda anterior |
| Botín | Cada jugador que daña un enemigo recibe su recompensa personal una sola vez. El último golpe no tiene privilegio; sin botín disputado en el suelo |
| Recompensa de defensa | Requiere un impacto válido durante esa horda y seguir conectado al terminar. Un recién llegado puede obtenerla. No se da al cancelar o perder |
| Agentes y captura | Mismo reparto por contribución para piezas y fragmentos de agentes destruidos: sustituye el fragmento exclusivo del rematador del V0. Captura y destrucción simultáneas se resuelven como una sola operación válida |
| Bloqueos de enemigos | Recolocar un enemigo atascado en una ruta válida. A los 180 segundos sin resolver, retirar restantes como defensa fallida, sin premio final ni pérdida adicional automática; iniciar protección y registrar incidencia |

Los Zeno priorizan el árbol y los jugadores los interceptan. La reducción de daño al árbol para un jugador se calibra para permitir una defensa individual activa. La robustez del servidor y la sincronización se prueban antes de ampliar variedad.

## 6. Fuera de esta entrega

**[agent-decided]** Otras 14 especies capturables, otros dos jefes, variantes animales y máquinas Zeno, recursos exóticos, zonas nuevas, torres y muros construibles, herramientas nuevas adicionales al detector, trabajo offline, automatización compleja, runas activas, comercio y campaña narrativa extensa.

El catálogo puede conservarlos como reserva, pero V1 no muestra botones o recetas de funciones ausentes. No se aplazan guardado, multijugador, entrada tardía, controles táctiles o recuperación tras derrota.

## 7. Plan de seis semanas

| Semana | Resultado verificable | Validación |
|---|---|---|
| 1 | Revisión del V0, selección de tres agentes reutilizables, primer Zeno, esquema de guardado e interfaz de primera acción | Comprobar assets, dispositivos objetivo y capacidad real del equipo |
| 2 | Bucle completo con una especie, una receta, una runa, fotografía, hackeo/despiece, entrega y horda básica | Prueba individual y con dos personas; incorporación a horda, reconexión y guardado. Cinco personas nuevas prueban comprensión inicial |
| 3 | Tres compañeros, tres runas obtenibles, cuatro recetas incluido detector, puesto y progresión continua | Economía, doble captura/fabricación, pérdidas y recuperación; corregir bloqueos del playtest |
| 4 | Tres roles Zeno y Warlord; prototipo con dirección visual final | Playtest móvil/escritorio con cuatro jugadores; congelar contenido, observar repetición y comprensión de derrota |
| 5 | Candidato de publicación con correcciones de estabilidad, controles, balance y carga | Sesiones prolongadas, reinicio de servidor y revisión del repositorio a publicar |
| 6 | World propio publicado, repositorio público y README con acceso e instrucciones | Verificar enlace público, acompañar primeras sesiones y recoger datos para siguiente iteración |

La base documentada incluye recolección, combate, tutorial y estado compartido. No se presupone que inventario nuevo, captura, compañeros o fabricación estén integrados. Disponer de modelos o JSON no equivale a disponer del sistema jugable.

Este es un alcance objetivo, **no una garantía de calendario**: falta contrastar capacidad efectiva y runtime. Si semana 2 no cierra el recorrido, reducir primero puesto de trabajo, recetas de mejora y variedad de enemigos; mantener captura, una mejora útil, defensa y progreso. Registrar los recortes sin posponer las pruebas ni asumir horas extraordinarias. Semanas 5 y 6 no se destinan a añadir sistemas.

## 8. Criterios de salida y aprendizaje

- **Comprensión:** objetivo interno de cuatro de cinco personas nuevas que identifiquen qué hacer sin ayuda en diez segundos. Medir tiempo a primera acción y primera entrega.
- **Bucle:** recorrido completo posible solo; dos o más comparten correctamente árbol, agentes y recompensas. Todas las recetas publicadas tienen ingredientes obtenibles.
- **Persistencia:** reconexión y reinicio conservan progreso confirmado. Operaciones simultáneas o repetidas no duplican objetos, recompensas o capturas.
- **Móvil:** completar el mismo recorrido con toque, sin hover ni teclado requerido. Objetivo de 30 FPS sostenidos en los dispositivos seleccionados en semana 1 durante horda; medir caídas, carga y respuesta además del promedio. Escritorio se mide por separado.
- **Carga:** prueba mínima con cuatro jugadores, diez Zeno y compañeros activos. Medir también ocho jugadores antes de anunciar soporte para ese tamaño. Reducir distancia visible, efectos y animaciones secundarias antes de añadir contenido; no prometer capacidad masiva.
- **Estabilidad:** sesión de al menos 30 minutos con derrota, entrada tardía y reconexión, sin pérdida de progreso confirmado ni estado compartido bloqueado. Ningún fallo conocido que impida el recorrido.
- **Entrega:** World accesible, repositorio público sin secretos, instrucciones reproducibles, enlace y limitaciones conocidas. Este trabajo documental no realiza publicación alguna.
- **Datos:** llegada, primera acción, tutorial, captura, fabricación, aporte, defensa y reconexión; abandono, duración y regreso mediante identificadores seudónimos, sin chat o imágenes. No se inventan umbrales de financiación o retención.

## 9. Revisión de coherencia y evidencia pendiente

El pueblo continúa sin depender de materiales aplazados; recetas iniciales sin rarezas altas obligatorias; jefe sin bloqueo para quien queda solo; biblioteca común compatible con logros personales; recompensa sin competición por remate; incorporaciones tardías con estado vigente; hordas sin rondas. Tres compañeros y un jefe limitan variedad: comprobar en semana 4 si el bucle invita a repetir antes de atribuirle retención.

Pendientes de evidencia, no de otro cuestionario: capacidad del equipo, dispositivos objetivo, assets listos, mediciones, playtests y situación administrativa del programa. No se han ejecutado pruebas del juego para redactar este documento.
