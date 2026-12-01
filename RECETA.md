# Receta para crear un módulo

`actualizar → rama → crear → importar → comprobar → desplegar → probar → commit → push → pull request → volver a main`

En los comandos, cambia `mi-modulo` y `MiModulo` por tu nombre. Ejecútalos desde la carpeta del proyecto.

Solo la primera vez, o cuando cambien las dependencias:

```powershell
npm install
```

## 1. Actualiza `main` y crea una rama

```powershell
git status
```

Antes de seguir, no deberías tener cambios pendientes.

```powershell
git switch main
```

```powershell
git pull
```

```powershell
git switch -c modulo/mi-modulo
```

La rama mantiene tu trabajo separado de `main`.

## 2. Crea el archivo

Crea `src/modules/mi-modulo.ts` con esta plantilla. Pasa `npm run check`, pero no se ha probado en el juego.

```ts
// MiModulo: cuenta las animaciones que llegan del servidor. Solo lee.
import { defineModule } from "@protohax/userscript";

defineModule(
  { name: "MiModulo" },
  {
    showMessages: { type: "boolean", name: "Show Messages", def: true },
  },
  (ctx) => {
    let count = 0;
    let lastMessage = 0;

    // Solo lo ves tú, no se envía al servidor.
    const show = (message: string) =>
      ctx.session.sendChatMessage(`§a[MiModulo] §f${message}`);

    ctx.onEnable(() => {
      count = 0;
      lastMessage = 0;
      show("activado");
    });

    ctx.onDisable(() => show(`recibidos: ${count}`));

    ctx.onPacket("animate", (packet) => {
      if (!packet.isIncoming) return;
      count++;

      // Como máximo un mensaje por segundo, para no llenar el chat.
      if (!ctx.options.showMessages.value || Date.now() - lastMessage < 1000) return;
      lastMessage = Date.now();
      show(`acción: ${packet.action_id}`);
    });
  },
);
```

### Lo esencial

| Parte | ¿Obligatoria? | Qué revisar |
|---|---|---|
| `import { defineModule }` | Sí | Se necesita para registrar el módulo |
| `{ name: "MiModulo" }` | Sí | Nombre único; cambiarlo después pierde las opciones guardadas |
| Opciones | El objeto sí, aunque sea `{}` | Los controles del menú |
| `(ctx) => { ... }` | Sí | La lógica; se ejecuta una vez por sesión |
| Un evento o `ctx.onPacket` | Para que reaccione | Cuándo actúa |
| `isIncoming` | Si solo quieres lo que llega al cliente | Filtra la dirección |
| Mensaje al activar | Recomendado | Permite saber si funciona |
| Límite de mensajes | Recomendado | Evita llenar el chat |
| `onDisable` | Si hay algo que limpiar a mano | *Queue checkers*, widgets o suscripciones externas |

Otras importaciones, solo si las usas:

| Necesitas | Importación |
|---|---|
| Avisos emergentes (`utils.sendToast`) | `import { defineModule, utils } from "@protohax/userscript";` |
| El tipo de un *queue checker* | `import type { PacketQueueChecker } from "@protohax/userscript";` |
| El registro compartido | `import { createLogger } from "../lib/log";` |

## 3. Impórtalo

En `src/index.ts`, añade esta línea sin borrar las demás:

```ts
import "./modules/mi-modulo";
```

Si la olvidas, el módulo no aparecerá, aunque `npm run check` pase.

## 4. Comprueba y despliega

```powershell
npm run check
```

Si hay errores, corrígelos antes de continuar. Si no los hay:

```powershell
npm run deploy
```

Este comando ya compila antes de copiar el script.

## 5. Reinicia y prueba

1. Cierra ProtoHax por completo y ábrelo.
2. Entra en un Realm o servidor donde esté permitido. En el menú principal los módulos no se ejecutan.
3. Activa el módulo en la categoría **Script**, con el punto verde.

Comprueba:

- [ ] Aparece en el menú.
- [ ] Muestra «activado».
- [ ] Reacciona cuando llega el paquete esperado.
- [ ] Las opciones funcionan.
- [ ] No llena el chat.
- [ ] Al desactivarlo, deja de reaccionar y muestra el total.
- [ ] Al activarlo otra vez, el contador empieza desde cero.

Si falla: corrige → `check` → `deploy` → reinicia → prueba. Haz el commit cuando funcione.

## 6. Guarda con un commit

Revisa qué cambió:

```powershell
git status
```

```powershell
git diff
```

`git diff` no muestra los archivos nuevos que aún no has añadido. Si se abre en pantalla completa, sal con `q`.

Añade solo los archivos de este módulo (y cualquier otro que hayas cambiado a propósito):

```powershell
git add src/modules/mi-modulo.ts src/index.ts
```

Revisa exactamente lo que vas a guardar. No subas contraseñas, tokens ni datos de cuentas.

```powershell
git diff --staged
```

```powershell
git commit -m "Añade MiModulo para contar animaciones"
```

Un buen mensaje explica el cambio:

| Bueno | Poco útil |
|---|---|
| `Añade aviso de sonidos` | `cambios` |
| `Corrige contador al reactivar el módulo` | `fix` |

## 7. Sube la rama

```powershell
git push -u origin modulo/mi-modulo
```

`-u` vincula tu rama con la de GitHub. Para los siguientes cambios de esa misma rama basta con:

```powershell
git push
```

Para hacer `push` hay que iniciar sesión en GitHub y ser colaborador del repositorio, aunque sea público.

## 8. Revisa y une el cambio

1. En GitHub, abre **Compare & pull request**. Si no aparece, ve a **Pull requests → New pull request**.
2. Elige `main` como destino (**base**) y tu rama como origen (**compare**).
3. Describe qué hace y cómo lo probaste.
4. Pide a tu compañero que lo revise.
5. Cuando esté aprobado, elige **Merge pull request** (crea un *merge commit*) y confirma.

El `push` sube tu rama; no la incorpora a `main` por sí solo.

## 9. Vuelve a empezar

Después de unir el pull request:

```powershell
git switch main
```

```powershell
git pull
```

Opcionalmente, borra la rama local ya terminada:

```powershell
git branch -d modulo/mi-modulo
```

Para el siguiente módulo, vuelve al paso 1 con otro nombre.

## Problemas frecuentes

| Problema | Qué hacer |
|---|---|
| El módulo no aparece | Revisa la importación, ejecuta `deploy` y reinicia |
| Está verde pero no hace nada | Comprueba que estés en una sesión y que llegue ese paquete |
| No sabes qué paquete usar | Pruébalo primero con **PacketCounter** |
| Git rechaza el `push` | Comprueba tu acceso y lee el error. Si hay cambios remotos en tu rama, usa `git pull`. No uses `--force` |
| Aparece un conflicto | En `index.ts`, conserva las importaciones de los módulos que deban seguir, elimina las marcas de conflicto y ejecuta `check` antes de guardar la solución |
| Falta el módulo de tu compañero | `deploy` instala lo que contiene tu rama actual. Su módulo debe estar en ella, normalmente tras unirlo a `main` |
