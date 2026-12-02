# Clubes de Argentina: Primera y ascenso

Relevamiento producido durante la conversación de diseño de **Guerras Bravas**. Reúne clubes, categorías de la temporada 2026, colores y descripciones de camisetas para consultar la identidad visual de posibles equipos.

**Fecha de consulta del relevamiento:** 2 de diciembre de 2026. Esta incorporación al repositorio conserva los entregables existentes y verifica su consistencia interna; no actualiza las fuentes web.

## Archivos

| Archivo | Contenido y uso |
|---|---|
| [equipos_argentina_primera_ascenso_2026.xlsx](equipos_argentina_primera_ascenso_2026.xlsx) | Libro de consulta con las hojas `Clubes` y `Alcance`. Incluye 414 filas de clubes, filtros e hipervínculos a las fuentes principales. |
| [equipos_argentina_primera_ascenso_2026.csv](equipos_argentina_primera_ascenso_2026.csv) | Tabla UTF-8 de 414 clubes con encabezados en español y referencias adicionales. Útil para importar o comparar datos. |
| [equipos_argentina_primera_ascenso_2026.json](equipos_argentina_primera_ascenso_2026.json) | Consolidado estructurado original: lista `clubes` y metadatos `resumen`. Conserva arrays de categorías y fuentes, identificadores de este relevamiento y observaciones. |
| [equipos_argentina_primera_ascenso_2026.txt](equipos_argentina_primera_ascenso_2026.txt) | Lectura por categoría con descripciones y fuentes. Tiene 415 entradas porque una institución participa en dos torneos. |
| [manifest.json](manifest.json) | Tamaños, hashes SHA-256, procedencia de las cuatro copias y resultados del cotejo entre formatos. |

Los cuatro archivos de datos son copias idénticas, byte por byte, de los entregables de la conversación. El JSON de origen se llamaba `clubes_consolidados_colores.json`; solo cambió el nombre del archivo al incorporarlo.

## Alcance

El listado cubre **fútbol 11 masculino** de Primera División y las nóminas 2026 de los torneos de ascenso de AFA y del Consejo Federal. Incluye siete categorías:

