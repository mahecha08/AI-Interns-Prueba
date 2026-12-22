# Qué contienen los CSV

## Forma de cada archivo

Hay 201 archivos. Cada uno cubre una ventana de tiempo (alrededor de una hora) y tiene solo dos filas: el encabezado y una fila de valores.

```
Plot name | metric (sf_metric)                  | Value Prefix | Value Suffix | Sun Feb 01 2026 06:59:40 ... | Sun Feb 01 2026 06:59:50 ... | ...
NOW       | synthetic_monitoring_visible_stores |              |              | 18647                        | 18846                        | ...
```

- Las cuatro primeras columnas son descriptivas y siempre dicen lo mismo.
- **Cada columna siguiente es un instante** (cada 10 segundos) y su celda es el valor en ese momento.
- A esto se le llama **formato ancho**. Para graficar y calcular conviene el **formato largo**: una fila por instante.

```
timestamp                  | value
2026-02-01T06:59:40-05:00  | 18647
2026-02-01T06:59:50-05:00  | 18846
```

## Qué encontramos al revisarlos

| Dato | Resultado |
|---|---|
| Instantes únicos | 67.141 |
| Rango | 2026-02-01 06:11:20 a 2026-02-11 15:00:00 (GMT-5) |
| Puntos repetidos entre archivos | 1.987, todos con el mismo valor |
| Valores | de 0 a 6.198.472 |
| Huecos principales | casi todas las noches, de 00:06 a 06:11 |
| Otros huecos | unos minutos sueltos y 8 de febrero de 19:00 a 19:59 |

## Cómo se manejan

1. Se leen los 201 archivos y se pasan a formato largo.
2. Los repetidos se unen. Si dos archivos dieran valores distintos para el mismo instante, el script falla en vez de escoger uno en silencio.
3. Se ordena por tiempo.
4. Los huecos **no se rellenan** con ceros. Falta de dato no significa cero tiendas.
5. Los valores en 0 que sí vienen en los archivos se conservan.

## Qué no sabemos

- **No hay datos por tienda.** Es un número agregado, así que no se puede filtrar por tienda ni ciudad.
- **La unidad no está confirmada.** El nombre sugiere "tiendas visibles" medidas por un monitoreo sintético, pero valores de millones no parecen un conteo de tiendas distintas.
- La curva diaria sube en el día (máximo típico hacia las 16:00) y es baja hacia las 06:00. Que eso refleje los horarios de las tiendas es una interpretación, no un dato.
