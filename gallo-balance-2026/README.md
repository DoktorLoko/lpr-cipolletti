# Balance 2026 y plan estratégico 2027 — Gallo & Asociados

Página web para la evaluación anual del estudio. Las respuestas se guardan en Netlify (Netlify Blobs):

- **Espacio privado:** cada socio ingresa con su perfil y su clave. Lo que escribe se guarda solo y únicamente lo ve esa persona.
- **Entregas:** cuando termina, cada uno entrega su evaluación. Lo entregado lo puede traer cualquiera de los tres con su clave, para la reunión.
- **Consolidado:** después de la reunión cualquiera de los tres puede publicar el consolidado, y los demás lo traen.
- También funciona sin conexión, guardando en el navegador, y con archivos JSON como hasta ahora.

## Contenido

| Ruta | Qué es |
| --- | --- |
| `public/index.html` | La página completa |
| `netlify/functions/api.mjs` | Función de Netlify que guarda y lee en Netlify Blobs |
| `netlify/functions/lib.mjs` | Reglas de acceso (quién puede leer y escribir qué) |
| `netlify.toml` | Configuración de Netlify |
| `test/` | Pruebas del servidor (`npm test`) |

## Cómo subirlo a Netlify

> El arrastrar y soltar de Netlify (Netlify Drop) **no sirve**: sube la página pero no la función que guarda los datos. Usá una de estas dos opciones.

### Opción A: desde la computadora, con Netlify CLI

1. Instalá Node.js 20 o superior (https://nodejs.org).
2. Descomprimí la carpeta, abrí una terminal adentro y ejecutá:
   ```
   npm install
   npx netlify-cli login
   npx netlify-cli deploy --prod
   ```
   La primera vez pregunta si crear un sitio nuevo: elegí crear uno y ponele un nombre (por ejemplo `balance-gallo`).
3. Configurá las claves (paso de abajo) y volvé a ejecutar `npx netlify-cli deploy --prod`.

### Opción B: desde GitHub

1. En Netlify: **Add new project → Import an existing project → GitHub** y elegí el repositorio.
2. En **Base directory** poné `gallo-balance-2026`. Lo demás lo toma de `netlify.toml`.
3. Configurá las claves y hacé **Deploys → Trigger deploy**.

### Claves de acceso (obligatorio)

En Netlify: **Project configuration → Environment variables → Add a variable**. Creá estas tres, con al menos 8 caracteres cada una:

| Variable | Para |
| --- | --- |
| `CLAVE_SEBASTIAN` | Sebastián |
| `CLAVE_GIAN` | Gian |
| `CLAVE_DIEGO` | Diego |

Cada socio recibe solo su clave. Después de crear o cambiar una clave hay que volver a publicar el sitio para que se aplique.

Netlify Blobs no requiere configuración: se activa solo en el sitio.

## Uso

1. Cada socio entra a la dirección del sitio, elige su perfil y escribe su clave.
2. Completa su evaluación. Se guarda sola en su espacio privado y la puede seguir desde otro dispositivo.
3. Al terminar: **Datos y archivos → Entregar mi evaluación**.
4. En la reunión, quien maneje la pantalla pasa a **Reunión colectiva** y usa **Traer evaluaciones entregadas**.
5. Al cerrar: **Publicar consolidado**, para que los otros dos lo traigan a su sesión.

**Salir** borra los datos del navegador (quedan en el servidor), para que otra persona que use el mismo equipo no los vea.

## Seguridad

- Las claves se comparan en el servidor. Un intento fallido demora medio segundo la respuesta.
- No hay recuperación de clave: si alguien la olvida, se cambia la variable en Netlify y se vuelve a publicar.
- El acceso es solo para los tres socios. No se guardan datos de clientes: el contenido es la evaluación interna del estudio.
