# Validación del pase al piloto

Registra la fecha, la URL del piloto, el SHA completo de la API y del frontend
validados en desarrollo y la revisión de Docker y Hosting que realmente atiende
la URL. Comprueba el directorio y la rama de los procesos locales en 3000 y 5173
y la URL de API desde el navegador. Usa `tuvansa_erp_local` para desarrollo
y `tuvansa_erp` para el piloto en Ubuntu. Verifica el origen de la
configuración privada de Factura Digital en la API.

Valida en desarrollo antes del merge a `development`. Después del merge,
despliega inmediatamente la API por SSH en Ubuntu y publica el frontend en
Firebase en el mismo pase. Confirma las revisiones desde la URL pública.

## Matriz por módulo, acción, rol y multicía

Usa el [mapa de vistas, controles y endpoints](endpoint-map.md) para desglosar
cada fila en una por acción visible, rol o grupo efectivo y multicía
habilitada en desarrollo. Añade las acciones de las fichas y reportes que
publique el candidato y comprueba también el bloqueo para el rol sin permiso.
Usa el código real de la multicía, el permiso efectivo y el almacén aplicable.
Incluye resultados de otras compañías cuando cambien los permisos, tipos de
movimiento, fechas o referencias. Conserva una fila para cada combinación
aplicable con evidencia de ambos entornos.

| Módulo | Acción | Rol o permiso de referencia | Multicía inicial | Resultado esperado |
| --- | --- | --- | --- | --- |
| Inicio y multicía | Ingresar, seleccionar compañía, cambiar de compañía, abrir vínculo directo, cerrar sesión | Usuario web | México y cada compañía habilitada | Sesión, permisos y contexto correctos por pestaña |
| Datos Generales | Buscar y consultar Empresa, catálogos, Comportamientos, tipos y usuarios | Usuario con acceso de consulta | México y referencias compartidas | Fichas, filtros y restricciones correctos |
| Datos Generales | Alta, Cambio, Duplica y Baja de catálogos y tipos donde aplique | Mantenimiento de catálogos, `ECIA#4/37` o `ECIA#4/38` para tipos | México | Ficha guardada, revisión y referencias verificadas después de cada acción |
| Datos Generales | Cambiar Empresa, Comportamientos, usuarios y permisos de grupo | Administrador autorizado para la pantalla | México | La siguiente consulta y los módulos consumidores reflejan el cambio; comprobar revocación donde aplique |
| Pedidos | Nuevo pedido, seleccionar almacén, guardar y buscar por folio | Capturista con `WEB_SALES_MX_CAPTURE` | México | Abre captura, usa fecha y serie efectivas y reabre como Pedido con precio de lista |
| Pedidos | Buscar, consultar ficha, auxiliares, comentarios, partidas e imprimir | Usuario de Pedidos con acceso a la acción | México | Coinciden el documento, los filtros, las partidas y los vínculos |
| Pedidos | Editar, Duplicar, Cotiz, Autorizar, desautorizar, asignar y Eliminar cuando aplique | Editor, autorizador con `MPED5` y responsable de asignación o baja según la acción | México | Recarga confirma estado, cantidades, folio y restricciones antes y después de operar |
| Facturación | Buscar, consultar, imprimir y editar piezas cuando aplique | Usuario autorizado de Facturación | México | Se conservan la ficha, el formato y los datos de partidas |
| Facturación | Facturar, cancelar remisión y convertir Tiket > Factura | Facturista o responsable de cancelación con permiso | México | Comprueba cantidades, serie destino, vínculos de pedido/remisión/factura, existencias y saldo |
| Facturación | Sellar en sandbox, recuperar resultado y descargar XML | Facturista con permiso y folio FQ habilitado | México | La API usa Factura Digital sandbox y la ficha conserva el resultado |
| Facturación | Calcular, revisar y generar liquidación de camión | Usuario con `EFACT#13/76` | México | Revisión y comprobante de devoluciones, proveedores, sucursales y documentos vinculados |
| Órdenes de compra | Alta, buscar, consultar, cambiar, autorizar o confirmar, cotizar y cancelar o dar de baja cuando aplique | Capturista, comprador o autorizador según la acción | México y cada compañía habilitada | Tipo, almacén, autorización, comportamiento 68 y cantidades abiertas |
| Recepciones | Alta desde la orden, buscar, consultar, modificar y cancelar | Capturista con `WEB_REC_MX_CAPTURE` o responsable con permiso | México y cada compañía habilitada | Entrada de almacén, saldo y pendientes de orden; contrapartida al cancelar |
| Inventarios | Buscar, consultar, dar de alta, cambiar y dar de baja producto cuando aplique | Consulta o mantenimiento de Inventarios | México y cada compañía habilitada | Ficha, restricciones, almacén, lista, clasificación y kardex |
| Inventarios | Capturar, consultar, imprimir y cancelar movimientos | Capturista o responsable de Inventarios | México y cada compañía habilitada | Folios, almacenes, existencias y capas PEPS según el tipo |
| Cuentas por cobrar | Alta, Cambio, Baja, Bloquear, buscar, consultar y Verifica fiscal | Operador de clientes o consulta fiscal con permiso | México y cada compañía habilitada | Ficha, elegibilidad, saldo y proveedor fiscal efectivo |
| Cuentas por cobrar | Cobrar, consultar y revertir un cobro cuando aplique | Responsable de cobranza | México y cada compañía habilitada | Saldo, aplicaciones y pólizas originales o compensatorias |
| Cuentas por pagar | Alta, Cambio, Baja, buscar, consultar, clasificar y mantener eventos o contactos | Operador de proveedores | México y cada compañía habilitada | Recarga confirma ficha y referencias; filtros y consultas conservan alcance |
| Cuentas por pagar | Paga, consultar y revertir cuando aplique | Responsable de pagos | México y cada compañía habilitada | Saldo, aplicación, movimiento bancario y póliza |
| Bancos | Alta, Cambio, Baja, busca, consulta, conciliación, impresión y traspasos | Operador de Bancos o usuario de consulta según la acción | México y cada compañía habilitada | Cuenta, conciliación, saldos, cargos, abonos y pólizas relacionadas |
| Contabilidad | Buscar, consultar, dar de alta, editar, duplicar, aplicar o reversar donde aplique | Operador o responsable de pólizas según la acción | México y cada compañía habilitada | Vigencia, asientos, auxiliares y balance de la póliza |
| Reportes de cada módulo | Buscar, filtrar, consultar, exportar e imprimir según el reporte | Usuario con permiso del reporte | México, compañías habilitadas y consolidado cuando aplique | Filtros, rango, alcance, cifras y formato corresponden a lo solicitado |

Usa este formato para registrar cada ejecución. Una prueba previa se puede citar
como antecedente con sus versiones y entorno. Marca como pendiente toda ejecución
que todavía se requiera en el candidato.

| Módulo y vista | Acción | Rol y permiso | Multicía y almacén | Desarrollo | URL piloto | Evidencia y estado |
| --- | --- | --- | --- | --- | --- | --- |
| Pedidos | Nuevo pedido → seleccionar Almacén | Capturista con `WEB_SALES_MX_CAPTURE` | México, almacén efectivo | Pendiente | Pendiente | Registrar código del almacén y tipo de movimiento |
| Pedidos | Documento → Pedido → Comentarios → OK | Capturista con `WEB_SALES_MX_CAPTURE` | México, almacén efectivo | Pendiente | Pendiente | Registrar folio, tipo, cantidad y precio de lista |
| Pedidos | Buscar pedido → abrir el folio guardado | Capturista con acceso de lectura | México, almacén efectivo | Pendiente | Pendiente | Verificar ficha y partida después de consultar |

## Cómo comprobar cada acción

- Ejecuta la acción en desarrollo y en la URL piloto mediante Playwright. Usa
  REA para registrar la ruta, el control visible, la respuesta de red y el
  resultado observado. Guarda referencias a la evidencia y evita exponer datos
  sensibles en reportes, trazas o capturas versionadas.
- Haz las pruebas de escritura en las dos bases web oficiales con cuentas
  existentes. Para altas y cambios, guarda y reabre por clave o folio. Para
  corregir la prueba, usa la acción de Cambio, Baja o Cancelar correspondiente
  en OMNIS y consulta el nuevo estado, los movimientos, saldos, pólizas y
  documentos relacionados. Comprueba los casos permitidos y bloqueados por
  permisos, comportamientos, fecha, almacén, tipo o conversión.
- Para Factura Digital, coteja el proveedor sandbox, el folio autorizado y un
  resultado persistido que se pueda volver a consultar. En el ERP, comprueba
  **Facturación → Sellar** y vuelve a abrir la factura. Registra la versión
  del servicio y el resultado sin incluir configuración privada ni llaves.
- Registra **Conforme**, **Falla** o **Pendiente** para cada entorno. El pase
  queda pendiente ante una acción que funciona en desarrollo y falla en el
  piloto, o ante una combinación aplicable sin verificar.

## Comprobación del 16 de diciembre de 2026

La API local en `3000` y Vite en `5173` se ejecutaron desde los repositorios
principales en `fix/piloto-paridad-desarrollo`. Se comprobó la respuesta de
`/health` y el proxy de Vite. Playwright comprobó que una visita sin sesión a
`/pedidos` abre el formulario de ingreso. REA observó ese formulario
(`ev_d96fe1af2106ebc7af9c393d2aa9e5850f5592d805c2cc744d924d9974928487`).
Las revisiones de partida fueron
`04ea78602cd6412a6f4836e3ff81cc9d204b0e83` (API) y
`d2e42f3648b62f4fc196246c12e3c52f4a82b68c` (frontend).

