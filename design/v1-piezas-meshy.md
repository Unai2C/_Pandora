# V1 — Piezas recuperables: diseño para Meshy

Fecha: 2026-11-22. Propuesta de producción; no fija costes ni probabilidades.
Cinco piezas = los tipos de `src/shared/workbench.ts`: Gear, Circuit, Alloy Plate, Energy Crystal, Core.

## Comportamiento acordado (pendiente de implementar)

Al destruir un agente, cada participante con impacto válido ve **su propia pieza** salir despedida y caer al suelo cerca del agente; la recoge acercándose (o tocando en móvil). Reglas propuestas:

- La pieza es **personal**: solo su dueño la ve y puede recogerla; nadie roba botín. El servidor concede la pieza en el momento de la recogida (una sola vez, sin duplicar) y la reserva si el jugador se desconecta o se aleja demasiado.
- Si no se recoge en ~60 s, el servidor la entrega automáticamente al inventario del dueño (nunca se pierde progreso).
- Hoy el código da la pieza directamente al inventario en el momento de la derrota (`pandoraServer.ts`, `contributor.workbench.parts[part]++`); `shardDrop.ts` solo anima el fragmento. Hay que separar "pieza reservada" de "pieza recogida".
- Una entidad de pieza por tipo y jugador, reutilizada desde un pool (rendimiento móvil).

## Requisitos técnicos comunes (para los cinco)

- Objeto aislado, **sin base, manos ni texto**, apoyado en el suelo con el origen en el centro de su base. Sin animación: giro, flotación y destello los hace el código.
- Tamaño aproximado en escena: **0,3–0,4 m** de lado mayor. Legible a 10 m y como icono de inventario.
- **≤ 1.500 triángulos** y **textura ≤ 1024 px** (un solo material). El banco llegó con 2,7 MB de textura: aquí el objetivo es **< 400 KB por pieza**.
- Estilo: tecnología alienígena amistosa de Novaterra, formas redondeadas y gruesas, silueta distinta de las demás incluso en sombra. Mismo tratamiento de materiales que los agentes (carcasas pulidas con ranuras luminosas).
- Etiqueta de rareza **solo por color de acento y brillo**, no por forma:
  común = acento tenue · rara = acento azul-acero · épica = acento violeta · legendaria = acento dorado.
- Archivos: `Gear.glb`, `Circuit.glb`, `Alloy_Plate.glb`, `Energy_Crystal.glb`, `Core.glb` en `assets/scene/modelos/piezas/`.
- Generar con una imagen de referencia individual en tres cuartos (fondo neutro) y, si hace falta, vistas frontal y lateral. No enviar láminas con varias piezas.

## Piezas

### 1. Gear (común)
- **Idea:** engranaje grueso de latón con dientes romos y un eje central hueco; una cara con un anillo tenue de luz cian.
- **Silueta:** disco dentado, plano (grosor ~1/5 del diámetro). Reposa de canto sobre una base de dientes.
- **Paleta:** latón envejecido, ranuras luminosas cian suave.
- **Prompt (EN):** *Stylized chunky brass gear, thick rounded teeth, hollow center axle hole, subtle cyan glowing groove ring on one face, friendly sci-fi robot component, clean game asset, isolated on neutral background, three-quarter view, low poly look, hand-painted PBR.*

### 2. Circuit (común)
- **Idea:** placa de circuito curvada y compacta con un chip central cuadrado y pistas luminosas en forma de rama.
- **Silueta:** rectángulo con una esquina biselada y dos patillas salientes; se distingue del Gear por ser angular.
- **Paleta:** verde azulado oscuro, pistas turquesa brillante, chip grafito.
- **Prompt (EN):** *Stylized sci-fi circuit board fragment, rounded rectangular plate with beveled corner, square central chip, glowing teal trace lines, two short connector pins, thick readable shapes, clean game asset, isolated, three-quarter view, low poly look.*

### 3. Alloy Plate (rara)
- **Idea:** placa de aleación convexa con tres remaches y una grieta de energía azul acero en un borde (como un fragmento de armadura de agente).
- **Silueta:** escudo corto, pentagonal, ligeramente abombado.
- **Paleta:** plata azulada, borde marcado azul acero, remaches oscuros.
- **Prompt (EN):** *Stylized alloy armor plate fragment, convex pentagonal shape, three rivets, thin steel-blue energy crack along one edge, polished silver-blue metal, thick chunky game asset, isolated, three-quarter view, low poly look.*

### 4. Energy Crystal (épica)
- **Idea:** cristal facetado violeta con núcleo luminoso, sujeto por dos abrazaderas metálicas cortas en la base.
- **Silueta:** prisma alargado con punta, la única pieza vertical; fácil de reconocer de lejos.
- **Paleta:** violeta translúcido, núcleo magenta emisivo, abrazaderas grafito.
- **Prompt (EN):** *Stylized faceted violet energy crystal with glowing magenta core, held by two short dark metal clamps at the base, tall pointed prism silhouette, sci-fi game pickup, clean, isolated, three-quarter view, low poly look, emissive glow.*

### 5. Core (legendaria)
- **Idea:** núcleo esférico dorado dentro de un anillo segmentado de tres juntas; el centro brilla blanco-cálido. Es el corazón de un agente.
- **Silueta:** esfera con anillo orbital, redonda y simétrica; claramente distinta del cristal.
- **Paleta:** oro pulido, núcleo blanco-cálido emisivo, anillo grafito con ranuras doradas.
- **Prompt (EN):** *Stylized golden sphere core inside a segmented dark ring with three joints, warm white glowing center, legendary robot heart, sci-fi game pickup, clean thick shapes, isolated, three-quarter view, low poly look, emissive glow.*

## Qué falta decidir
- Si la pieza cae en el sitio de la derrota o se lanza en abanico (propuesto: arco corto de 1,5–3 m).
- Tiempo de autoentrega (propuesto 60 s) y radio de recogida (propuesto 2 m).
- Si cada agente suelta una pieza de tipo fijo o aleatorio dentro de su rareza (hoy `agentPart` alterna Gear/Circuit en común).
- Efecto de sonido y destello por rareza.
