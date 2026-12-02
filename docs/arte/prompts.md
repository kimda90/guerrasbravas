# Prompts de las referencias visuales

**Fecha de consolidación:** 2026-12-02. **Herramienta utilizada:** generación de imágenes integrada en la conversación.

Se conservan las siete imágenes originales. Para la primera serie, el registro disponible conserva la especificación resumida, no el texto literal completo: esas entradas están identificadas como reconstrucciones. Para la segunda serie y la panorámica se conserva el prompt utilizado. Las referencias de entrada se expresan con los nombres portables del repositorio.

## Serie v01: especificaciones reconstruidas

**Estado de estos tres textos:** reconstrucción del brief conservado; no transcripción literal de los prompts.

### Dirección compartida

Concept art para un juego argentino de artillería por turnos, con barras bravas adultas en un plano 2D y representación low poly 2.5D. Caras poligonales amplias, siluetas angulares, materiales mates y oclusión ambiental contenida. Proporciones adultas caricaturescas de unas cuatro cabezas, manos y zapatillas grandes, camisetas, pantalones deportivos, gorras, pilusos, bigotes o barba simple. Paletas: azul con franja amarilla horizontal; blanco con banda roja diagonal; rojo y negro por mitades. Objetos: silla monobloc blanca, bandera en asta de madera, palo, botella marrón, cuchillo corto y pistola genérica pequeña. Acción caricaturesca sin lesiones gráficas. Tierra marrón facetada, ladrillo y hormigón cálidos, fondo azul grisáceo de menor contraste. Sin escudos reales, marcas, celebridades o nombres de jugadores.

### Partida v01

- Archivo: [partida-v01.png](../../assets/referencias/partida-v01.png).
- Vista panorámica 16:9, cámara lateral ortográfica estricta, sin vista isométrica ni calle fugada.
- Seis unidades a la misma escala, dispersas entre pendientes, suelo bajo y terraza elevada.
- Dos masas de terreno separadas, pasto, vereda, pared de ladrillo, terraza, cueva, cráter y un corte de tierra visible.
- Barrio junto a un estadio: edificios bajos, tanques de agua, tribunas y reflectores al fondo.
- Una silla en vuelo con trayectoria punteada hacia terreno vacío; bandera y otros objetos en las unidades.
- Indicador de turno, pequeñas marcas de vida e inventario mínimo sin texto.
- Luz de tarde, colores claros y lectura de juego prioritaria.

### Personajes y objetos v01

- Archivo: [personajes-objetos-v01.png](../../assets/referencias/personajes-objetos-v01.png).
- Lámina horizontal 3:2 sobre fondo de estudio gris cálido.
- Seis adultos de cuerpo entero, dos por paleta, con contexturas robustas, delgadas y medias; vistas de tres cuartos casi ortográficas.
- Poses con silla, bandera, palo, botella, cuchillo corto y pistola baja.
- Franja inferior con seis objetos aislados y ampliados para estudiar sus siluetas.
- Solo los rótulos «PERSONAJES» y «OBJETOS»; márgenes limpios y sombras suaves.

### Terreno v01

- Archivo: [terreno-v01.png](../../assets/referencias/terreno-v01.png).
- Lámina horizontal 3:2 con dos paneles apilados: «INTACTO» y «DESTRUIDO».
- Mismo terreno, cámara lateral fija, escala, iluminación y personajes seguros en los bordes.
- Arriba: montículo de pasto, vereda, pared de ladrillo y terraza; corte profundo de tierra facetada.
- Abajo: cráter real en la silueta, cavidad bajo la terraza, ladrillos faltantes, fragmentos angulares, polvo y silla cayendo.
- El fondo debe verse a través de los vacíos; el daño elimina geometría y no es solo una mancha superficial.

## Serie v02: prompts utilizados

### Partida v02

Archivo: [partida-v02.png](../../assets/referencias/partida-v02.png). Generación nueva, sin imágenes de entrada. Fondo opaco.

