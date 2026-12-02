# Dirección visual

**Fecha:** 2026-12-02.  
**Estado:** dirección visual explorada mediante imágenes; la vista panorámica fue aprobada por el usuario. Las decisiones de producción y los detalles técnicos siguen abiertos.

## Intención

El juego combina un campo de juego 2D de terreno destructible con una representación **low poly 2.5D**. Las unidades son barras bravas caricaturescos, distribuidos a distintas alturas y separados por suficiente espacio para leer las trayectorias y las posibilidades de movimiento.

La ambientación reúne barrio, cancha, veredas, paredones, ladrillo, hormigón y tierra. Los colores de las camisetas identifican a los equipos. La acción tiene humor físico: sillas que vuelan, objetos exagerados, empujes y caídas.

El usuario pidió ampliar la vista y aumentar la cantidad de unidades. Después de recibir [la vista panorámica](../../assets/referencias/partida-panoramica-v03.png), respondió: «Ok, me parece espectacular». Esa imagen es la referencia principal de encuadre y escala relativa para continuar.

## Cámara y espacio de juego

- **Cámara lateral ortográfica.** El encuadre permite leer el escenario de perfil.
- Personajes, proyectiles y superficies transitables ocupan un único plano 2D.
- Los modelos, la iluminación, las sombras y el fondo aportan volumen visual.
- La profundidad decorativa no implica rutas de movimiento hacia el fondo o hacia la cámara.
- Las unidades mantienen una escala coherente entre sí, incluso si están dentro de una cueva o sobre una plataforma elevada.
- El escenario muestra diferencias de altura, separaciones entre masas de terreno, túneles y espacios abiertos para los lanzamientos.

La cámara isométrica y la perspectiva de una calle que se aleja hacia el fondo no corresponden a esta dirección de juego. Las vistas en tres cuartos sí son útiles en las láminas de personajes y objetos destinadas a modelado.

### Vista amplia

La exploración panorámica solicitó aproximadamente 18 unidades y un encuadre que mostrara mucha más superficie que la vista inicial. Esa cantidad fue una instrucción de composición para la imagen; **no fija el número de participantes de la partida** y no se presenta como un conteo exacto de la ilustración.

La sensación de distancia depende de reducir el tamaño de los cuerpos en pantalla, ampliar el terreno visible y conservar intervalos entre unidades. Los personajes no deberían formar una multitud compacta ni una fila uniforme.

Como comportamiento de cámara se propuso:

1. Vista general para elegir personaje y planificar.
2. Acercamiento al personaje activo al moverse o apuntar.
3. Seguimiento del proyectil durante el lanzamiento.
4. Recuperación de la vista general para mostrar el resultado.

Estos movimientos de cámara son una propuesta funcional, todavía pendiente de prueba.

## Formas, superficies e iluminación

| Elemento | Dirección propuesta |
|---|---|
| Geometría | Formas angulares y superficies facetadas amplias. |
| Sombreado | Caras planas legibles y contraste moderado entre facetas. |
| Materiales | Acabado mate, texturas simples y oclusión ambiental contenida. |
| Personajes | Siluetas compactas con manos, calzado y objetos fáciles de reconocer. |
| Terreno | Tierra marrón facetada, capas superiores finas de césped o pavimento y bordes de cráter visibles. |
| Paleta del escenario | Ladrillo cálido, hormigón, tierra y vegetación con saturación contenida. |
| Paleta de los equipos | Bloques de color más fuertes y patrones de camiseta reconocibles. |
| Fondo | Tonos azulados o grises, menor contraste y menos protagonismo que el plano jugable. |
| Luz de referencia | Tarde cálida, con sombras que refuerzan el volumen y la separación de planos. |

Las referencias buscan una apariencia de mallas low poly. Los cubos de voxel, el acabado fotorrealista y las superficies de muñeco liso no forman parte del objetivo visual explorado.

## Personajes

Las láminas proponen adultos caricaturescos con proporciones compactas —aproximadamente cuatro cabezas de altura como orientación artística—, manos grandes, zapatillas, camisetas y ropa deportiva.

Las variantes combinan:

- Cuerpos robustos, delgados y de contextura media.
- Gorras y pilusos.
- Pantalones deportivos o shorts.
- Bigotes, barba corta y rasgos faciales simples.
- Posturas que permitan distinguir el objeto equipado.

