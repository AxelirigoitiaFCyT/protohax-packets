# Receta para crear un módulo

`actualizar → rama → crear → importar → comprobar → desplegar → probar → commit → unir a main → push`

Proyecto personal: cada módulo se hace en su propia rama, para que `main` conserve solo lo que ya funciona.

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
2. Con Minecraft abierto, inyecta el cliente **antes** de entrar.
3. Entra en un Realm o servidor donde esté permitido. En el menú principal los módulos no se ejecutan.
4. Activa el módulo en la categoría **Script**, con el punto verde.

En nuestras pruebas, si se inyecta el cliente estando ya dentro del Realm, los módulos no funcionan. Probablemente ProtoHax se pierde el inicio de la conexión. Si te pasa, prueba a salir y volver a entrar sin quitar la inyección.

Comprueba:

- [ ] Aparece en el menú.
- [ ] Muestra «activado».
- [ ] Reacciona cuando llega el paquete esperado.
- [ ] Las opciones funcionan.
- [ ] No llena el chat.
- [ ] Al desactivarlo, deja de reaccionar y muestra el total.
- [ ] Al activarlo otra vez, el contador empieza desde cero.

Si falla: corrige → `check` → `deploy` → reinicia → prueba. Haz el commit cuando funcione.

### Probar en Android (opcional)

La cuenta no sincroniza los scripts: hay que pasar el archivo al celular. Un solo archivo, `dist/protohax-packets.js`, contiene todos los módulos.

1. En la PC, ejecuta `npm run check` y `npm run deploy` (o `npm run build` si solo quieres generar el archivo).
2. Pasa `dist/protohax-packets.js` al celular por cable USB, Drive o enviándotelo a ti mismo. Comprueba que termine en `.js`.
3. En ProtoHax para Android, abre **Scripts** e importa el archivo.
4. Reemplaza la versión anterior. Si quedan dos copias, deja habilitada solo la nueva para no cargar dos veces los mismos módulos.
5. Cierra ProtoHax por completo y vuelve a abrirlo.
6. Inyecta el cliente antes de entrar al Realm y activa los módulos en **Script**.

El celular no se actualiza solo: repite estos pasos después de cada cambio. Las opciones y los módulos activados no se transfieren con el `.js`. En nuestra prueba, los módulos funcionaron en Android igual que en la PC.

El comando `npm run deploy` de este proyecto copia solo a la PC y no admite `--adb`.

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

## 7. Sube la rama (copia de seguridad)

```powershell
git push -u origin modulo/mi-modulo
```

`-u` vincula tu rama con la de GitHub. Para los siguientes cambios de esa misma rama basta con `git push`.

## 8. Une la rama a `main`

Hazlo solo cuando el módulo funcione. Ejecuta los comandos uno por uno y detente si alguno da error.

```powershell
git switch main
```

```powershell
git pull
```

```powershell
git merge --no-ff modulo/mi-modulo -m "Une MiModulo"
```

`--no-ff` deja registrado en el historial cuándo uniste el módulo.

```powershell
npm run check
```

Si no hay errores:

```powershell
git push
```

## 9. Limpia y vuelve a empezar

Borra la rama local ya unida:

```powershell
git branch -d modulo/mi-modulo
```

Opcionalmente, borra también su copia en GitHub:

```powershell
git push origin --delete modulo/mi-modulo
```

Para el siguiente módulo, vuelve al paso 1 con otro nombre.

## Control de errores

| Quieres | Comando |
|---|---|
| Ver el historial | `git log --oneline` (sal con `q` si hace falta) |
| Ver cambios sin guardar | `git diff` |
| Ver qué cambió un commit | `git show <id-del-commit>` |
| Revisar una versión anterior | `git switch --detach <id-del-commit>` |
| Volver a la versión actual | `git switch main` |
| Deshacer un commit normal | `git revert <id-del-commit>` |

- Antes de cambiar de versión, guarda tus cambios con un commit y comprueba `git status`.
- Para probar otra versión en el juego, ejecuta `npm run deploy` después de cambiar a ella y reinicia ProtoHax. Cambiar de versión en Git no modifica el script instalado. Si su `package.json` es distinto, ejecuta antes `npm install`.
- `git revert` crea un commit nuevo que deshace los cambios, sin borrar el historial. Un commit de unión (*merge*) necesita opciones adicionales.
- Evita `git reset --hard` y `git push --force`: pueden hacerte perder trabajo.

### Marcar versiones que funcionan

Después de unir y probar los módulos, pon una etiqueta. Usa un número nuevo cada vez:

```powershell
git tag -a v0.2.0 -m "Versión probada"
```

```powershell
git push origin v0.2.0
```

## Problemas frecuentes

| Problema | Qué hacer |
|---|---|
| El módulo no aparece | Revisa la importación, ejecuta `deploy` y reinicia |
| Está verde pero no hace nada | Comprueba que estés en una sesión y que llegue ese paquete |
| No sabes qué paquete usar | Pruébalo primero con **PacketCounter** |
| Git rechaza el `push` | Comprueba que hayas iniciado sesión y lee el error. Si GitHub tiene cambios que no tienes, usa `git pull`. No uses `--force` |
| Aparece un conflicto | En `index.ts`, conserva las importaciones de los módulos que deban seguir, elimina las marcas de conflicto, ejecuta `check` y haz el commit de la solución. Para cancelar una unión sin terminar: `git merge --abort` |
| Falta un módulo en el cliente | `deploy` instala lo que contiene tu rama actual. Comprueba en qué rama estás y si ese módulo ya está unido |