```text
Use case: stylized-concept. Create one widescreen 16:9 gameplay reference image for an Argentine barra-brava artillery videogame with the turn-based 2D gameplay of Worms/Gunbound. Strict lateral orthographic camera, all units on one 2D plane, rendered as low-poly 3D meshes: broad flat facets, angular forms, matte simple colors, no voxel cubes and no smooth toy rendering. A destructible cross-section of an Argentine football neighborhood outside a small stadium: grass and concrete on top, deep faceted brown soil visible underneath, irregular heights, separated platforms, one crater and one tunnel. Six adult caricatured male supporters dispersed widely over the terrain at the SAME SCALE, compact adult bodies, large hands and sneakers, varied stocky and lanky silhouettes, caps and bucket hats. Distinct jersey patterns: navy with a yellow horizontal chest band; white with red diagonal sash; red and black halves. No crests or brands. A white plastic chair is in mid-air along a dotted parabola aimed at empty ground. Other characters hold a flagpole, a wooden stick, a brown bottle, a small knife or a tiny lowered pistol. Humorous non-graphic combat, no injuries or blood. Background: low contrast low-poly apartment blocks, rooftop water tanks, stadium floodlights and stands. Warm afternoon sunlight. Clear separation between playable terrain and background. Minimal health pips over characters and tiny turn marker, no text. Polished readable indie game screenshot, not a poster, not an isometric scene. No title, watermark or explanatory labels.
```

### Personajes y objetos v02

Archivo: [personajes-objetos-v02.png](../../assets/referencias/personajes-objetos-v02.png). Entrada de estilo: [partida-v02.png](../../assets/referencias/partida-v02.png). Fondo opaco.

```text
Use case: stylized-concept. Input image 1 is a STYLE AND CHARACTER REFERENCE only. Generate a NEW landscape 3:2 production concept sheet for the same Argentine barra-brava 2.5D artillery game. Match the reference's genuinely LOW-POLY 3D mesh style: large angular flat shaded facets, low detail matte materials, adult caricature proportions, big hands and sneakers. Warm neutral light-gray studio backdrop. Upper two-thirds: six separate complete adult male characters in consistent near-orthographic three-quarter views, all full bodies visible with clean margins, no overlap. Two men wear navy football shirts with a yellow chest band; two white with red diagonal sash; two red-and-black halves. No crests or brand marks. Each pair contrasts a stocky and a lankier adult body, using caps, bucket hats, shorts or track pants, adult stubble or mustaches. One holds a white plastic chair; one a large cloth flag at rest; one a brown bottle ready to throw; one a short stylized knife lowered; one a wooden stick; one a small generic pistol lowered. Treat all as readable cartoon game props, no mechanical detail, no injuries. Bottom third: six isolated props evenly spaced in a neat row: monobloc chair, folded flag on wooden pole, bottle, knife, stick, pistol. Grounded soft shadows. Only text: small bold Spanish headings 'PERSONAJES' and 'OBJETOS'. No HUD, no scenery, no watermark. Preserve broad facets and the reference's human adult look, not smooth vinyl toys or children.
```

### Terreno v02

Archivo: [terreno-v02.png](../../assets/referencias/terreno-v02.png). Entrada de estilo: [partida-v02.png](../../assets/referencias/partida-v02.png). Fondo opaco.

