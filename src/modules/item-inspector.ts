// Muestra en el chat los datos del objeto que sostienes. Solo lee.
import { defineModule } from "@protohax/userscript";

defineModule(
  { name: "ItemInspector" },
  {
    showMetadata: { type: "boolean", name: "Show Metadata", def: true },
    showDurability: { type: "boolean", name: "Show Durability", def: true },
  },
  (ctx) => {
    let previous = "";
    let lastMessage = 0;

    // Solo lo ves tú, no se envía al servidor.
    const show = (message: string) =>
      ctx.session.sendChatMessage(`§d[ItemInspector] §f${message}`);

    const describeHand = () => {
      const held = ctx.session.entityState.localPlayer.inventory.hand;
      if (!held) return "mano vacía";

      const parts = [`${held.definition.name} x${held.amount}`];

      if (ctx.options.showMetadata.value) parts.push(`metadata: ${held.metadata}`);

      // `held.durability` es el daño acumulado, no lo que le queda.
      // Se asume que los objetos sin desgaste tienen un máximo de 0.
      const max = held.definition.durability;
      if (ctx.options.showDurability.value && max > 0) {
        parts.push(`daño: ${held.durability}`, `restante: ${max - held.durability}/${max}`);
      }

      return parts.join(" | ");
    };

    ctx.onEnable(() => {
      previous = "";
      lastMessage = 0;
      show("activado");
    });

    ctx.on("tick", () => {
      const status = describeHand();
      if (status === previous) return;

      // Como máximo un mensaje por segundo. Si el cambio llega antes,
      // se muestra el estado más reciente cuando pase ese tiempo.
      if (Date.now() - lastMessage < 1000) return;

      previous = status;
      lastMessage = Date.now();
      show(status);
    });
  },
);
