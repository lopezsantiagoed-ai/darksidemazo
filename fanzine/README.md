# Taller de fanzines

Un taller para escribir, armar e imprimir fanzines entre dos o más personas. Funciona en el navegador, sin instalar nada y sin internet.

**Para usarlo:** abrí `taller-fanzine.html` con doble clic (Chrome o Edge recomendados). Es un solo archivo y se puede pasar por mail o WhatsApp.

## Cómo se trabaja

1. **Guion.** Capítulos y piezas en el orden de la historia, con responsable y estado. El texto se escribe acá.
2. **Consignas.** Un mazo que cruza dimensión, forma y gesto. Se edita entero y lo que sale se guarda en el guion.
3. **Mesa.** "Armar páginas" lleva una pieza a la mesa y suma páginas hasta que entre el texto. Fotos, dibujos y recortes se arrastran, se pegan o se eligen. La tijera corta a mano alzada; el tratamiento "Serigrafía" pasa cualquier imagen a trama en una tinta.
4. **Imprenta.** Cuadernillo abrochado, mini de una hoja o páginas sueltas con marcas de corte. También separa las tintas para serigrafía o riso.

## Trabajar de a dos

Cada quien tiene su copia, guardada en su navegador. **Bajar archivo** genera un `.fanzine` con todo adentro, y **Traer archivo** muestra qué páginas y textos cambiaron para elegir cuáles sumar. No es edición simultánea: si los dos tocan la misma página, queda la versión que elijas. Bajá el archivo seguido, también como respaldo.

## Atajos

Doble clic para escribir o recortar, Supr para borrar, Ctrl+Z / Ctrl+Y, Ctrl+C / Ctrl+V, Ctrl+D para duplicar, `[` y `]` para el orden, flechas para mover (con Shift, 5 mm), Alt para arrastrar sin imán, Shift para sumar a la selección, Ctrl+rueda para acercar, Re Pág / Av Pág para cambiar de pliego.

## Código

HTML, CSS y JavaScript sin dependencias. `index.html` carga `js/` y `css/`; después de un cambio, `node empaquetar.mjs` regenera `taller-fanzine.html`.

    node pruebas/imposicion.cjs   # orden de páginas en el papel
    node pruebas/taller.cjs       # recorrido en el navegador, necesita Playwright

Las tipografías embebidas tienen licencia SIL Open Font License 1.1: Anton, Abril Fatface, EB Garamond, Courier Prime, Work Sans y Reenie Beanie. Los dibujos son propios del taller.