```text
Use case: stylized-concept. Input image 1 is the art-style reference for an Argentine football-supporter 2.5D turn-based artillery game. Generate a NEW landscape 3:2 reference sheet of destructible terrain, TWO wide horizontal panels stacked. Use precisely the SAME fixed strictly lateral orthographic camera, terrain section, character positions, background and lighting in both panels. TRUE low-poly 3D faceted surfaces, simple matte materials, angular rocks and soil, clean gameplay silhouette, warm afternoon light. Top panel has small Spanish label 'ANTES': a grassy embankment at left, a lower central paved sidewalk, short brick wall and a higher concrete terrace on right. A deep brown polygonal soil cross-section is fully visible below. One adult supporter with a navy/yellow shirt stands on the far left safe edge, one adult supporter with a white/red diagonal shirt stands on the far right terrace. Very subdued stadium, houses and water tanks in the background. Bottom panel label 'DESPUÉS': the IDENTICAL location after an exaggerated cartoon impact has removed a large portion of central terrain. Show a deep crater OPEN TO THE SKY, broken pavement at its lip, missing bricks in the wall, a hole through the remaining soil under the right ledge, a few large angular rubble pieces and a small polygonal dust puff. A white monobloc chair tumbles over the crater. Both characters remain at the same safe edge positions, unharmed. The damage must visibly change terrain geometry and silhouette, with genuine empty spaces through which the background is seen, not just dark stains or cracks on intact ground. Keep all gameplay on one flat 2D plane; shallow mesh depth is for visual volume only. No isometric view, no overhead view. No gore, flames, numerical UI, arrows, diagrams or other text besides ANTES and DESPUÉS. Polished coherent concept art with a thin separation between panels.
```

## Panorámica v03: prompt utilizado

Archivo: [partida-panoramica-v03.png](../../assets/referencias/partida-panoramica-v03.png). Edición de [partida-v02.png](../../assets/referencias/partida-v02.png). Fondo opaco. El usuario pidió alejar la cámara y aumentar las unidades, y aprobó visualmente el resultado.

La solicitud de 18 unidades y seis por paleta pertenece al prompt. No se usa como conteo certificado del PNG ni como regla aprobada de tamaño de partida.

```text
Edit the supplied gameplay concept into a substantially ZOOMED-OUT VERSION with MORE UNITS. Preserve its Argentine football neighborhood, warm afternoon lighting, low-poly flat-shaded 3D art, adult caricature character designs, jersey colors and the STRICT SIDE-VIEW ORTHOGRAPHIC 2D play plane. Keep the landscape 16:9 frame. This must feel like the camera has pulled back to show almost the entire much larger Worms/Gunbound-style map, about THREE TIMES the horizontal world area. All characters must be MUCH SMALLER on screen: each standing body approximately 6 to 8 percent of total image height, with every unit at a consistent world scale; no enlarged foreground characters. Show EIGHTEEN clearly separated adult supporter units, six wearing navy with a yellow chest band, six white with a red diagonal sash, six red-and-black halves. Disperse the three teams across the arena instead of grouping them in crowds. Place them at varied elevations on a broad irregular destructible terrain: several grassy hills, three land masses separated by gaps, concrete ledges, a broken brick terrace, a natural arch, exposed lower cave floors and deep craters. Terrain is a faceted brown soil cross-section with shallow mesh thickness for 2.5D shading. Leave plentiful open air and visible distance between characters; do not put them in a regular row, grid or uniform staircase. Every unit stands or crouches on a clearly visible solid surface. Expand the existing neighborhood and stadium background at a smaller scale, subdued blue-gray and low contrast, so the terrain and small units remain readable. Keep recognizable simplified silhouettes of chairs, flags, sticks, bottles, short knives and small pistols carried by assorted adult characters; all non-graphic cartoon game props. Show just ONE active throw: a white plastic chair following a single subtle dotted parabolic arc toward empty ground, with a tiny yellow turn triangle over the throwing unit. Optional tiny health pips remain discreet and proportional to the now smaller units. Camera angle stays horizontal side-on, absolutely no isometric view or overhead camera. Preserve angular polygon facets, matte surfaces and clear bold shirt color blocks. No text, titles, logos, close-up portraits, inset panels, blood or injuries. The dominant impression must be a wider tactical battlefield with many small dispersed units, not a crowded version of the original close shot.
```

## Conservación

Las imágenes se copiaron al repositorio sin redimensionar ni recomprimir. El [manifiesto](../../assets/referencias/manifest.json) permite comprobar identidad y procedencia. Los prompts documentan intención y continuidad visual; los resultados deben evaluarse viendo las imágenes.
