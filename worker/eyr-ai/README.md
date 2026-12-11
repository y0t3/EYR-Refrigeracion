# EYR IA · Servicio privado opcional

Este servicio recibe **solo el texto técnico que el usuario decide redactar** y devuelve un JSON estructurado. **La app EYR crea los PDF en el teléfono**, utilizando los formatos y datos ya guardados. No envía nombre, CUIT/DNI, dirección, teléfono, importes, fotos, ni firmas al servicio externo.

## Para activar la IA real

Se requiere que el responsable de EYR prepare dos cuentas (o use las que ya tiene): **Google AI Studio / Gemini API** y **Cloudflare Workers**. Sin esa configuración, la app v3.5 y sus documentos locales siguen funcionando, pero los botones con IA no pueden recibir respuestas externas.

1. Crear una clave de Gemini en https://aistudio.google.com/apikey y restringirla a la API de Gemini; verificar modelos y cuotas en esa cuenta. **No** poner la clave en GitHub, en la APK ni en el chat.
2. En la PC con una cuenta Cloudflare, abrir una terminal en `worker/eyr-ai` y ejecutar:
   ```sh
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put EYR_ACCESS_CODE
   ```
   Para `EYR_ACCESS_CODE`, crear un código aleatorio **largo (al menos 24 caracteres)** que usarán solamente los dos técnicos. No usar una contraseña habitual.
3. En el panel de Cloudflare verificar que los dos secrets estén configurados; el código no debe ir en el código fuente. Comprobar el modelo disponible y, si es necesario, cambiar `GEMINI_MODEL` en `wrangler.toml` y redesplegar. El dominio final será similar a `https://eyr-ia.<tu-subdominio>.workers.dev`.
4. En cada teléfono, abrir **EYR → Más → Ajustes → Conectar IA**. Pegar la URL completa terminada en `/api/draft`, por ejemplo `https://eyr-ia.<tu-subdominio>.workers.dev/api/draft`, e introducir el **código de acceso al servicio**, NO la clave de Gemini. Tocá **Probar conexión**.
5. Entrar en Presupuesto → Formal · Empresa, completar cliente, texto del trabajo y precio global o por concepto, y tocar **Generar presupuesto con IA**. La IA redactará el título y el alcance. EYR abrirá la vista previa; los importes y datos fiscales se conservan. Luego Ver PDF o Enviar.
6. Para informes, entrar en una visita → Informe técnico formal → registrar fallas comprobadas → Informe final → **Preparar informe con IA**. Revisar las cinco secciones antes de Ver PDF.

Si falla la red, el servicio o la cuota, el **asistente local** y los PDF continúan disponibles. El servicio remoto NO es necesario para agenda, facturas/remitos, fichas, fotos o sincronización.

## Seguridad, costo y restricciones

- La clave del proveedor vive en Cloudflare Workers **Secrets**. Desde v3.6 Android conserva el código EYR cifrado con Android Keystore, por dispositivo; en web se mantiene solo durante la sesión. No se incluye en la base sincronizada ni en los respaldos de EYR.
- HTTP usa HTTPS, código obligatorio y validación de entradas. Límite aproximado de 10 solicitudes/minuto por IP y un tope al tamaño del texto. El rate limit de Workers **no es un límite de gasto garantizado**: definir cuotas y límites de facturación en la cuenta de Gemini.
- EYR no almacena las solicitudes en Cloudflare ni utiliza una base de datos allí. El proveedor de IA recibe el texto para procesarlo según su propia política de datos. No enviar información personal o sensible en los apuntes técnicos.
- La IA **no modifica** clientes, importes, cantidades, nombre fiscal, fotos ni fechas. No genera PDFs: devuelve borradores JSON. La revisión humana es obligatoria para presupuestos e informes.
- No es correcto considerar el nivel gratuito de ninguna plataforma garantizado indefinidamente; verificar las condiciones y facturación actuales antes de activar la clave.
- Para no exponerse a suplantación, no compartir el código EYR públicamente. Si hay filtración, **rotar EYR_ACCESS_CODE** desde Cloudflare y reconectar los celulares.
- La app no puede activar el servicio por sí sola sin una cuenta Cloudflare, clave Gemini y autorización del responsable de EYR.

## Pruebas

Desde la raíz de `EYR-Refrigeracion`:
```sh
node tests/ai-integration.js
```
Las pruebas utilizan un modelo simulado de respuesta y no realizan llamadas ni gastos reales a Gemini.
