# Facturación · Remisiones

## Remisión México desde pedido

En **Facturación → Facturar**, busca un pedido autorizado y asignado. La
ventana muestra el ejercicio fiscal junto a **Fecha**. Precarga hoy en
horario de México si está dentro del periodo. Con el campo vacío o una
fecha fuera del ejercicio, **OK** queda deshabilitado hasta elegir una fecha
válida. La API vuelve a verificar el ejercicio al guardar.

Al buscar un pedido en USD, **Facturar de pedido** muestra la paridad vigente
de Empresa en MXN por USD. El comportamiento 58 abre **Tipo de cambio** para
confirmarla. Con el permiso **Monedas**, **Cambiar paridad** permite revisar y
confirmar un cambio en Empresa. Si la paridad cambia antes de guardar, pulsa
**Actualizar revisión**. La RQ conserva los precios, el IVA y los totales en
USD. **Auxiliar** muestra el cargo en MXN.

## Cancelar una remisión

En `/facturacion/:invoiceId`, **Cancelar remisión** está disponible para los
folios de remisión web, incluidas las RQ en USD, y para las FA históricas que la API identifica con
`cancellationAvailable: true`.

La ventana consulta la fecha, el cargo original en MXN y el pedido de origen. Si hay un
bloqueo, muestra el motivo que devuelve la API. Para cancelar, indica la
fecha dentro del periodo abierto, captura el motivo y confirma la operación.
Si el pedido admite regeneración, puedes marcar **Regenerar pedido**. La
ventana muestra el motivo cuando esa opción está bloqueada.

Al confirmar se actualizan la ficha, el pedido, los movimientos de
inventario y las consultas del cliente. El folio queda disponible con
**Ver cancelación**, que muestra la fecha y el motivo y enlaza al pedido
si se regeneró.

**Sellar** ofrece la simulación de timbrado para los folios FAW web que
habilite la API. La simulación se identifica con **Sin validez fiscal**.

En una FEW de QA o FQ habilitada, **Sellar** muestra los datos fiscales del
cliente, los conceptos de la factura y los usos de CFDI compatibles. Elige el
uso y pulsa **Timbrar en sandbox**. El panel muestra los datos por corregir
si el ERP detecta un error. Si el resultado está pendiente de confirmar,
**Consultar y reintentar** vuelve a consultar el folio guardado desde la misma
ventana. Al confirmar el timbrado de prueba aparecen el proveedor, el
UUID y **Descargar XML**. La cabecera de la ficha FEW muestra el estado
de timbrado incluso con **Sellar** cerrado. **Timbrado de prueba** identifica
el resultado del sandbox y el campo **CFD** conserva el código del documento.

**Imprimir** compone el PDF de la FEW timbrada en sandbox con la distribución
de **QCFDG88_33** de Omnis. El documento usa el logotipo de Tuvansa, QR,
emisor, receptor, conceptos, totales y sellos. El encabezado muestra el
nombre y domicilio de **Datos de la empresa** para México. El emisor fiscal
se lee del XML archivado. La leyenda **Sin validez fiscal** también se imprime.
Usa la barra del visor para imprimir o **Descargar PDF** para guardar el archivo.

## Liquidación camión

En **Facturación → Sumarios → Liquidación camión**, la ventana carga las
partidas y sucursales de una factura histórica de México. **Lee archivo**
agrupa las devoluciones por tipo y producto. En **Sucursales no entregadas**,
marca las que correspondan y pulsa **Calcula** para ver las cantidades A/B/C,
el importe de la lista, el porcentaje de pedidos, el porcentaje de tabla y
la comisión que devuelve la API. Al reemplazar o quitar el archivo, o al cambiar
una sucursal, vuelve a calcular con los datos elegidos. El cálculo es de consulta.

Después de **Calcula**, **Revisar liquidación** abre una vista previa con los
folios A/B/C, sus almacenes y partidas, y la comisión nominal por proveedor.
La revisión muestra la fecha, los folios existentes, los datos de catálogo
pendientes y el motivo que devuelve la API si el folio requiere atención.
Identifica los códigos de proveedor que se darán de alta al confirmar y
los beneficiarios a los que les falta un código.
Si cambias el archivo o las sucursales, vuelve a calcular antes de revisar.

Cuando la revisión habilite **Genera liquidación**, usa **Confirmar
liquidación** para registrar los movimientos. Si falla el envío, **Reintentar**
usa la misma clave mientras la revisión sea la misma. El comprobante muestra
los folios generados y los importes con signo de cuentas por cobrar y por
pagar, e identifica los proveedores creados en esa operación. Puedes
volver a abrirlo desde **Liquidación camión**.
