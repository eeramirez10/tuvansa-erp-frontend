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
