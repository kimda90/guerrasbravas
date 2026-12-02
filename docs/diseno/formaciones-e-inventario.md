# Formaciones e inventario

**Nombre propuesto:** Aguante de la barra.  
**Estado:** requisito del usuario con reglas y valores iniciales propuestos en la revisión 0.2.  
**Fecha:** 2026-12-02.

## 1. Pedido del usuario

El usuario pidió que, cuando dos o más unidades del mismo equipo estén cerca, se potencien sus características, por ejemplo mediante mejor ataque o defensa, y compartan inventario.

La intención táctica es que reunirse proporcione fuerza y recursos, mientras que dispersarse permita cubrir más terreno y disputar las entregas. El sistema también permite que separar al rival tenga consecuencias más allá de su nueva posición.

El radio, porcentajes, límite de bonificación y condiciones precisas de acceso son propuestas para probar.

## 2. Proximidad

Cada personaje evalúa los aliados que están directamente cerca de él.

La propuesta inicial requiere:

1. Pertenecer al mismo equipo.
2. Estar dentro de un radio aproximado de **dos alturas de personaje**.
3. Tener una conexión directa que no atraviese una pared o masa de terreno sólido.

Pueden estar a distinta altura si cumplen esas condiciones. La referencia a dos alturas es un criterio visual inicial; no fija unidades de motor ni la implementación de la prueba de visibilidad.

Al seleccionar un personaje se muestra discretamente su radio y se resaltan los aliados que lo potencian. El jugador debe poder anticipar cuándo entrar o salir del radio cambia sus opciones.

## 3. Bonificaciones iniciales

| Situación de una unidad | Ataque | Defensa | Inventario accesible |
|---|---|---|---|
| Sola | Normal. | Normal. | Propio. |
| Con un aliado cerca | +10 % de daño. | Recibe 10 % menos daño. | Propio y del aliado cercano. |
| Con dos o más aliados cerca | +15 % de daño. | Recibe 15 % menos daño. | Propio y de sus aliados directamente cercanos. |

El beneficio de combate alcanza su máximo con **tres personajes en total**: la unidad evaluada y dos aliados. Reunir a cuatro o más puede proporcionar acceso a más inventarios, pero no aumenta nuevamente ataque y defensa.

### Alcance del beneficio

- Ataque mejora el daño directo.
- Defensa reduce el daño recibido.
- El empuje conserva sus reglas.
- El tamaño de los cráteres conserva sus reglas.
- Caer fuera del mapa sigue eliminando a la unidad.

La formación fuerte continúa siendo vulnerable al desplazamiento y a la pérdida de apoyo. Debe precisarse todavía el tratamiento exacto del daño de caída y de zonas persistentes respecto de la reducción defensiva.

## 4. Inventario individual con acceso local

**Esta regla reemplaza la propuesta anterior de inventario compartido globalmente por el equipo.**

Cada personaje conserva sus objetos. Mientras esté dentro del radio directo de un aliado, puede utilizar los objetos de ese compañero además de los propios.

Ejemplo:

- La unidad A lleva un ladrillo y una bandera.
- La unidad B lleva una silla y un choripán.
- Si A y B cumplen las condiciones de proximidad, la unidad activa puede seleccionar cualquiera de esos objetos.
- Usar la silla de B descuenta una silla del inventario de B.

El stock inicial de la barra se reparte entre sus personajes. No se multiplica la cantidad de munición por la cantidad de unidades.

### Reglas de acceso

- Un objeto prestado conserva a su propietario y se descuenta de ese inventario al utilizarse.
- Compartir no copia munición ni agrega acciones.
- El préstamo se limita a vecinos directos.
- Al alejarse, desaparece el acceso a los objetos prestados.
- Si se seleccionó un objeto prestado y después la unidad salió del radio, debe elegirse otro antes de ejecutar la acción.
- Los consumibles siguen sus restricciones de fase y cantidad aunque provengan de un compañero.

