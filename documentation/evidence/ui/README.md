# Evidencia de la exploración manual de UI

Evidencia de los defectos documentados en [manual-exploration-ui.md](../../manual-exploration-ui.md).

## UI-01: "Item total" con error de coma flotante

- [UI-01-01-overview-6-items-ok.png](UI-01-01-overview-6-items-ok.png): Overview con los 6 productos; Item total correcto ($129.94).
- [UI-01-02-overview-without-backpack.png](UI-01-02-overview-without-backpack.png): sin Backpack; Item total $99.94999999999999.
- [UI-01-03-overview-without-bike-light.png](UI-01-03-overview-without-bike-light.png): sin Bike Light; Item total $119.94999999999999.
- [UI-01-04-overview-without-bolt-tshirt.png](UI-01-04-overview-without-bolt-tshirt.png): sin Bolt T-Shirt; Item total $113.94999999999999.
- [UI-01-05-case-a-fail.png](UI-01-05-case-a-fail.png): caso A, sin Onesie y con la Red T-Shirt agregada primero; Item total $121.94999999999999.
- [UI-01-06-case-b-ok.png](UI-01-06-case-b-ok.png): caso B, sin Onesie y en orden de inventario; Item total $121.95.
- [UI-01-07-overview-minimal-bike-light-fleece.png](UI-01-07-overview-minimal-bike-light-fleece.png): caso mínimo Bike Light + Fleece Jacket; Item total $59.980000000000004.
- [UI-01-08-overview-minimal-fleece-onesie.png](UI-01-08-overview-minimal-fleece-onesie.png): caso mínimo Fleece Jacket + Onesie; Item total $57.980000000000004.
- [UI-01-09-receipt-pdf-correct-amount.png](UI-01-09-receipt-pdf-correct-amount.png): captura del recibo PDF de la misma orden, con Item total $59.98.
- [UI-01-10-receipt.pdf](UI-01-10-receipt.pdf): recibo descargado con "Generate PDF order".
- [UI-01-video-exploration.mp4](UI-01-video-exploration.mp4): video de las combinaciones de productos (ver tabla).
- [UI-01-video-minimal-console-receipt.mp4](UI-01-video-minimal-console-receipt.mp4): en incógnito con la consola abierta: Bike Light + Fleece Jacket → Overview con el error → Finish → Generate PDF order → recibo con $59.98.

### Tabla de minutos de UI-01-video-exploration.mp4

"Falta" es el producto que se quitó de los 6 del inventario.

| Minuto | Falta | Item total | Tax | Total | Resultado |
|---|---|---|---|---|---|
| 0:25 | Ninguno | $129.94 | $10.40 | $140.34 | ✅ |
| 0:50 | Backpack | $99.94999999999999 | $8.00 | $107.95 | ❌ |
| 1:15 | Bike Light | $119.94999999999999 | $9.60 | $129.55 | ❌ |
| 1:45 | Bolt T-Shirt | $113.94999999999999 | $9.12 | $123.07 | ❌ |
| 2:08 | Fleece Jacket | $79.95 | $6.40 | $86.35 | ✅ |
| 2:30 | Onesie (caso A) | $121.94999999999999 | $9.76 | $131.71 | ❌ |
| 2:51 | Red T-Shirt | $113.95 | $9.12 | $123.07 | ✅ |
| 3:10 | Onesie (caso B) | $121.95 | $9.76 | $131.71 | ✅ |

## UI-02: el carrito persiste al cambiar de usuario

- [UI-02-01-login-standard-user.png](UI-02-01-login-standard-user.png): login con standard_user.
- [UI-02-02-cart-with-2-items.png](UI-02-02-cart-with-2-items.png): carrito con 2 productos.
- [UI-02-03-logout-menu.png](UI-02-03-logout-menu.png): Logout desde el menú lateral.
- [UI-02-04-login-problem-user.png](UI-02-04-login-problem-user.png): login con problem_user en el mismo navegador.
- [UI-02-05-cart-persists-problem-user.png](UI-02-05-cart-persists-problem-user.png): problem_user ve el carrito de standard_user.
- [UI-02-06-localstorage-cart.png](UI-02-06-localstorage-cart.png): el carrito sigue en localStorage.

## UI-03: Reset App State no actualiza los botones

- [UI-03-01-two-items-added.png](UI-03-01-two-items-added.png): 2 productos agregados desde el inventario.
- [UI-03-02-reset-buttons-still-remove.png](UI-03-02-reset-buttons-still-remove.png): después de Reset App State, los botones siguen en "Remove".
- [UI-03-03-after-reload.png](UI-03-03-after-reload.png): después de recargar, los botones vuelven a "Add to cart".

## UI-04: el checkout acepta campos con solo espacios

- [UI-04-01-product-added.png](UI-04-01-product-added.png): producto agregado al carrito.
- [UI-04-02-cart.png](UI-04-02-cart.png): carrito antes del checkout.
- [UI-04-03-spaces-entered.png](UI-04-03-spaces-entered.png): First Name, Last Name y Zip/Postal Code con solo espacios.
- [UI-04-04-overview-accepted.png](UI-04-04-overview-accepted.png): el formulario se acepta y se llega a Checkout Overview.
- [UI-04-05-order-complete.png](UI-04-05-order-complete.png): la orden se completa.
- [UI-04-06-receipt-empty-ship-to.png](UI-04-06-receipt-empty-ship-to.png): recibo PDF con la sección SHIP TO vacía.