| Categoría | Participaciones | Fuente de la nómina utilizada |
|---|---:|---|
| Liga Profesional | 30 | [Fixture de la temporada 2026](https://www.ligaprofesional.ar/notas/primera/2025/12/11/fixtures-de-la-temporada-2026/) |
| Primera Nacional | 36 | [AFA: fixture de la temporada 2026](https://www.afa.com.ar/11256/posts/primera-nacional-fixture-para-la-temporada-2026) |
| Primera B | 22 | [AFA: sorteo de la temporada 2026](https://www.afa.com.ar/campeonatos/posts/primera-b-se-realizo-el-sorteo-para-la-temporada-2026) |
| Torneo Federal A | 37 | [AFA: reglamento 2026](https://assets1.afa.com.ar/2026/BOLETINES/14-REGLAMENTO-FEDERAL-A-2026-14.04.26.pdf) |
| Primera C | 28 | [AFA: fixture de la temporada 2026](https://www.afa.com.ar/es/posts/primera-c-fixture-para-la-temporada-2026) |
| Torneo Promocional Amateur | 17 | [AFA: reglamento 2026](https://assets1.afa.com.ar/2026/BOLETINES/Boletin-Especial-6896---Reglamento-del-Torneo-Promocional-Amateur-2026.pdf) |
| Torneo Regional Federal Amateur | 245 | [Nómina final de equipos habilitados](https://ascensodelinterior.com.ar/noticias/36571/listado-con-245-equipos-habilitados-para-disputar-el-torneo-regional-federal-amateur-2026/) |
| **Total** | **415** | **414 instituciones únicas** |

**Estrella del Sur (Alejandro Korn)** aparece en Primera C y en el Regional Federal Amateur. Se conserva una sola fila de institución en JSON, CSV y XLSX, con ambas categorías. El TXT la muestra dentro de cada torneo. La doble participación también está documentada en [la referencia incorporada al relevamiento](https://alsurweb.ar/futbol-se-enciende-la-ilusion-federal-la-liga-metropolitana-dice-presente-en-el-arranque-del-torneo-regional-amateur/).

El Regional usa la nómina final de 245 clubes publicada el 30 de agosto de 2026, cotejada con el fixture durante la investigación original. Excluye las renuncias anteriores al inicio según ese relevamiento.

### Límites del registro

- Las ligas locales quedan fuera del alcance. Este archivo no representa todos los clubes que existen en Argentina.
- Las categorías corresponden a la temporada **2026**. No anticipan la asignación de 2027 después de ascensos y descensos.
- Los nombres son denominaciones deportivas, con localidad cuando hace falta distinguir homónimos. No constituyen un padrón de razones sociales.
- Los campos de localidad o provincia que permanecen vacíos en JSON no se completaron por inferencia.

## Cobertura de colores y camisetas

| Cobertura | Clubes |
|---|---:|
| Total de clubes únicos | 414 |
| Colores documentados | 375 |
| Descripción de camiseta disponible | 317 |
| Colores disponibles, diseño de camiseta pendiente | 58 |
| Colores y diseño por verificar | 39 |

Las 317 descripciones se componen de **258 descripciones documentadas** y **59 referencias gráficas**. Los **153 clubes** de Liga Profesional, Primera Nacional, Primera B, Federal A y Primera C tienen descripción de camiseta en este corte.

### Estados de verificación

| Estado | Cantidad | Significado |
|---|---:|---|
| `Descripción documentada` | 258 | La referencia procede de una fuente textual o documental identificada. |
| `Referencia gráfica` | 59 | La descripción se apoya en una imagen identificada de la camiseta; puede tratarse de una representación secundaria. |
| `Parcial (colores)` | 58 | Hay colores documentados, pero el patrón o diseño queda pendiente. |
| `Por verificar` | 39 | La información reunida no permite confirmar los datos visuales. |

El campo de verificación distingue el tipo de evidencia. La presencia de una URL no convierte automáticamente una fila pendiente en una descripción confirmada. Los marcadores de imagen no disponible no se usaron como camisetas.

### Qué describe una camiseta

Se registra la **camiseta titular tradicional** o un modelo local histórico identificado en su fuente. El archivo no es un catálogo comercial exacto de las camisetas vendidas o usadas en 2026.

La descripción corresponde a jugadores de campo. No incluye de forma exhaustiva pantalones, medias, indumentaria de arquero, patrocinadores, marcas ni todas las alternativas. Los nombres de colores son descriptivos: **no son especificaciones oficiales Pantone, RGB o hexadecimales**. El tono y la distribución de colores pueden variar según la temporada.

## Campos del CSV y su correspondencia en JSON

| CSV | JSON | Descripción |
|---|---|---|
| `Club` | `club_disambiguado` | Nombre deportivo que distingue la institución. |
| `Categorías 2026` | `categorias` | Categorías del corte; JSON las conserva como array. |
| `Ámbito` | `ambito` | Etiqueta de alcance del registro. |
| `Colores del club` | `colores` | Colores descriptivos o marcador de verificación pendiente. |
| `Camiseta titular tradicional` | `camiseta_titular` | Descripción visual documentada o marcador pendiente. |
| `Patrón` | `patron` | Patrón de diseño: rayas, franja, diagonal, lisa con detalles u otra descripción. |
| `Verificación` | `estado_verificacion` | Estado normalizado de evidencia. |
| `Observaciones camiseta` | `observacion` | Aclaraciones y límites específicos de la fila. |
| `Fuente camiseta` | `fuente_camiseta_url` | Referencia principal de los datos visuales. |
| `Fuentes adicionales camiseta` | `fuentes_camiseta_urls` | Referencias posteriores a la principal; el array JSON contiene también la principal. |
| `Temporada` | `temporada` | Temporada de pertenencia a las categorías. |
| `Fuente categoría` | `fuente_url` | Referencia principal de la categoría. |
| `Fuente adicional categoría` | `fuentes_urls` | Referencias posteriores a la principal; el array JSON incluye la principal. |

JSON también conserva `club`, `localidad`, `provincia`, `categoria`, `nota`, `id`, `estado_verificacion_original` y `fecha_consulta_camiseta`, además de los metadatos de `resumen`. `categoria` es la categoría principal heredada; para conocer todas las pertenencias hay que usar `categorias`. El `id` identifica una fila dentro de este relevamiento, no es un identificador oficial de AFA.

Para importar datos estructurados, conviene usar los arrays del JSON y conservar el estado de verificación junto con cada descripción. Los textos `Por verificar` representan datos pendientes, no un color o un diseño válido.

## Fuentes de identidad visual

Cada fila lleva su referencia concreta. La investigación original usó estatutos y sitios de clubes, presentaciones de indumentaria, CIHF, RSSSF, prensa, Wikipedia, Fútbol Interior y catálogos históricos. Las referencias gráficas secundarias quedan identificadas por el estado y las observaciones.

XLSX enlaza la fuente principal de camiseta y de categoría desde las columnas `Fuente` y `Nómina`. CSV, JSON y TXT conservan las referencias adicionales cuando existen. El registro debe leerse con sus observaciones y no como una confirmación homogénea de todas las filas.

## Verificación de la incorporación

El cotejo registrado en [manifest.json](manifest.json) comprobó:

- Copias idénticas de los cuatro archivos de datos mediante SHA-256.
- 414 nombres disambiguados e identificadores únicos en JSON.
- Coincidencia de las 414 filas y los 13 campos del CSV con el JSON.
- Coincidencia de las 414 filas del XLSX con los campos compartidos del CSV y de los **816 hipervínculos** de fuente presentes.
- Coincidencia de colores, descripción, patrón y estado en las **415 entradas** del TXT.
- Correspondencia de las siete cantidades por categoría y los cuatro estados de verificación con el resumen original.

Solo hay diferencias de presentación previstas: XLSX une las dos categorías de Estrella del Sur con ` + ` y CSV con ` / `; TXT repite esa institución dentro de sus dos torneos. No se detectaron discrepancias semánticas entre los formatos.

## Uso en Guerras Bravas

El relevamiento aporta nombres, colores y patrones para explorar la identidad visual de los equipos. No define estadísticas, habilidades, inventarios ni una selección aprobada de clubes jugables. Los datos pendientes deben conservarse como pendientes hasta que exista una fuente que los resuelva.

Volver al [inicio del repositorio](../../README.md).
