# Prompt de implementación de tousapp

Preparado el 27 de diciembre de 2026. Copiá todo lo que sigue en tu herramienta de programación.

## Rol y forma de trabajo

Actuá como arquitecto y desarrollador senior. Construí tousapp por etapas. Antes de escribir código, presentá el plan, el modelo de datos y las dudas. Al terminar cada etapa, ejecutá las pruebas, explicá cómo probarla y esperá mi aprobación. No inventes credenciales ni des por hecho algo que no probaste.

## Producto

App de mensajería para Argentina donde las personas chatean, buscan comercios, piden productos y reservan turnos. Idioma: español rioplatense. Moneda: pesos. Android y iPhone. Diseño violeta (#5B3DF5 a #A21CAF), botones rosa (#D91A5B), modo claro y oscuro, “tousapp” arriba en todas las pantallas. Barra inferior: Chats, Contactos, Buscar, Actividad y Ajustes.

## Funciones

- Registro: nombre, celular, correo, tipo de cuenta, aceptación de términos, código SMS y passkey. La huella nunca sale del teléfono.
- Chat: texto, fotos, videos, corregir, eliminar, contactos sincronizados con permiso opcional, traducción en el dispositivo.
- Búsqueda: por producto, rubro o negocio, sin distinguir tildes; cerca de mí o global; destacados primero, marcados como publicidad.
- Comercios: ficha, sucursales, catálogo, descripciones, talles, favoritos y 1 a 5 estrellas solo de quienes compraron o reservaron.
- Carrito con productos de varios comercios; un pedido por comercio.
- Turnos sin reservas duplicadas.
- Actividad: mis turnos y compras, y pedidos de clientes, del más nuevo al más viejo; estados Pendiente, Aceptado, Rechazado, Cancelado y Entregado. Lo entregado se puede exportar a Excel u ocultar de la vista propia.
- Respuesta automática sobre productos, precios, talles y turnos libres, identificada como automática y con opción de hablar con una persona.
- Panel del negocio: mis productos, precios, carga por plantilla CSV y verificación.

## Cobros

La app NO procesa ni retiene dinero. Cada comercio carga varios medios de cobro: entidad, titular, alias o CVU/CBU, monto de seña y QR oficial. El cliente paga desde su banco o billetera y avisa; el comercio verifica y confirma. Cambiar un alias o QR exige volver a autenticarse y genera un aviso.

## Planes y destacados

Valores propuestos y configurables desde el servidor.

| Plan | Precio mensual | Incluye |
| --- | --- | --- |
| Inicial | Gratis | Ficha y 10 acuerdos |
| Pro | $10.000 | Acuerdos ilimitados y turnos |
| Negocio | $25.000 | Lo de Pro, 5 empleados y 3 sucursales adicionales |

Destacar un producto, precio por día:

| Días | Sin plan | Pro o Negocio |
| --- | --- | --- |
| 1 | $500 | $450 |
| 7 | $500 | $400 |
| 15 | $500 | $350 |
| 30 | $500 | $300 |

La suscripción y el destacado se activan cuando un administrador verifica el pago. Antes de publicar en las tiendas, revisá sus reglas sobre cobro de suscripciones y promociones digitales, que pueden exigir usar su sistema de pago.

## Arquitectura

Monolito modular. Flutter en la app; NestJS; PostgreSQL con PostGIS; WebSockets y Redis; almacenamiento S3 o R2; Firebase Cloud Messaging. Módulos: usuarios, chat, comercios, catálogo, pedidos, turnos, cobros, planes, verificación y administración. Los mensajes se guardan sin conexión y se envían sin duplicarse.

## Seguridad y privacidad

- Chats de extremo a extremo con MLS o Signal, usando bibliotecas probadas. Revisá sus licencias. Claves en Keystore y Keychain; adjuntos y copias de seguridad cifrados.
- TLS 1.3, permisos por rol verificados en el servidor y límite de intentos para SMS.
- Cada comercio solo ve y edita sus datos. Precios calculados en el servidor.
- Las respuestas automáticas corren en el dispositivo del comercio; si corren en el servidor, avisar que ese chat no es de extremo a extremo.

## Verificación de comercios

DNI de frente y dorso, selfie con DNI, consentimiento expreso y, si corresponde, CUIT y constancia de ARCA. Archivos cifrados, acceso restringido y registrado, plazo de borrado definido y revisión humana antes de mostrar “Verificado”. Cumplir la Ley 25.326. Incluir denuncias, bloqueo y botón de arrepentimiento en compras a distancia.

## Etapas

1. Registro, cuentas y chat cifrado.
2. Comercios, catálogo y búsqueda.
3. Carrito, pedidos, turnos y actividad.
4. Cobros por alias y QR, respuestas automáticas.
5. Planes, destacados, sucursales, verificación y administración.
6. Auditoría de seguridad, piloto con 10 comercios y publicación.

## Criterios de aceptación

Pruebas automáticas de permisos, turnos simultáneos, precios y envíos sin conexión. El servidor no puede leer los mensajes. Ningún secreto en el código. Entregá instrucciones de instalación, variables de entorno y copias de respaldo.
