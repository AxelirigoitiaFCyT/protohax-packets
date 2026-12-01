# ProtoHax Packets

Módulos de ProtoHax UserScript para leer paquetes y reaccionar a ellos.

## Primera vez

Necesitas Node.js. En la carpeta del proyecto:

```powershell
npm install
```

El paquete `@protohax/userscript` está fijado en la versión 0.6.0.

## Uso diario

| Comando | Qué hace |
|---|---|
| `npm run check` | Comprueba los tipos (el empaquetador no lo hace) |
| `npm run build` | Genera `dist/protohax-packets.js` |
| `npm run deploy` | Compila y copia a `%APPDATA%\ProtoHax\scripts` |

Después de desplegar, **reinicia el cliente**. Los módulos aparecen en la categoría **Script**.

Los módulos solo se ejecutan con una sesión conectada (por ejemplo, un Realm o un servidor), no en el menú.
En las pruebas en este equipo, los `console.log` no llegaron al registro, por eso los módulos escriben en el chat.

Ver el registro en tiempo real:

```powershell
Get-Content "$env:TEMP\ProtoHax\log.txt" -Wait -Tail 50
```

## Estructura

| Ruta | Contenido |
|---|---|
| `src/index.ts` | Importa todos los módulos |
| `src/modules/` | Un archivo por módulo |
| `src/lib/` | Código compartido entre módulos |
| `scripts/deploy.mjs` | Copia el script al cliente |

## Módulos incluidos

- **PacketLogger:** muestra en el chat (solo en tu cliente) un resumen agrupado de `animate`, `level_sound_event` y `play_sound` del servidor, y cada `emote` entrante con su `emote_id` y duración.
- **PacketCounter:** cuenta los paquetes entrantes y muestra los más frecuentes al desactivarlo.
- **ItemInspector:** muestra en el chat el nombre, la cantidad, la metadata y la durabilidad del objeto que sostienes. Solo lee.
- **PacketProfiler:** mide qué paquetes del servidor llegan más y cuánto pesan (tamaño estimado) para buscar causas de lag. Solo lee.