La [URL piloto](https://tuvansa-erp.web.app) sirvió Hosting
`3f9110dc2f5003e4`, asociado a
`0652a2d46100a59ce18bb04a7ac4f9124154c76b` en el registro del pase del 15 de
diciembre. El navegador cargó `index-D-8zSemF.js` y llamó a la API del piloto,
cuya imagen activa correspondía a
`5b807a684fb3809ce977a4766d826d10a4ba15cd`. El registro anterior documenta
70 consultas en QA y el cotejo de las siete sucursales. Esas revisiones
desplegadas incorporan cambios posteriores a los SHA de partida locales.

| Módulo y vista | Acción | Rol y permiso | Multicía y almacén | Desarrollo | URL piloto | Evidencia y estado |
| --- | --- | --- | --- | --- | --- | --- |
| Datos Generales | Buscar, duplicar y volver a consultar FQ, RQ y PQ | Administrador de catálogos, `ECIA#4/37` | México | Pendiente | Conforme | Playwright verificó las tres altas y sus destinos. Se conservaron los consecutivos previamente usados. |
| Pedidos | Nuevo pedido → seleccionar Almacén | Capturista de grupo 16, `WEB_SALES_MX_CAPTURE` | México, 15 | Pendiente | Conforme | Playwright reprodujo `409 ORDER_TEST_MOVEMENT_REQUIRED`. Tras preparar el catálogo, obtuvo 200 y seleccionó el almacén 15 con el tipo PQ. |
| Pedidos | Guardar y reabrir por folio | Capturista de grupo 16, `WEB_SALES_MX_CAPTURE` | México, 15 | Pendiente | Conforme | Playwright comprobó el alta 201 y la consulta 200 de `PQ000003` como Pedido, con una unidad a precio de lista. REA observó la ficha reabierta (`ev_61fb1f87981bf0ebd9502b1ff2b8a1a93d002194c70eda5a5f07d07e3f449812`). |
| Facturación | Verificar Factura Digital desde Sellar | Facturista autorizado | México | Pendiente | Pendiente | La API indica entorno sandbox y el timbrado está deshabilitado. La llave privada sandbox y el folio habilitado estaban ausentes del proceso activo. |

PROSCAI/OMNIS de German Pruebas mostró en vivo la ficha de Pedidos. El recorrido
nativo de **Nuevo → Almacén → Captura → Comentarios** se cotejó con la evidencia
previa de `orders-create-sql-new-version.md` del backend. La ejecución nativa
completa y las demás combinaciones de la matriz quedan pendientes para este pase.

## Tipos de movimiento de Ventas de México · 16 de diciembre de 2026

La API en `127.0.0.1:3000` y Vite en `127.0.0.1:5173` sirvieron los dos
repositorios principales en `feat/mexico-sales-movement-types`. Las
escrituras se hicieron en PostgreSQL 17 local, bases
`mexico_sales_catalog_qa` y `mexico_sales_catalog_qa_final`, puerto `56489`.
Las referencias procedieron de
la copia aislada German Pruebas, verificada por servidor y base en
`127.0.0.1:33327`, mediante consultas de lectura.

| Vista | Rol | Desarrollo aislado | Piloto |
| --- | --- | --- | --- |
| Tipos de movimiento | Administrador con Cambio | Playwright guardó ZQ como tipo de Pedido de México. El reintento devolvió el mismo recibo. Captura recibió 403 al intentar asignar. El catálogo rechazó FA de Pedidos por ocupar una clave de OMNIS. | Pendiente de publicación |
| Pedido, remisión y factura de prueba | Capturista, autorizador, facturista | Playwright y las consultas de reapertura verificaron `PQ000013 → RQ00052 → FQ001201` y `ZQ000026 → ZR00101 → ZF00201`, pendientes de timbrar. Cada circuito registró dos piezas a $150 MXN, $48 de IVA, $348 de saldo, un cargo y una salida de dos piezas. La remisión y la factura conservaron el mismo ID. | Pendiente de publicación |
| Captura y duplicación | Capturista | Se rechazó un borrador abierto con el tipo anterior. Dos guardados simultáneos obtuvieron folios distintos. Duplicar guardó `ZQ000029` y repitió el comprobante con la misma solicitud. El capturista recibió 403 al autorizar y el facturista recibió 403 al abrir las opciones de captura. | Pendiente de publicación |
| Facturar de pedido y Tiket > Factura | Facturista con `MFACT2` y `MFACT86` | Capturista y autorizador recibieron 403 para remitir. El capturista recibió 403 para convertir. Cambio del catálogo estableció **Convertir a** en un tipo con inventario incompatible y el panel identificó el campo. Una confirmación con la vista anterior devolvió 409. Tras restaurar ZF, la conversión conservó un cargo y una salida. Los reintentos de remisión y factura devolvieron los comprobantes originales. | Pendiente de publicación |
| Sellar con Factura Digital | Facturista | La API principal cargó la configuración privada local en modo sandbox. El proceso de QA reportó llave sandbox y folio habilitado ausentes. El ensayo llegó a factura pendiente de timbrar. | Pendiente de credenciales sandbox y de publicación |

La repetición con el build final emitió
`PQ000012 → RQ00052 → FQ001201` y
`ZQ000026 → ZR00101 → ZF00201` en `mexico_sales_catalog_qa_final`, con
los mismos importes y efectos. Dos asignaciones simultáneas con la misma
revisión devolvieron un 200 y un 409.

REA observó el catálogo web y los controles **Usar como tipo de pedido de
México** y **Convertir a** en
`ev_6b137e9c025453d7c2343edd91b92cbf96455aac0a42d9472b4240e9143b2a79`.
Al reabrir **Tiket > Factura** observó ambos folios pendientes de timbrar,
`FQ001201` en `ev_3740d367925c4c2c27d929596f63b876d0fbec33a6ead7495498bb3a9841d674`
y `ZF00201` en `ev_56e88322f10aacf293b400834759997460c0406dcb150d61c93d8504f43f46f7`.
La consulta en vivo de German Pruebas confirmó `P` en México, `FA` como
tipo de Factura de la empresa y `FE` en **Convertir a** de `FA`. La secuencia
nativa y los permisos se cotejaron con los procedimientos de German Pruebas
ya exportados. La conexión directa por ODBC de 32 bits confirmó el servidor
`33327`. El primer intento de abrir el escritorio contra esa copia devolvió
`SQL LOGIN-7` al establecer la conexión DSN.

Para el cotejo visual, el operador abrió directamente
`C:/PROSCAI/proscai_German - pruebas.LBR`. Se confirmó el archivo cargado
en OMNIS y la conexión local en el puerto `3306`. La sesión llegó a
**Usuario** sin el aviso de clave de apertura. En esa ventana, **Cancelar**
mostró **Seleccion de multicia**. Un doble clic en **MEXICO** abrió TUVANSA
con UBI 0. **Proscai → Datos Generales** mostró `FA` en **Factura**.
En **Datos generales → Catalogos → Tipos de movimiento**, **Encuentra**
abrió la ficha `FA` con **Convertir a** igual a `FE`, IVA normal de
16 %, salida de inventario y cargo a cuentas por cobrar. La observación
se hizo desde Win32. Las capturas privadas están en el backend bajo
`captures/ui/20261216-german-visual-*`. Las escrituras de prueba se
ejecutaron en la base aislada.

## Candidato para Ventas México · 16 de diciembre de 2026

Las ramas locales `release/mexico-sales-pq-rq-fq` integran las revisiones
validadas de Ventas México con las revisiones activas del piloto. Los dos
historiales parten de `integrate/erp-consolidado`. Incorporar las revisiones
del piloto conserva el alcance por sucursal, el histórico PostgreSQL y la
carga de pantallas de la versión publicada.

| Componente | Rama de Ventas validada | Piloto observado | Código del candidato |
| --- | --- | --- | --- |
| API | `a19cc279bca3c1fd13dd33298ee2162b819de326` | `5b807a684fb3809ce977a4766d826d10a4ba15cd` | `e46d71e289851ba489034534dd3ba6e214f93c03` |
| Frontend | `2ff29becbf46b61b1df0c2a932ab0e87ccbffad4` | `0652a2d46100a59ce18bb04a7ac4f9124154c76b` | `59b3cb6e54efe02a3cf5ca87869db5208686266e` |

El build del candidato frontend generó `index-rxXvQOcu.js` para la
configuración de Hosting del piloto.

El contenedor activo está saludable. Su imagen tiene ID
`sha256:1636d8b57dc7809433e6955266087fa2390de435a343cceae548b0e11334aa1d`.
Firebase confirmó la versión de Hosting `3f9110dc2f5003e4` en el canal
`live`. Playwright y REA comprobaron desde el piloto que `/pedidos`
redirige a `/ingresar`, carga `index-D-8zSemF.js` y consulta
`/tuvansa-erp-api/api/session` con respuesta 200.
Evidencia REA `ev_98c6da434a113bbbbbac6a74a9985c04aa728f5bc5a75dcd53bdd976cee3a2e3`.

### Configuración activa en el piloto

La conexión desde la API activa confirmó PostgreSQL 17 en `tuvansa_erp`
mediante una transacción de sólo lectura. La API lee el histórico desde
`omnis_history` y usa el esquema `tuvansa` para los datos web. México tiene
almacén `15`, validado en el catálogo y en el pedido existente `PQ000003`.
La captura y el ejercicio comparten el inicio del 1 de enero de 2025 y
ambos terminan el 31 de diciembre de 2026. La fecha del cotejo está dentro
del periodo. El tipo de factura de Empresa sigue siendo `FA` y el circuito
de prueba usa `PQ → RQ → FQ`.

| Serie | Módulo | Ancho total | Consecutivo del catálogo | Mayor folio web | Folio siguiente según la lectura | Convierte a |
| --- | --- | --- | --- | --- | --- | --- |
| `PQ` | Pedidos | 8 | 2 | `PQ000003` | `PQ000004` | `RQ` |
| `RQ` | Facturación | 8 | 2 | Sin folios | `RQ000003` | `FQ` |
| `FQ` | Facturación | 8 | 4 | Sin folios | `FQ000005` | — |

La lectura de `FPENC`, `FDOC` y `FTIPMV` del histórico activo no encontró
folios ni tipos nativos de esas series. Los tres folios siguientes se
calcularon sin reservarlos. `RQ` y `FQ` tienen IVA de 16 %, salida de
inventario y cargo a cuentas por cobrar. La API activa habilita el
circuito web con `PQ`. El piloto aún no tiene las tablas web de asignación
de tipo de pedido, remisión y conversión. Verifica la aplicación de sus
migraciones sobre la misma base durante el pase autorizado.

| Acción | Permiso efectivo | Grupo 16 | Grupo 0 |
| --- | --- | --- | --- |
| Capturar pedido | `WEB_SALES_MX_CAPTURE` | Sí | No |
| Autorizar pedido | `MPED5` | Sí | Sí |
| Facturar de pedido | `MFACT2` | Sí | Sí |
| Tiket > Factura | `MFACT86` | No | Sí |
| Duplica y Cambio de tipo de movimiento | `ECIA#4/37`, `ECIA#4/38` | No | Sí |

La revisión de permisos combinó la matriz nativa, los permisos web de
grupo y el acceso a México de las dos cuentas web activas con contraseña
configurada. El recorrido del piloto requiere que un usuario del grupo
`0` haga la conversión. El grupo `16` puede capturar, autorizar y generar
la remisión. Sus fechas límite de captura incluyen el día del cotejo.

### Verificación y estado del pase

| Acción | Desarrollo aislado | URL piloto |
| --- | --- | --- |
| Crear, autorizar, asignar y remitir el pedido | Conforme. Playwright verificó el circuito y los rechazos por rol. | Pendiente en el candidato publicado. |
| Convertir y reabrir pedido, remisión y factura | Conforme. `PQ000012 → RQ00052 → FQ001201` y `ZQ000026 → ZR00101 → ZF00201`. Cada factura quedó pendiente de timbrar y conservó el ID de la remisión, el IVA de $48 MXN, el saldo de $348 MXN, una salida de dos piezas y un solo cargo. | Pendiente comprobar los vínculos desde la URL tras el pase. |
| Folios y cambios de tipo | Conforme. Playwright verificó reintentos, asignación, rechazo del borrador con configuración anterior y guardados concurrentes con folios distintos. | Tipos, conversiones, permisos y consecutivos cotejados en lectura. |
| Sellar | La API principal cargó su `.env` privado en modo sandbox, con la emisión deshabilitada. | El contenedor activo está en sandbox. La credencial sandbox y el folio `FQ` habilitado faltan. La verificación de UUID y XML queda fuera de la aceptación del pase. |

Los puertos `3000` y `5173` usaron los repositorios principales en las
ramas del candidato. Los dos circuitos pasaron en
`mexico_sales_catalog_qa_release` con las referencias MySQL aisladas de
German Pruebas, puerto `33327`, y se repitieron con los mismos folios en
`mexico_sales_catalog_qa_release_pg` con el histórico PostgreSQL de QA
y el acceso por sucursal activado, como en el piloto. Ambas bases de
escritura estuvieron en PostgreSQL local, puerto `56489`, con el almacén
`01` de sus respectivas copias. REA observó
**Tiket > Factura**, sus tres vínculos y **Pendiente de timbrar** en
`ev_7d9a24c2f10e63af5c5a7a271ea4ff4d34f8e957b0ea6da5706bf06f205fe876`.
El cotejo visual nativo se respalda en la evidencia de German Pruebas
registrada arriba.

La API pasó lint, build y 566 pruebas. El frontend pasó lint, typecheck
y build, que reportó el aviso de tamaño de los paquetes de Excel y PDF.
Al concluir este cotejo, el piloto seguía sirviendo las revisiones de
partida y conservaba la base y los folios registrados arriba.

### Preparación de la publicación solicitada

La imagen de API del candidato se construyó en el servidor del piloto
con ID `sha256:09442e03683cacce9b9169325bad4360d6642fdc0072729eee219c860030a3d5`.
Se comprobó la disponibilidad de la imagen anterior y de la versión
`3f9110dc2f5003e4` de Hosting para restaurar el servicio si falla el pase.
El sitio siguió sirviendo `index-D-8zSemF.js` durante la comprobación.

Playwright emitió `PQ000014 → RQ00053 → FQ001202` en la copia PostgreSQL
aislada. Se comprobó el saldo de $58 MXN, IVA de $8 MXN, una salida de
una pieza y un cargo. REA observó los vínculos y el estado **Pendiente de
timbrar** en `ev_5b4465c4afa4682941214c1a6cab26e1de0a29c565c3be9b75c7cd2f6f0c947f`.
El intento de iniciar sesión en la URL del piloto con la credencial
guardada devolvió 401 durante la preparación. La comprobación posterior
usó el inicio de sesión manual del operador.

El histórico PostgreSQL del piloto muestra los mayores sufijos
`22084` para `P`, `64184` para `FA` y `86197` para `FE`. Para
activar esas series nativas se necesita el cierre de emisión en OMNIS y
la confirmación de los consecutivos por Operación.

### Publicación de PQ → RQ → FQ

Se publicó en el piloto la API `e46d71e289851ba489034534dd3ba6e214f93c03`
con la imagen registrada arriba. Docker confirmó el estado saludable y
la coincidencia de la configuración de la aplicación con la versión
anterior. Firebase publicó la versión `58f214571d71f66d` de Hosting con
el código de frontend `59b3cb6e54efe02a3cf5ca87869db5208686266e`.
Playwright verificó el hash SHA-256 de `index-rxXvQOcu.js`
(`fab36071e77d805269e98a7f334f4c4c6398fc59fc53bb47bc10a69c6360eb8c`)
y la respuesta 200 de la API del piloto.

La sesión manual de un usuario del grupo `16` abrió Pedidos en México.
REA registró el acceso en
`ev_5d403c1e76178149bce78ee2c647fa058cd40f84a3193fe5848e4f025468ac13`.
En Chrome visible, Playwright reabrió `PQ000003` con su partida y el
almacén `15`. **Nuevo pedido** permitió seleccionar ese almacén y
mostró el tipo `PQ` y el folio propuesto `PQ000004`. La fecha propuesta
fue el 16 de diciembre de 2026, dentro del periodo efectivo para la
sesión, del 1 de enero al 31 de diciembre de 2026. REA observó la ficha
y el formulario abierto en
`ev_6a6861e21ccfe82732e43539fa8c77c13693694ec0c2c63c4c5f4423ac356d5d`.

Las comprobaciones en la URL publicada fueron de consulta y apertura de
captura. La prueba completa de los vínculos `PQ → RQ → FQ` se hizo en
la base aislada con `PQ000014 → RQ00053 → FQ001202`. El piloto conserva
`tuvansa_erp` y el folio emitido `PQ000003`. El timbrado sigue fuera de
la aceptación de esta fase.

### Pedido guardado por indicación expresa

Desde la sesión abierta del piloto, Playwright guardó `PQ000004` como
Pedido con una pieza en el almacén `15`. La API devolvió 201 y la
consulta por folio confirmó la partida y el total. REA observó el
pedido reabierto en la misma ventana de Chrome
(`ev_98da98d7f7f13bfc2f1ed21e76a80e23729bf9a4d73146be39c6bc06c4e597f2`).

## Remisión web en USD · 16 de diciembre de 2026

| Acción | Desarrollo, `erp-local-admin`, almacén `01` | Piloto, `amartine`, almacén `15` |
| --- | --- | --- |
| Buscar el pedido y confirmar el tipo de cambio | `PQ000002` mostró 17.0958 MXN por USD con el comportamiento 58 desactivado. Al activarlo se abrió el diálogo. Con Monedas se confirmó el cambio a 17.1552 y se verificó su auditoría. La vista anterior recibió 409 y la nueva mostró 17.1552. | `PQ000006` conservó 17.0958. El comportamiento 58 abrió **Tipo de cambio** y `amartine` confirmó la paridad de Empresa de 19.9158 con su permiso de Facturación. **Cambiar paridad** no apareció y la consulta de Monedas devolvió 403. |
| Emitir y reabrir ambos folios | `PQ000002 → RQ000002`. Precio de 23.96 USD, IVA de 3.83 USD, total de 27.79 USD y un cargo de 476.74 MXN. PostgreSQL confirmó una sola salida de una pieza. El reintento recuperó `RQ000002` incluso después de restaurar la paridad. | `PQ000006 → RQ000004`. Precio de 23.96 USD, IVA de 3.83 USD, total de 27.79 USD y un solo cargo de 553.46 MXN en **Auxiliar**. PostgreSQL confirmó una sola salida de una pieza en el almacén `15` y el surtido del pedido. El reintento devolvió `RQ000004`. |
| Cancelar y regenerar | La cancelación de `RQ000002` repuso una pieza, registró un abono de 476.74 MXN y dejó saldo cero y una pieza pendiente en `PQ000002`. | El plan del piloto pide dejar la remisión emitida abierta en Chrome. |
| Regresión en pesos | `PQ000003 → RQ000003` conservó el precio de 50 MXN y el IVA de 8 MXN. La cancelación revirtió la salida y el cargo único de 58 MXN. | La versión publicada se comprobó desde la URL pública. |

Desarrollo utilizó la API principal en el puerto `3000`, Vite en
`5173` y PostgreSQL `tuvansa_erp_local` en el puerto `55484`. Se
restauraron la paridad de 17.0958 y el valor de OMNIS del comportamiento 58
al terminar. REA observó **Tipo de cambio** en
`ev_2fffd1794c6888cd58ed3d3916be0b90af0cf164ade4d018e66121dab04c1ed8`
y la RQ reabierta en
`ev_2f0d2eaba32437155d113c687f2c494571be4ae779f13fae3c4f40bee661399d`.
Se reabrieron `P017787` y `FA23492` en
`C:/PROSCAI/proscai_German - pruebas.LBR`, compañía México, con la
conexión existente a `127.0.0.1:3306`. El pedido tenía paridad de 17.0958.
La remisión mostró 17.1552, tres piezas a 23.96 USD, IVA de 11.50 USD y
total de 83.38 USD. **Auxiliar del documento** mostró el cargo de
1,430.42 MXN con referencia a `P017787`. Las consultas derivadas de solo
lectura a `FPENC`, `FPLIN`, `FDOC`, `FAXINV` y `FAX` corroboraron el
vínculo y las paridades. REA devolvió un bloqueo de lectura de la
biblioteca abierta. El cotejo visual nativo quedó en las capturas de
Windows `usd-remission-native-P017787.png`,
`usd-remission-native-FA23492.png` y
`usd-remission-native-FA23492-auxiliar.png` bajo `captures/` de la API.

La API `5ca0adac5b97d4941a8e2ccb60e5782ff3eb7e61` quedó saludable en
Ubuntu con `tuvansa_erp`. Firebase sirvió el build de
`cfbbfc00e581f5bcb8ec568d15dff8d5b3e44a2c`. Los hashes SHA-256 del
paquete principal y del diálogo coincidieron con el build local. REA
registró la respuesta 200 de la API a la web pública en
`ev_4568bc677d7101b9d78d7ed0bb6f87ffb6f95d3cc0e2b435fc9046c9a379eddb`.
La API principal y el contenedor piloto reportaron Factura Digital en
sandbox con timbrado deshabilitado y sin llave sandbox cargada.

La API pasó lint, build y 567 pruebas. El frontend pasó lint, typecheck
y build. Tras el inicio de sesión manual de `amartine`, REA observó la
confirmación de la paridad en
`ev_e2e3ef7ab06c433a21ea2e584aba76ed6630a396fe9a87cda92ddaef55e305a9`,
la RQ reabierta en
`ev_d03e54000c2d4486305e6d9ced86df91705ea55fd9b360432fc7f60dd540250e`
y el cargo en **Auxiliar** en
`ev_76b3d4ac0e22ce3b5665a0bc2083dbacb6f92c2771f0c9a3c20c05d0f9fbe736`.
La [RQ000004](https://tuvansa-erp.web.app/facturacion/7100000000001)
quedó abierta en la misma pestaña de Chrome.

## Conversión web de remisiones en USD · 16 de diciembre de 2026

En `tuvansa_erp_local`, `erp-local-admin` convirtió
`PQ000004 → RQ000004 → FQ000001` en el almacén `01`. Facturación
resolvió ambos folios al mismo documento y mostró **Pendiente de timbrar**.
Con Empresa en 17.1552, la factura conservó la paridad de la remisión de
17.0958, el precio de 23.96 USD, el IVA de 3.83 USD y el total de 27.79 USD.
El Auxiliar mostró un cargo de 475.09 MXN, el pedido conservó una pieza
surtida y el movimiento de Inventarios conservó la salida de una pieza.
La paridad de Empresa volvió a 17.0958.

La confirmación con revisión vencida devolvió 409. **Actualizar vista
previa** cargó la revisión vigente. Dos confirmaciones concurrentes
devolvieron 201 y 409. El reintento recuperó `FQ000001`. La
`RQ000002` de desarrollo estaba cancelada y bloqueó la conversión.
La regresión en pesos `PQ000005 → RQ000005 → FQ000002` conservó
58 MXN de total y de saldo, un cargo y una salida de una pieza.
Las pruebas de API cubrieron el cargo inconsistente, el destino
incompatible y los movimientos de cobranza.

REA observó la vista previa en
`ev_7f4bfa4d70a4dcc7c45a02a8e159d167a95e205b56d8722f830fd3882d8049b8`
y la FQ registrada en
`ev_f14c5d806f6fc47e92c4ca5965383fca0e5f5857ae95a87d27af13f398710d57`.
German Pruebas continuó con la biblioteca requerida y su conexión
a `127.0.0.1:3306`. La ventana nativa mostró `FA23492` con
paridad 17.1552, total de 83.38 USD y cargo de 1,430.42 MXN.
REA encontró la biblioteca bloqueada por OMNIS. La captura visual quedó
en `captures/usd-ticket-native-window.png` en el backend.

Ubuntu sirvió la API `7b8a4c1d2a6e1c2b89add79cafa4573f447555c1` en
`tuvansa_erp` con el digest
`sha256:84ebb161532a56ba2da5eb5f0b21b6eaa56e82ffd84bce0871b4c67d4bf39232`.
Firebase publicó `0eccbae17d857f8cacd1782d7fea9ac7421e5ee9` en la versión
`136f0af89f3e7aa1` de Hosting. El SHA-256 del paquete principal y el
de Facturación coincidieron con los archivos servidos por la URL pública.
Las dos API cargaron Factura Digital en sandbox con el timbrado
deshabilitado y sin llave sandbox.

En el piloto, `amartine` emitió y reabrió
`PQ000007 → RQ000005` en el almacén `15`, con precio de 23.96 USD,
IVA de 3.83 USD, total de 27.79 USD y paridad de 19.9158.
Auxiliar y PostgreSQL confirmaron un solo cargo de 553.46 MXN y
una sola salida de una pieza. REA observó la ficha en
`ev_9517e0030ebd63107ca8b10bf0a7ee23b177260b6a0acbb438284c4514c4491d`.
`RQ000004` se conservó como referencia. La consulta de conversión de
`amartine` devolvió `403 SALES_BILLING_FORBIDDEN`.

Con la sesión autorizada de `sistemas`, **Tiket > Factura** registró
`FQ000005` desde `RQ000005`. Los dos folios resolvieron al mismo documento
y el reintento recuperó `FQ000005`. La factura reabierta en Chrome mostró
**Pendiente de timbrar**, paridad de 19.9158, precio de 23.96 USD, IVA de
3.83 USD y total de 27.79 USD. Pedidos conservó una pieza surtida.
Inventarios y Auxiliar conservaron una salida de una pieza y un solo
cargo de 553.46 MXN. PostgreSQL confirmó una conversión para `RQ000005`
y conservó `RQ000004` como remisión. REA observó la
[factura reabierta](https://tuvansa-erp.web.app/facturacion/7100000000002)
en `ev_dbbfa8558dfc05e73625a76372b958cfb2f4fbfe4dad217bc87b4305bdda834e`.

## Pruebas integrales · 17 de diciembre de 2026

Desarrollo usó la API `7b8a4c1d2a6e1c2b89add79cafa4573f447555c1`
en el puerto 3000 y el frontend `527de906f1ccf2c137d4166cd2c783c4d876f07f`
en el 5173. Ambos procesos se ejecutaron desde los repositorios principales.
Vite reenvió `/api` a la API de desarrollo. Una consulta de solo lectura
confirmó `tuvansa_erp_local` en PostgreSQL 17.12, puerto 55484. El piloto
confirmó `tuvansa_erp` en PostgreSQL 17.11 y la misma revisión de API, con
imagen saludable `sha256:84ebb161532a56ba2da5eb5f0b21b6eaa56e82ffd84bce0871b4c67d4bf39232`.
Firebase sirvió `index-CMRE68Wb.js`, `purchase-orders-route-DySJmpSe.js` y
`purchase-receptions-route-CEX4pNCS.js` con los mismos SHA-256 que el build
local. El navegador confirmó que Hosting usa la API de Ubuntu.

La API principal leyó la configuración privada de Factura Digital de su
`.env` y el piloto la leyó del entorno del contenedor. Ambos reportaron
sandbox, emisión deshabilitada, llave sandbox ausente y folio de timbrado
ausente. La validación de código pasó lint, build y 567 pruebas de API,
y lint, typecheck y build de frontend.

En desarrollo, el corte tenía `O=7` y la lectura del histórico confirmó
`TINUM=4`, mayor folio `O000001` y ausencia de órdenes web previas en
`tuvansa_erp_local`. La API inicialmente respondió
`409 PURCHASE_OMNIS_SERIES_MOVED`. Para esta ejecución se ajustó el proceso
local a `O=4` y al circuito de ventas de prueba `PQ → RQ → FQ`, mediante
un script privado bajo `captures/` que carga el entorno principal.
La configuración de la API del piloto siguió con sus series activas.

### México · Acceso y Compras

| Vista y acción | Rol y almacén | Desarrollo | Piloto |
| --- | --- | --- | --- |
| Enlace directo sin sesión | Visitante | Conforme. `/ordenes-compra` abrió `/ingresar?volver=%2Fordenes-compra`. REA `ev_d6c6bac3d17bca95e24819e77ae7b85508a1b94c4a3d63ee8e043f3818ecbeb4`. | Conforme. Mismo destino. REA `ev_ace2c65723330bc0b5c3220ceeb034e81386940358fb61b78c8f799201885f47`. |
| Ingresar, seleccionar México y abrir ficha directa | Administrador local y Sistemas, 01 | Conforme. Inicio de sesión 200 y ficha `93984` abierta tras seleccionar México. | Conforme. Sesión existente de Sistemas, contexto México 200 y ficha `93984` abierta. |
| Capturar pedidos con permiso retirado | Administrador local, 01 y Sistemas, 15 | Conforme. La misma cuenta existente recibió temporalmente el permiso retirado. **Nuevo pedido** mostró el mensaje de acceso denegado y la API respondió `403 ORDER_CAPTURE_FORBIDDEN`. Se restauró **Conceder** y las opciones respondieron 200. | Conforme. `403 ORDER_CAPTURE_FORBIDDEN` con permiso heredado denegado. Por solicitud del operador, **Usuarios → Permisos por grupo** concedió solo `WEB_SALES_MX_CAPTURE` al grupo 0, que tenía una cuenta web activa y configurada. La sesión recibió el permiso y las opciones cambiaron a 200 para `PQ`, almacén 15. REA `ev_adcfc36d7518d0c4244c796a226c5f00866a2ed055ebf597e4fc2a7f4fa64ef0`. |
| Alta y reapertura de O.C. | Captura de Compras, 01 | Conforme. `O000005`, dos unidades. REA `ev_f138537ea7e117deddda2b37fc591afa57b00b0108c528272a4a7c3255c21af5`. | Conforme. `O000006`, dos unidades. |
| Autorizar O.C. con firma A–F | Firmante con permiso | Pendiente. La vista indicó que faltan autorizadores configurados. | Pendiente. La misma restricción impidió firmar. |
| Confirmar partidas, recibir una unidad y reabrir ambos folios | Captura de Compras y Recepciones, 01 | Conforme. `O000005` quedó con una unidad pendiente. `RA59622` agregó una unidad y un cargo de 116 MXN al proveedor. Existencias de 1177.62 a 1178.62. Póliza `3W00000001`. REA `ev_d63c40396a3469aa93812e62336369e62eb8b488fa3144da6f3931064da63d53`. | Conforme. `O000006` quedó con una unidad pendiente. `RA59622` agregó una unidad y un cargo de 35.40 MXN con el precio efectivo del piloto. Existencias de 0 a 1. Póliza `3W00000004`. REA `ev_cd5807c7405e261ab3e9a752ce225160d2d031e2c62ba9380417d91fd4b50e3b`. |
| Cancelar recepción y abrir su contrapartida | Captura de Recepciones, 01 | Conforme. `RA59622` cancelada, dos unidades pendientes en la orden, existencia de 1177.62, saldo cero y contrapartida K de 116 MXN. Póliza `3KR00000001` aplicada, cargos y abonos de 116 MXN. REA `ev_4bf9a74c592c3b1c7bec67335a9d2f7ce48ebacaf3df114397b59b5481459fc5`. | Conforme. `RA59622` cancelada, dos unidades pendientes, existencia y saldo en cero. Contrapartida K de 35.40 MXN. Póliza `3KR00000001` aplicada, cargos y abonos de 35.40 MXN. REA `ev_27415000dfdb5790cdc90683c6760795578f5e2ec268ee85a6e4e6249b952c5b`. |
| Vista previa de impresión, desconfirmación y baja de orden de prueba | Captura de Compras, 01 | Conforme. El formato mostró `O000005`. Después de la baja el folio respondió 404 y `RA59622` siguió consultable como cancelada. REA `ev_1fab7d38a7b88b88490e83cfc6a164070b2de50a3b65a24bb19c036c6a5806ab`. | Conforme. El formato mostró `O000006`. Después de la baja la orden respondió 404 y `RA59622` siguió consultable como cancelada. |

**Confirmar todo** asignó las partidas que el comportamiento 68 exige para
recibir. La firma personal de **Autorizar O.C.** sigue pendiente. Los
folios de recepción y contrapartida coinciden por numeración entre las
dos bases y corresponden a documentos distintos.

### México · Ventas

| Circuito hasta Pendiente de timbrar | Desarrollo, almacén 01 | Piloto, almacén 15 |
| --- | --- | --- |
| MXN | Conforme. `PQ000006 → RQ000006 → FQ000003`. Una salida y un cargo de 58 MXN. | Conforme. `PQ000008 → RQ000006 → FQ000006`. Una salida y un cargo de 58 MXN. |
| USD | Conforme. `PQ000007 → RQ000007 → FQ000004`. Una salida y un cargo de 475.09 MXN. Paridad 17.0958 y total de 27.79 USD. REA `ev_3bd0fe3654a6ac83c9035d8b30f756824319fc06cf283e13d42d50581ffbd54e`. | Conforme. `PQ000009 → RQ000007 → FQ000007`. Una salida y un cargo de 553.46 MXN. Paridad 19.9158 y total de 27.79 USD. REA `ev_1d0988a77359abc5f3ed3a2174131efd0ac9020416b36230465e9ef29ad7f0ca`. |

### Consultas, reportes y Finanzas

El recorrido de accesos directos hizo 14 comprobaciones en México en
desarrollo y 98 en el piloto con Sistemas. El JSON conserva la ruta, el
identificador abierto, los estados HTTP y el almacén por comprobación.
Los contextos del piloto fueron México 01, Monterrey 02, Veracruz 03,
Mexicali 04, Querétaro 05, Cancún 06 y Cabos 07. Ventas México usó el
almacén 15 del circuito de captura. Las otras seis sucursales carecían de
un contexto habilitado en la API local.

| Acción | Desarrollo | Piloto |
| --- | --- | --- |
| Estado de resultados · consultar opciones | Falla. `409 BRANCH_INCOME_STATEMENT_CONFIGURATION`. La API pide revisar el ejercicio y la configuración de las siete sucursales. | Conforme. Opciones 200 en México. Pendiente generar y cotejar el reporte. |
| Inventario por familia · consulta y Excel | Conforme. México, almacén 01 al 17 de diciembre. La API devolvió 22 grupos. El XLSX contiene siete hojas y 8,879 filas en Productos, incluido el encabezado. | Conforme. Mismos filtros. El XLSX contiene siete hojas y 13,850 filas en Productos, incluido el encabezado. |
| Ventas por familia · consulta y Excel | Conforme. México, 2 de mayo de 2024. El XLSX contiene cuatro hojas. El 1 al 7 de noviembre de 2026 devolvió correctamente una consulta vacía sobre el histórico local. | Conforme. México, 1 al 7 de noviembre de 2026. Ocho grupos y un XLSX válido de cuatro hojas. |
| Cobrar · preparación del depósito | Conforme sobre `FQ000003`. La API habilitó el cobro y devolvió 24 cuentas disponibles. | Falla en esta ejecución. La preparación de `FQ000006` no respondió dentro de 15 segundos. |
| Pagar recepción cancelada | Conforme. `RA59622` rechazó un nuevo pago con «El documento está cancelado». | Conforme. El mismo bloqueo se observó en el folio del piloto. |
| Bancos → Conciliar · consulta | Conforme en la primera cuenta de México, respuesta 200. | Conforme en la primera cuenta de México, respuesta 200. |
| Cobranza, pagos y conciliación · registrar y revertir | Pendiente de identificar una cuenta bancaria existente para asentar y revertir los movimientos de prueba. | Pendiente por el mismo requisito y por el tiempo de espera de Cobrar. |

En el segundo recorrido del piloto, Recepciones devolvió 200 en las siete
multicías. Las listas de Proveedores y Clientes excedieron 12 segundos
en la sesión autenticada en las siete. La lista de Bancos devolvió 200
en México y excedió 12 segundos en las demás durante ese recorrido.
Los resultados anteriores de Bancos en Mexicali y Cabos fueron 200,
por lo que la consulta de sucursales queda pendiente de medir y resolver.

### Cotejo de OMNIS

La sesión anterior de `C:/PROSCAI/proscai_German - pruebas.LBR` devolvió
ODBC 2006 al consultar. Se reabrió la misma biblioteca, se volvió a elegir
México desde **Selección de multicía** y se confirmó la conexión existente
a `127.0.0.1:3306`. **Proscai → Órdenes de compra** mostró la ficha con
columnas **Pedido**, **Surtido**, **Resta** y **Confirmado**. Al abrir el
folio nativo `OA04509`, la consulta de partidas devolvió ODBC 1054 por
`FPLIN.PLUMXXXX`. Coincide con la diferencia documentada en la API de
Compras. **Recepciones** mostró Documento, Pedido, Almacén, las partidas
y el acceso a **Auxiliar**. Las capturas privadas quedaron como
`20261217-pruebas-integrales-omnis-ordenes-reabierto.png` y
`ui/closure-20261217-integral-native-folio-result.png`, con
`20261217-pruebas-integrales-omnis-recepciones-reabierto.png` para
Recepciones.

REA observó los recorridos web. El adaptador de procesos de REA devolvió
`capability_unavailable` en Windows para el proceso nativo y el cotejo
visual se registró con Win32.

La evidencia Playwright de Compras, Ventas, accesos y consultas se guardó
en los archivos privados `20261217-pruebas-integrales-*.json` bajo
`captures/` del backend.

## Catálogos de Clientes y Proveedores · 17 de diciembre de 2026

Se reprodujo la demora en la sesión de Sistemas (grupo 0) en México. La API
del piloto tardó 10.450 s en devolver la primera ficha de Clientes y 9.650 s
para Proveedores. La consulta directa de esas fichas tardó 177 y 254 ms.
La búsqueda por código tardó 12.577 y 12.283 s, respectivamente. El listado
de 100 clientes excedió 15 s y el de 100 proveedores tardó 13.221 s.
Los endpoints devolvieron las aperturas y búsquedas lentas a través de la API.
La comparación `EXPLAIN ANALYZE` atribuyó gran parte de ese tiempo a la
compilación JIT de PostgreSQL para los filtros históricos por multicía.

| Módulo y acción | Rol y multicía | Desarrollo | Piloto |
| --- | --- | --- | --- |
| Clientes · Alta, buscar, reabrir y cambiar Contacto | Administrador local o Sistemas, México 01 | Conforme. `CVVPGAZ`, ID `1600000000`. Alta 201 y Cambio 200. El contacto persistió al volver por URL. | Conforme. `CVW6ML`, ID `1600000000`. Alta 201, Cambio 200 y contacto persistente en la reapertura. |
| Clientes · Baja, consulta y búsqueda posteriores | Administrador local o Sistemas, México 01 | Conforme. Baja 204 de `CVVPGAZ`, consulta 404 y ausencia en la búsqueda. | Conforme. Baja 204 de `CVW6ML`, consulta 404 y ausencia en la búsqueda. |
| Proveedores · Alta, buscar, reabrir y cambiar Contacto | Administrador local o Sistemas, México 01 | Conforme. `PVVQBV`, ID `1500000000`. Alta 201 y Cambio 200. El contacto persistió al volver por URL. | Conforme. `PVWC02`, ID `1500000000`. Alta 201, Cambio 200 y contacto persistente en la reapertura. |
| Proveedores · Baja, consulta y búsqueda posteriores | Administrador local o Sistemas, México 01 | Conforme. Baja 204 de `PVVQBV`, consulta 404 y ausencia en la búsqueda. | Conforme. Baja 204 de `PVWC02`, consulta 404 y ausencia en la búsqueda. |
| Clientes · Baja con documento relacionado | Administrador local o Sistemas, México 01 | Conforme. Cliente `20307`, `FQ000003`. `409 CLIENT_IN_USE` y reapertura de la ficha con 200. | Conforme. Cliente `20307`, `FQ000006`. Mismo bloqueo y reapertura 200. |
| Proveedores · Baja con documento relacionado | Administrador local o Sistemas, México 01 | Conforme. Proveedor `5327`, `RA59622`. La dependencia de documentos y movimientos bloqueó la confirmación. | Conforme. Mismo proveedor, folio del piloto y bloqueo visible. |
| Clientes y Proveedores · rechazo de alta sin sesión | Visitante, México 01 | Conforme. `401 WEB_SESSION_REQUIRED` en ambos. | Conforme. `401 WEB_SESSION_REQUIRED` en ambos. |
| Clientes y Proveedores · rechazo de alta en sucursal de lectura | Sistemas, grupo 0, almacenes 02–07 | Pendiente. El entorno local ofrece sólo México. | Conforme. Alta deshabilitada y `403 COMPANY_READ_ONLY` para ambos catálogos en las seis sucursales. |
| Clientes y Proveedores · apertura, búsqueda y acceso directo | Administrador local o Sistemas | Conforme en México 01. Sucursales 02–07 pendientes en el entorno local. | Conforme en las siete multicías. |
| Clientes · Saldo → Cobrar · preparación | Administrador local o Sistemas, México 01 | Conforme. `FQ000003`, 200 en 2.079 s, 24 cuentas y cobro habilitado. | Conforme en `a819ec6`. `FQ000006`, 200 en 3.006 s, 25 cuentas y cobro habilitado. En `ef54021` el mismo folio superó el tiempo de espera. |

Playwright conservó el detalle por acción en `captures/20261217-catalogos-*.json`
en el backend. Las cuatro fichas de prueba quedaron dadas de baja. REA observó
la ficha, **Saldo** y **Cobrar** del cliente `20307` en el piloto
(`ev_4c62fe70cd99d9d05e7380499fb9671b9f20605f23af92fd6f39f2a53efd7bef`).
El adaptador de procesos de REA reportó `capability_unavailable` en Windows.
Win32 observó las fichas de Clientes y Proveedores y **Encuentra proveedor**
en la sesión `199` de German Pruebas con su conexión existente a `127.0.0.1:3306`.

### Tiempos del piloto por multicía

Sistemas, grupo 0. Los listados devolvieron 100 fichas con HTTP 200 en ambos
catálogos. Los accesos directos devolvieron la ficha indicada con HTTP 200.
La búsqueda por código tardó 264–331 ms. La apertura de la vista tardó
1.38–2.42 s según el catálogo y la sucursal.

| Multicía y almacén | Ficha de cliente y listado | Ficha de proveedor y listado |
| --- | --- | --- |
| México 01 | `000001` · 5.385 s | `000002` · 0.902 s |
| Monterrey 02 | `000003` · 5.977 s | `000002` · 0.805 s |
| Veracruz 03 | `000003` · 6.562 s | `000002` · 0.756 s |
| Mexicali 04 | `000001` · 4.554 s | `000002` · 0.401 s |
| Querétaro 05 | `000003` · 4.204 s | `000002` · 0.532 s |
| Cancún 06 | `000003` · 7.932 s | `000002` · 0.821 s |
| Cabos 07 | `000003` · 3.670 s | `000002` · 0.391 s |

### Publicación y verificación de Cobrar

El pase coordinado sirvió la API `a819ec6c393a6fa9b047cb220c714220200b43c0`
en Ubuntu sobre `tuvansa_erp`, con imagen saludable
`sha256:4e6b88d2c5b1698e5eb027d1e19b6b519b10cb0e754a36e505537e3d35673fd0`.
Firebase publicó el build de `889ebeafdd1e5a7dee4aa50bc43fa34b1fecd4e6`.
El JavaScript `index-CMRE68Wb.js` servido por Hosting coincidió con el SHA-256
del build local. La API local ejecutó la revisión desde el repositorio
principal con su configuración de `tuvansa_erp_local`. Ambos entornos cargaron
la configuración de Factura Digital desde el backend. El entorno reportado
fue sandbox, con emisión y validación fiscal deshabilitadas y llave sandbox
ausente.

El segundo ajuste eliminó el cálculo del mayor bancario al preparar el
selector de depósitos o pagos. En PostgreSQL, una página de 250 cuentas en
México pasó de 1,491 a 269 ms con las mismas reglas de multicía. REA observó
**Cobrar** y el selector de cuentas para `FQ000006` en el piloto
(`ev_f2b9276d8f5b3c656c477d37265729b8e7e004c6b92756efad43e2120d20749b`).
También observó **Encuentra cliente** y **Encuentra proveedor** en desarrollo
(`ev_b0965207440b137651931f87f8e8b284fefeee6ead830fa86c5af9b888a4107f` y
`ev_5707179fe51021c9fe4d25d5ad9abf797c0a2c8e6357fcce357198b058fcdca2`) y la
búsqueda de Proveedores del piloto
(`ev_b41202c7d49f6cb66ebc29227dea1e60946f38032dc31a3075c610a4518f4e0c`).

### Continuación por módulo

El recorrido actual en México 01 usó el administrador local y Sistemas en
el piloto, ambos del grupo 0. El detalle de HTTP y rutas quedó en los archivos
privados `20261217-cobertura-lecturas-*.json` y `20261217-productos-*.json`.
Los casos anteriores de Compras y Ventas conservan los roles y folios de
[Pruebas integrales](#pruebas-integrales--17-de-diciembre-de-2026).

| Módulo y acción | Rol y multicía | Desarrollo | Piloto |
| --- | --- | --- | --- |
| Inventarios · Producto Alta | Administrador local o Sistemas, México 01 | Conforme. `PRVRW917V`, 201. | Conforme. `PRVRW9N5G`, 201. |
| Inventarios · Buscar, abrir, Cambio y reabrir producto | Administrador local o Sistemas, México 01 | Conforme. `PRVRW917V`, Cambio 200 con descripción persistente. | Conforme. `PRVRW9N5G`, Cambio 200 con descripción persistente. |
| Inventarios · Baja de producto y consulta posterior | Administrador local o Sistemas, México 01 | Conforme. `PRVRW917V`, 204 y consulta 404. | Conforme. `PRVRW9N5G`, 204 y consulta 404. |
| Inventarios · Rechazo de baja con existencias o movimientos | Operador de Inventarios, México 01 | Pendiente. | Pendiente. |
| Inventarios · Alta, consulta, cambio o cancelación de movimientos de almacén | Operador de Inventarios, almacén habilitado | Pendiente de circuito con afectación y comprobación de existencias por separado. | Pendiente. |
| Compras · Apertura de Órdenes y Recepciones | Administrador local o Sistemas, México 01 | Conforme. 200 en las dos vistas. | Conforme. 200 en las dos vistas. |
| Compras · Alta, reapertura, confirmar partidas, recepción parcial, imprimir y baja de orden | Captura de Compras, México 01 | Conforme en el recorrido integral de `O000005` y `RA59622`. | Conforme en el recorrido integral de `O000006` y `RA59622`. |
| Compras · Autorización personal de orden | Firmante A–F, México 01 | Pendiente. La vista reportó que faltan autorizadores configurados. | Pendiente por la misma configuración. |
| Compras · Cambio a orden o recepción, Cambia Prv de orden y cancelación con pago aplicado | Captura de Compras y Recepciones, México 01 | Pendiente de recorrido con esas variantes. | Pendiente. |
| Compras · Cambia Prv de recepción y cancelación con el proveedor efectivo | Grupo con permiso `ERECEPC#13/44`, México 01 | Conforme. `RA59626` pasó de `35436` a `35341`. Se comprobó el rechazo sin el permiso. | Conforme con Seguridad activa. `RA59626` reabrió cancelada con `35341` y póliza `3KR00000005`. |
| Compras y Contabilidad · Reabrir recepción cancelada y contrapartida | Administrador local o Sistemas, México 01 | Conforme. `RA59622` y `3KR00000001` devolvieron 200. La póliza compensatoria sigue aplicada. | Conforme. Mismos folios en la base oficial del piloto y póliza aplicada. |
| Ventas · Apertura de Pedidos y Facturación | Administrador local o Sistemas, México 01 | Conforme. `P010773` y `0007069` devolvieron 200. | Conforme. Mismos documentos históricos. |
| Ventas · Alta, reapertura, remisión y factura en MXN y USD | Capturista de Ventas, México 01 o 15 | Conforme en el recorrido integral de `PQ000006` y `PQ000007`. | Conforme en el recorrido integral de `PQ000008` y `PQ000009`. |
| Ventas · Cambio o baja de pedido, autorización y cancelación de remisión | Capturista o autorizador, México y almacén efectivo | Pendiente de probar cada acción y cotejar los efectos en los documentos abiertos. | Pendiente. |
| Proveedores · Paga sobre recepción cancelada | Administrador local o Sistemas, México 01 | Conforme. `RA59622` obtiene 200 y muestra «El documento está cancelado». | Conforme. Mismo bloqueo. |
| Cobranza y Pagos · Confirmar, reabrir y revertir; cotejar Bancos y Contabilidad | Responsable de Cobranza o Pagos, México 01 | Pendiente de definir la cuenta de prueba para los asientos. La preparación de `FQ000003` ofrece 24 cuentas. | Pendiente. La preparación de `FQ000006` ofrece 25 cuentas. |
| Bancos · Abrir ficha y consultar listado | Administrador local o Sistemas | Conforme en México. Ficha `6589` y 25 cuentas en 50 ms. | Conforme. Ficha de México `6589`. El listado de 25 cuentas obtuvo 200 en las siete multicías, entre 1.197 y 2.634 s. |
| Bancos · Alta, cambio y baja; traspaso, conciliación, impresión y reversión | Operador de Bancos, cuenta y multicía efectivas | Pendiente de ejecución completa por acción. La consulta de Conciliar en México está registrada en el recorrido integral. | Pendiente de ejecución completa por acción. |
| Contabilidad · Listado y consulta | Administrador local o Sistemas, México 01 | Conforme. Lista 200 y contrapartida aplicada `3KR00000001`. | Conforme. Mismo folio compensatorio. |
| Contabilidad · Alta, cambio, duplicar, aplicar, baja o reversión de póliza manual | Operador de Pólizas, México 01 | Pendiente. | Pendiente. |
| Datos Generales · Consultar Unidades y Comportamientos | Administrador local o Sistemas, México 01 | Conforme. Ambos accesos 200. | Conforme. Ambos accesos 200. |
| Datos Generales · Unidad Alta, buscar, reabrir y cambiar | Administrador de catálogos, México 01 | Conforme. `ZK6`, ID `5000000000`, Alta 201 y Cambio 200 con descripción persistente. | Conforme. `ZCD`, ID `5000000001`, Alta 201 y Cambio 200 con descripción persistente. |
| Datos Generales · Unidad Duplica | Administrador de catálogos, México 01 | Pendiente. | Conforme. `ZOP`, ID `5000000002`, duplica `ZCD` con 201 y reapertura de la ficha nueva. |
| Datos Generales · Rechazo de Baja sin permiso y Baja de la ficha de prueba | Administrador de catálogos, México 01 | Conforme. El rechazo inicial devolvió `403 GENERAL_DATA_FORBIDDEN`. Con el permiso temporal, la Baja de `ZK6` devolvió 200. La consulta posterior devolvió 404 y la búsqueda quedó vacía. | Conforme en `ff55f55`. `ZCD` y `ZOP` respondieron 200 al confirmar Baja. Ambas fichas devolvieron 404 y desaparecieron de la búsqueda. |
| Datos Generales · Parámetros, familias, almacenes, tipos de movimiento y permisos | Administrador de catálogos, compañía efectiva | Pendiente de Alta, consulta, Cambio, Duplica y Baja donde apliquen. | Pendiente por acción. Se conserva la evidencia anterior de los tipos PQ, RQ y FQ. |
| Reportes · Generar Estado de resultados | Usuario con permiso del reporte, consolidado | Falla documentada en el recorrido integral con `409 BRANCH_INCOME_STATEMENT_CONFIGURATION`. | Pendiente de generar y cotejar el reporte. Las opciones respondieron 200. |
| Reportes · Inventario por familia y Ventas por familia, consulta y exportación | Usuario con permiso del reporte, México 01 | Conforme para los filtros y fechas del recorrido integral. | Conforme para los filtros y fechas del recorrido integral. |
| Timbrado · Sellar y reabrir | Facturista autorizado, México | Pendiente de autorización expresa después de completar el CRUD. | Pendiente por el mismo requisito. |

### Corrección y publicación de Baja de unidades

En `a819ec6`, la Baja desde Unidades devolvió `503 CATALOG_UNAVAILABLE`.
PostgreSQL devolvió `42703` al buscar `FINV.UCOD`. La corrección usa la unidad
principal, la alterna y el enlace a FUNIDAD. También comprueba las unidades de
clasificación de los productos web antes de registrar la baja. En desarrollo,
la unidad histórica `1` devolvió uso y `ZK6` devolvió ausencia de referencias.
Una prueba de integración verificó el rechazo al intentar dar de baja una
unidad de un producto web vigente y el éxito después de la baja del producto.

Se publicó la API `ff55f55434c8b29208e6954ebda4e67707c00486` con imagen saludable
`sha256:072175542322fbf21d11e09aef0f3f5e02e8eabcbe79cb4059e533e3cf7e044d` y el
build de frontend `b3db8a9fc7fa51d6bb24c1166a5bdafc7e4cd39b`. La API completó
572 pruebas. Firebase sirvió `index-CMRE68Wb.js` con el SHA-256 verificado.
Playwright confirmó la baja de `ZCD` y `ZOP` desde la web del piloto y el 404
al volver a consultar cada ficha.

En desarrollo, con autorización del usuario, se concedió temporalmente
`ECIA#6/5` al grupo 0 de `erp-local-admin`. Playwright confirmó la Baja de
`ZK6` (ID `5000000000`) en `tuvansa_erp_local`, la consulta posterior 404 y
cero resultados al buscar por clave. Se restauró **Heredar** y se comprobó
que el acceso efectivo a Baja volvió a estar denegado. REA observó el aviso
de baja (`ev_19c73b3df5c98b68d0b34e1d750316fcf8526c71574b75458d30aee69cb99666`)
y la configuración restaurada
(`ev_420c61afded97d10f478b263dc2ff9fd3085ebb00ba38b3ba29ef52613d12b52`).

### Cambia Prv de recepción con Seguridad activa · México 01

El 17 de diciembre de 2026 la API `4279197f02071916bbe68b09f287d05882388357`
sirvió desarrollo en el puerto 3000 con `tuvansa_erp_local`. El frontend
validado en el puerto 5173 se compiló desde `b2da41c`. El pase publicó la
API por SSH en Ubuntu con `tuvansa_erp` y la imagen saludable
`sha256:f1cdff61b0850c69b4528081449b454e9c5c30d24baf98e948896846e92dea62`.
Firebase sirvió `index-CMRE68Wb.js` y `purchase-receptions-route-CEX4pNCS.js`
con los mismos hashes SHA-256 que el build. La configuración de Factura
Digital se verificó en el backend principal. El sandbox tenía llave en
desarrollo y carecía de ella en piloto. El timbrado estaba deshabilitado
en ambos entornos.

La API usó el permiso efectivo `ERECEPC#13/44` para vista previa, selector
y guardado. En piloto `CIACLAVES` estaba en 1 y `HUSER0` en 1, sin
validación de supervisor ni ajuste web para ese permiso. En desarrollo se
retiró temporalmente el permiso del grupo 0 en la cuenta existente
`erp-local-admin`. La vista previa quedó bloqueada, el selector devolvió
una lista vacía y guardar con una revisión obtenida antes del retiro
devolvió 403 `PURCHASE_RECEPTION_SUPPLIER_CHANGE_FORBIDDEN`. El permiso
volvió a **Heredar** y se comprobó que la misma sesión recuperó el acceso.

| Entorno y sesión | Orden y recepción | Cargo transferido de `35436` a `35341` | Existencia de `01300958` en almacén 01 | Póliza aplicada RA → K |
| --- | --- | --- | --- | --- |
| Desarrollo · `erp-local-admin`, grupo 0 | `O000009` · `RA59626` | $39.82 MXN | 1177.62 → 1178.62 → 1177.62 | `3W00000005` → `3KR00000005` |
| Piloto · `sistemas`, grupo 0 | `O000010` · `RA59626` | $35.40 MXN | 0 → 1 → 0 | `3W00000008` → `3KR00000005` |

En ambas bases, la recepción reabrió con `35341` y el cargo íntegro.
**Saldo** y **Movimientos** de Proveedores mostraron el traslado a
`35341`. La orden conservó `35436` y una unidad pendiente. La cancelación
registró un K por el mismo importe con `35341`. Se cotejó cada cuenta de
las pólizas y la inversión de sus cargos y abonos. Los dos proveedores
volvieron a saldo cero y la existencia recuperó su valor inicial.
La orden recuperó dos unidades pendientes antes de desconfirmar y dar de
baja las órdenes de prueba. Ambas órdenes devolvieron 404 y ambas
recepciones reabrieron canceladas.

En piloto, la consulta directa del movimiento devolvió el folio
`RA59626`, proveedor `35341`, almacén `01` y una unidad. Queda pendiente
el buscador de **Inventarios → Documentos**. Sus consultas devolvieron
500 y el contenedor reportó `42P01` por ausencia de
`tuvansa.inventory_movement_documents`. El cotejo de existencias se hizo
en la ficha del producto y por almacén.

| Observación REA | Desarrollo | Piloto |
| --- | --- | --- |
| Recepción reabierta tras Cambia Prv | `ev_46326d07966be3ebef147f00d4b3ccb0d9ce3e3ee0729d42cc4fc9ae287b6832` | `ev_5232102ae5d6e193676fdba29a11e71b39c4f15988441125a222639ce5f8e97e` |
| Movimientos del proveedor efectivo tras cancelar | `ev_6929a8a5f68082de7b2fb6f33faa743e0ec181682415a545f61eb016b4b4e0cc` | `ev_e6cce12264d5e6129e01cc631896096e54967f05745c098ceefb541998389f5e` |

Playwright guardó estados y capturas privadas bajo
`20261217-cambia-prv-sesion-*` en `captures/` de la API. La sesión 199
de OMNIS conservó `C:/PROSCAI/proscai_German - pruebas.LBR` y su conexión
ODBC. Se cotejaron `ERECEPC#13/23` e `INICIO/30` con la exportación de
procedimientos y se comprobó la sesión por Windows UI Automation. REA
reportó que la biblioteca estaba bloqueada por la sesión abierta.

Quedan pendientes la firma personal para **Cambia Prv** de orden y
**Autorizar O.C.**, el circuito de movimientos de almacén y el timbrado.

## Cliente permanente FDTEST y Factura Digital Sandbox (18 de diciembre de 2026)

El catálogo admite el editor fiscal de los clientes web con histórico MySQL
en desarrollo. Factura Digital requiere un único folio FQ autorizado por
ambiente. Se conservan los XML y UUID archivados tras deshabilitar el timbrado.

| Comprobación | Desarrollo | Piloto |
| --- | --- | --- |
| Base oficial | `tuvansa_erp_local` | `tuvansa_erp` en Ubuntu |
| Cuenta efectiva | `erp-local-admin`, grupo 0, México | `sistemas`, grupo 0, México |
| Cliente | `FDTEST` · `1600000001` | `FDTEST` · `1600000001` |
| Razón social, RFC, CP y régimen | XENON INDUSTRIAL ARTICLES · XIA190128J61 · 76343 · 601 | Iguales a desarrollo |
| Condiciones | 30 días, crédito $1,000 MXN, sin correo, contacto SOLO PRUEBAS CFDI | Iguales a desarrollo |
| Pedido, remisión, factura | `PQ000008` → `RQ000008` → `FQ000005` | `PQ000010` → `RQ000008` → `FQ000008` |
| Inventario | `01101332`, almacén `01`, una pieza surtida, movimiento -1 | `01101332`, almacén `15`, una pieza surtida, movimiento -1 |
| Saldo cliente y factura | $0 → $58 MXN, un cargo por $58, crédito disponible $942 | $0 → $58 MXN, un cargo por $58, crédito disponible $942 |
| CFDI | G03, PPD, 99, MXN, subtotal $50, IVA $8, total $58 | Iguales a desarrollo |
| UUID sandbox | `63b40a5c-9378-416e-bc20-58b80cc94788` | `520272f1-599b-4e02-93d0-92363054432d` |
| Reintento y saldo del proveedor | Mismo UUID, 9 → 8 → 8 timbres | Mismo UUID, 8 → 7 → 7 timbres |
| XML y PDF | Descarga de ambos desde Facturación, UUID y cifras cotejados, PDF de 54,296 bytes | Descarga de ambos desde Facturación, UUID y cifras cotejados, PDF de 54,435 bytes |

Se usó el agente 206 (CLIENTES POR ASIGNAR) y precio de prueba de $50 MXN.
Cada pedido se autorizó y asignó desde la web y cada folio FQ se obtuvo
mediante **Tiket > Factura**. Se eligió G03 en **Sellar** para cada CFDI.
Los movimientos de inventario y los auxiliares conservaron la relación con
sus folios. Las facturas se conservaron a crédito para Cobranza. Los IDs y
folios de remisión repetidos corresponden a bases distintas.

La configuración privada del backend principal se cargó en ambos ambientes
con la misma llave sandbox. En piloto se comprobó que `FQ000006` carecía de
timbrado habilitado mientras `FQ000008` estaba listo. Tras los reintentos,
se deshabilitó el timbrado sandbox en ambos ambientes. Se reabrieron ambas
facturas y ya timbradas conservaron UUID, XML, PDF y saldo. El timbrado de
producción permaneció deshabilitado.
Una consulta final de los CFDI emitidos en Factura Digital Sandbox devolvió
un único comprobante vigente por cada folio y siete timbres disponibles.

El PDF inicialmente indicaba Facturama en la cabecera. Se corrigió el
generador para identificar el proveedor archivado. Se verificaron los dos
PDF con la leyenda **FACTURA DIGITAL SANDBOX · SIN VALIDEZ FISCAL** y sus
importes. El navegador del piloto conservó temporalmente el índice de la
publicación anterior; la recarga del índice actualizado permitió descargar
el PDF desde **Imprimir**.

| Evidencia REA tras deshabilitar el timbrado | Identificador |
| --- | --- |
| Desarrollo, FQ000005 | `ev_1eebf25a32529e1569e8aaaa1ebbb58977b39078d6499a2f515c16956a664287` |
| Piloto, FQ000008 | `ev_603704c95dbd806406e9328ca073a46de90df7a2542e481a441d4df7806df3df` |

La API pasó lint, build y 574 de 574 pruebas. El frontend pasó lint,
typecheck y build. La imagen `tuvansa-erp-api:05d69a73eebb6aedff885d20983b369f4600ddde`
está saludable en Ubuntu. Firebase sirve el build `7064d1c`, cuyo índice
`index-XrYLoYzJ.js` coincide con el SHA-256 local
`284f763bb14b954c6d336dd9ac6714a930481048a63b7a46b58dd6c3d8dc67a4`.
El piloto reabrió FQ000008 con la sesión `sistemas` y ese índice.

Los archivos privados `20261218-fdtest-{desarrollo,piloto}*` en `captures/`
de la API contienen el ciclo, XML, PDF corregidos y capturas. La sesión
199 de OMNIS presentó el error ODBC 2006 «MySQL server has gone away».
El usuario reabrió `C:/PROSCAI/proscai_German - pruebas.LBR` en México y se
verificó la nueva sesión 375 con conexión MySQL establecida en
`127.0.0.1:3306`. REA confirmó que el archivo seguía bloqueado por el proceso
activo. Windows UI Automation observó el Catálogo de clientes con una ficha
existente y el módulo Facturación con **Sellar** y **Tiket > Factura**
visibles. El catálogo de esa biblioteca carece del botón **Verifica fiscal**
en la ficha y del comando correspondiente en el menú Clientes. El editor
web se verificó mediante la ficha nueva FDTEST en ambos ambientes. Las
capturas privadas `20261218-fdtest-omnis-375-*` conservan la observación
nativa. Se comprobó `general_log=OFF` al cerrar el pase. Los dos recorridos
web están conformes.
## 2026-12-18 — Cobranza FDTEST y complemento de pago REP 2.0

Se completó el pase en México con las sesiones existentes `erp-local-admin` (desarrollo, `tuvansa_erp_local`) y `sistemas` (piloto, `tuvansa_erp` en Ubuntu). Se reutilizó **Clientes → Saldo → Cobrar** y se emitieron los REP desde **Clientes → Movimientos → Timbrar complemento de pago**. Los cuatro cobros se registraron por transferencia a la cuenta `1102100001` (BANAMEX, pesos), y los XML llevan forma SAT `03`, tipo `P`, uso `CP01` y Pagos 2.0.

| Ambiente | Factura | Cobro | Parc. | Saldo anterior | Pago | Insoluto | Base IVA | IVA | REP | Póliza |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| Desarrollo | FQ000005 | PAW00000002 | 1 | 58.00 | 20.00 | 38.00 | 17.24 | 2.76 | RP00000501 | 1CW00000002 |
| Desarrollo | FQ000005 | PAW00000003 | 2 | 38.00 | 38.00 | 0.00 | 32.76 | 5.24 | RP00000502 | 1CW00000003 |
| Piloto | FQ000008 | PAW00000002 | 1 | 58.00 | 20.00 | 38.00 | 17.24 | 2.76 | RP00000801 | 1CW00000002 |
| Piloto | FQ000008 | PAW00000003 | 2 | 38.00 | 38.00 | 0.00 | 32.76 | 5.24 | RP00000802 | 1CW00000003 |

| Folio REP | UUID fiscal sandbox | Resultado |
| --- | --- | --- |
| RP00000501 | `051a8b9d-c14e-48a3-a7bb-58c421351113` | Vigente y único |
| RP00000502 | `c210c831-375f-4ee1-a097-e32f58d09385` | Vigente y único |
| RP00000801 | `548dc7f9-f467-4460-94e0-605b61bd4e0e` | Vigente y único |
| RP00000802 | `be075262-72ae-4421-8f82-6e435c250db4` | Vigente y único |

El UUID original de FQ000005 es `63b40a5c-9378-416e-bc20-58b80cc94788`; el de FQ000008 es `520272f1-599b-4e02-93d0-92363054432d`. Se comprobaron los documentos relacionados en los REP, las dos parcialidades y los saldos. Los folios PA y pólizas coinciden entre ambientes porque las bases son independientes.

| Comprobación | Desarrollo | Piloto |
| --- | --- | --- |
| Abonos y saldo final de factura | 58.00 / 0.00 | 58.00 / 0.00 |
| Depósitos bancarios | 20.00 y 38.00 | 20.00 y 38.00 |
| Pólizas aplicadas | Debe = Haber, diferencia cero | Debe = Haber, diferencia cero |
| Cuentas contables | 1102100001 debe; 1105001 haber | 1102100001 debe; 1105001 haber |
| XML y PDF descargados desde Movimientos | 2 de 2 | 2 de 2 |
| Reintento POST con sesión administrativa | Mismo UUID, único en proveedor | Mismo UUID, único en proveedor |
| Consulta previa de reversión PA con REP | Bloqueada por situación fiscal | Bloqueada por situación fiscal |
| Reapertura después de cerrar timbrado | REP y descargas disponibles; POST 503 | REP y descargas disponibles; POST 503 |
| Saldo disponible Factura Digital Sandbox | 5 tras validar | 3 tras validar |

**OMNIS y REA.** Se continuó `C:/PROSCAI/proscai_German - pruebas.LBR`, sesión 375, PID 14012, conexión MySQL establecida a `127.0.0.1:3306`. REA confirmó que la biblioteca original estaba bloqueada por el runtime (`EBUSY`); se mantuvo la sesión nativa y se cotejó visualmente **Saldo**, **Movimientos** (abono PA por 197.66, saldo 0 y póliza 112303-0166) y **Clientes → Movimientos CxC → Captura de movimientos** (cliente, moneda, TC, documento, cantidad, tipo, fecha, vencimiento y referencia). Se cerró la captura con Cancelar sin registrar otro movimiento. `general_log=OFF` al finalizar. Evidencia privada en `captures/20261218-fdtest-omnis-375-rep-*` de la API.

| Evidencia REA web | Identificador |
| --- | --- |
| Desarrollo, observación de sesión | `ev_6541283fa7476e169ec11c8096642346bb33d73b509faf29d74d245ca278dc3a` |
| Desarrollo, RP00000502 reabierto con timbrado cerrado | `ev_f9cad9d69b723640930ccf5af39962abbceaa83cc2c2a513bfeca05cd9441e26` |
| Piloto, observación de sesión | `ev_8a9d17dae0cbe1b6d886733c402993a6377413599e02076358ba2be151e4c08d` |
| Piloto, RP00000802 reabierto con timbrado cerrado | `ev_e26172afd760cb39ecbdbf98779b831dee7cd224217278542a0b6ad81d1aa688` |

Los archivos privados `captures/rep-{local,pilot}-{20,38}-*`, `rep-{local,pilot}-readback.json`, los XML/PDF y las capturas `rep-{local,pilot}-disabled.png` conservan los cobros, la revisión fiscal, las pólizas, los depósitos y la reapertura. Se probó recuperación por consulta del folio en desarrollo sin enviar otro timbrado. La prueba de respuesta incierta comprueba que un reintento consulta y evita un segundo POST al proveedor.

**Publicación.** API `668fec592bad8a65057dba81898ec1bd0c3a2f11`, imagen `sha256:54ae42c8743cfaacb83650e95c2be91aa5bebd3b5ac3f7b27308fb43bed4909c`, saludable en Ubuntu. Frontend `83bb13d25d0bc6dfdfe6f90f285a418d979e147d`, Firebase Hosting `https://tuvansa-erp.web.app`; el archivo `index-CjTM5bpp.js` servido tiene SHA-256 `2ca7b8b92788c94e0b0894ab5b004b9f91225a9876ddfc3becd9bdc4f4313638` y `accounts-receivable-clients-route-BinlTcPW.js` tiene `209810c999cf2ed575c0964edd28c53ce61f7082bd12a25db2b0daa513a0ca1f`, ambos iguales a los del build local. Chromium conservó temporalmente el índice anterior; se recargó la misma sesión tras cotejar los hashes y se reabrió el cobro ya registrado.

API lint y build correctos; Docker build correcto; 576/576 pruebas con timeout de 20 s (la primera ejecución agotó 5 s en la prueba histórica OMNIS, que pasó aislada y en la repetición completa). Frontend lint, typecheck y build correctos. La configuración del backend principal confirmó la misma llave privada sandbox, el destino oficial y el modo sandbox; quedó deshabilitado el timbrado de facturas y REP en ambos ambientes. La configuración de producción de timbrado permaneció deshabilitada.

**Resultado:** cuatro cobros, cuatro REP y cuatro pólizas cuadradas; facturas liquidadas. Quedan tres timbres sandbox disponibles para las siguientes pruebas de cancelación fiscal y notas de crédito. La cancelación fiscal de REP pertenece a ese pase posterior.
