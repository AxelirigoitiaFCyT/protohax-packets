// Cuenta los paquetes que llegan del servidor mientras está activado.
// Al desactivarlo, registra los más frecuentes. Nunca retiene paquetes.
import { defineModule, utils } from "@protohax/userscript";
import type { PacketQueueChecker } from "@protohax/userscript";
import { createLogger } from "../lib/log";

const log = createLogger("PacketCounter");

defineModule(
  { name: "PacketCounter" },
  {
    top: { type: "number", name: "Top", def: 15, min: 5, max: 50, step: 1 },
  },
  (ctx) => {
    const counts = new Map<string, number>();

    const checker: PacketQueueChecker = {
      shouldQueue(name, _body, isIncoming) {
        if (isIncoming) counts.set(name, (counts.get(name) ?? 0) + 1);
        return false; // solo observar
      },
    };

    ctx.onEnable(() => {
      counts.clear();
      // Mientras está registrado, el cliente decodifica todos los paquetes.
      ctx.session.connection.addPacketQueueChecker(checker);
      log("contando paquetes entrantes...");
      utils.sendToast("PacketCounter: contando paquetes", "info");
      // Línea local: solo la ves tú, no se envía al servidor.
      ctx.session.sendChatMessage("§a[PacketCounter] contando paquetes...");
    });

    ctx.onDisable(() => {
      ctx.session.connection.removePacketQueueChecker(checker);

      const top = [...counts]
        .sort((a, b) => b[1] - a[1])
        .slice(0, ctx.options.top.value);

      const lines = [
        `${counts.size} tipos de paquete distintos`,
        ...top.map(([name, total]) => `${name}: ${total}`),
      ];

      for (const line of lines) {
        log(line);
        ctx.session.sendChatMessage(`§e[PacketCounter] §f${line}`);
      }
    });
  },
);