### Sin cadenas a distancia

Si A está cerca de B y B está cerca de C, A **no** accede al inventario de C cuando C está fuera del radio de A. B no funciona como repetidor de inventarios.

La bonificación también se evalúa alrededor de cada unidad. Por lo tanto, personajes que parecen formar una cadena pueden tener distinta cantidad de vecinos y diferentes niveles de beneficio.

## 5. Actualización y ruptura de una formación

Las bonificaciones y el acceso cambian cuando las unidades se mueven o son desplazadas.

- Una silla puede sacar a alguien del radio de sus compañeros.
- Una explosión puede romper el apoyo y provocar una caída.
- El terreno puede separar a aliados que antes tenían una conexión directa.
- Una unidad aislada pierde el beneficio y el acceso a recursos que dependían de sus vecinos.

Agruparse concentra objetivos. Un ataque de área puede alcanzar a varios personajes y el bombo puede empujar a varios a la vez.

### Ejemplo de separación

Tres aliados están en una terraza y cada uno está dentro del radio de los otros dos. Todos reciben el máximo de bonificación y acceden a los tres inventarios.

Si una silla desplaza a uno fuera del alcance de ambos compañeros, el personaje desplazado pierde el beneficio y el acceso prestado. Si los otros dos continúan cerca, pasan al nivel de un aliado cercano.

## 6. Interfaz

La propuesta de presentación incluye:

- Radio discreto al seleccionar la unidad.
- Resaltado de aliados que cumplen las condiciones.
- Identificación del nivel actual de bonificación.
- Pequeño retrato del dueño en los objetos prestados.
- Actualización visible de los objetos disponibles cuando cambia la posición.
- Indicadores de efectos temporales relevantes.

La cámara amplia hace especialmente importante poder entender el beneficio y el inventario sin llenar todo el mapa de círculos y etiquetas.

## 7. Relación con turnos, entregas y consumibles

La formación conserva la regla de **una acción principal por turno**. Los personajes cercanos no atacan automáticamente ni reciben activaciones adicionales.

Una entrega pertenece al inventario del personaje que la recoge. El acceso de sus aliados depende de la proximidad. Las reglas de aparición y de consumibles están en [Power-ups y consumibles](power-ups-y-consumibles.md).

Los consumibles cumplen funciones diferentes de los beneficios de grupo: recuperar vida, modificar movilidad o ampliar la ayuda de puntería. La bolsita blanca agrega vulnerabilidad, que debe combinarse de manera explícita con la defensa de formación cuando se cierre la fórmula de daño.

## 8. Preguntas de balance

- ¿Conviene tanto agruparse que el jugador deja de disputar otras posiciones?
- ¿El radio permite leer claramente quién pertenece a la formación?
- ¿Una silla o una explosión ofrecen una respuesta eficaz a un grupo?
- ¿Compartir objetos agrega opciones sin hacer demasiado lenta la selección?
- ¿Salir a buscar una entrega vale la pérdida de apoyo?
- ¿El límite de beneficio con tres personajes evita una acumulación excesiva?

## 9. Decisiones abiertas

- Distancia exacta y punto del cuerpo usado para medir proximidad.
- Prueba de visibilidad entre unidades, incluyendo vallas y otras coberturas pequeñas.
- Momento exacto de evaluar ataque y defensa cuando el impacto también rompe la formación.
- Resolución de daño simultáneo para que el resultado no dependa del orden de procesamiento.
- Combinación aditiva o multiplicativa de defensa, vulnerabilidad y protección.
- Tratamiento del inventario de una unidad eliminada y posible recuperación de sus objetos.
- Selección y prioridad cuando varios vecinos tienen el mismo objeto.
- Valores definitivos de radio, bonificaciones y cantidades iniciales.

No se ha fijado silenciosamente ninguna de estas reglas. Deben resolverse al implementar o probar el sistema.