La escala y el detalle deben funcionar desde el encuadre panorámico. Los rasgos de la cara son secundarios frente a la silueta, la camiseta y el objeto que lleva cada personaje.

### Equipos y camisetas

En las imágenes se exploraron tres combinaciones gráficas:

| Paleta | Patrón de camiseta |
|---|---|
| Azul oscuro y amarillo | Franja horizontal amarilla sobre el pecho. |
| Blanco y rojo | Banda roja diagonal. |
| Rojo y negro | Mitades verticales. |

Los prompts solicitaron evitar escudos y marcas reales. Estas imágenes estudian identificación por color y patrón; la selección definitiva de clubes, insignias y sus variantes visuales sigue abierta.

El relevamiento de clubes, colores y camisetas se conserva en [los datos de clubes](../../data/clubes/). Como propuesta de juego, las diferencias iniciales entre clubes son visuales y de presentación; las bonificaciones por cercanía pertenecen al sistema común de [formaciones](../diseno/formaciones-e-inventario.md).

## Objetos y efectos

Las láminas muestran seis objetos de referencia: silla de plástico, bandera con asta, palo, botella, cuchillo corto y pistola pequeña. Sus formas deben seguir siendo reconocibles al reducirse en pantalla.

- La silla monobloc aporta una silueta característica y es el objeto emblemático propuesto.
- La bandera permite identificar equipos y representa la herramienta de movilidad discutida.
- El palo, la botella y las armas de corto tamaño necesitan perfiles distintos entre sí.
- Los objetos conservan materiales simples y facetas amplias.
- Los efectos de impacto usan polvo, fragmentos y movimiento exagerado.

La violencia visual explorada es caricaturesca y no gráfica. Los modelos de objetos sirven como utilería de videojuego; las láminas no son planos técnicos ni especificaciones mecánicas de armas.

Los cigarros locos, la bolsita blanca, el choripán y las entregas de power-ups fueron definidos después de producir estas imágenes. **Aún no cuentan con una lámina visual propia**; sus funciones se documentan en [power-ups y consumibles](../diseno/power-ups-y-consumibles.md).

## Terreno destructible

El corte lateral muestra claramente la superficie transitable y la masa de tierra que hay debajo. Al destruirse, la geometría visual cambia de forma:

- El cráter elimina parte del suelo y de la vereda.
- Las paredes pierden ladrillos y abren líneas de paso o de tiro.
- Las cavidades dejan ver el fondo a través de los espacios vacíos.
- Las plataformas pueden perder parte de su apoyo.
- Los bordes interiores y los escombros conservan el acabado facetado.

Las comparaciones de terreno mantienen cámara, escala y composición entre los estados anterior y posterior. El daño debe leerse en la silueta y en los huecos abiertos, además de en los efectos de polvo.

La ilustración no resuelve un sistema de derrumbes físicos. La primera propuesta funcional usa recortes de la silueta 2D y caída de unidades que pierden el apoyo; el alcance técnico se desarrolla en [mecánicas](../diseno/mecanicas.md).

## Fondo y lectura del escenario

Los edificios, tanques de agua, gradas, torres de iluminación y casas bajas construyen la ambientación. Su contraste y tratamiento deben distinguirlos de las superficies jugables.

En el encuadre amplio se busca:

- Espacio libre alrededor de las unidades y los objetos que llevan.
- Equipos identificables por grandes zonas de color.
- Superficies transitables con bordes claros.
- Cavidades y cráteres que se entiendan sin acercar la cámara.
- Pocos indicadores a la vez, proporcionalmente pequeños.

Las imágenes utilizan puntos de vida, un triángulo sobre el personaje activo y una trayectoria punteada. Son exploraciones de interfaz. La interfaz definitiva debe incorporar también la proximidad entre aliados, el inventario prestado y los estados temporales sin saturar la vista general.

## Material disponible y alcance

La [galería de referencias](referencias.md) conserva las siete imágenes generadas, incluidas las variantes anteriores. El [manifiesto](../../assets/referencias/manifest.json) registra su origen, rol, dimensiones y suma SHA-256.

Son imágenes raster de concepto. No contienen modelos 3D, rigs, animaciones, colliders, prefabs ni un presupuesto de polígonos aprobado. El [POC](../implementacion/poc.md) agrega personajes, objetos y escenario procedurales en Three.js, con física Rapier 2D; esos recursos son una primera interpretación jugable de las referencias. La producción final de arte y su presupuesto de polígonos siguen abiertos.
