// Muestra en el chat las animaciones, sonidos y emotes que llegan del servidor.
// Solo lee paquetes. Agrupa animaciones y sonidos; los emotes salen al llegar.
import { defineModule } from "@protohax/userscript";
import { createLogger } from "../lib/log";

const log = createLogger("PacketLogger");

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMPTY_UUID = "00000000-0000-0000-0000-000000000000";

defineModule(
  { name: "PacketLogger" },
  {
    animate: { type: "boolean", name: "Animate", def: true },
    levelSound: { type: "boolean", name: "Level Sound", def: true },
    playSound: { type: "boolean", name: "Play Sound", def: true },
    emote: { type: "boolean", name: "Emote", def: true },
    maxEmoteTicks: { type: "number", name: "Max Emote Ticks", def: 1200, min: 20, max: 12000, step: 20 },
    interval: { type: "number", name: "Interval (s)", def: 5, min: 2, max: 30, step: 1 },
    maxLines: { type: "number", name: "Max Lines", def: 8, min: 1, max: 20, step: 1 },
  },
  (ctx) => {
    // Mensaje -> veces que apareció en el intervalo actual.
    const pending = new Map<string, number>();
    let lastFlush = Date.now();
    // Emote ya mostrado -> momento en que se mostró.
    const recentEmotes = new Map<string, number>();

    const add = (message: string) => pending.set(message, (pending.get(message) ?? 0) + 1);

    const reset = () => {
      pending.clear();
      lastFlush = Date.now();
    };

    // Línea local: solo la ves tú, no se envía al servidor.
    const show = (message: string) => {
      log(message);
      ctx.session.sendChatMessage(`§b[PacketLogger] §f${message}`);
    };

    const flush = () => {
      const entries = [...pending].sort((a, b) => b[1] - a[1]);
      const shown = entries.slice(0, ctx.options.maxLines.value);

      for (const [message, times] of shown) {
        show(times > 1 ? `${message} §7x${times}` : message);
      }

      const hidden = entries.length - shown.length;
      if (hidden > 0) show(`§7... y ${hidden} mensajes distintos más`);

      reset();
    };

    ctx.onEnable(() => {
      reset();
      recentEmotes.clear();
      show(`activado: resumen cada ${ctx.options.interval.value} s`);
    });

    ctx.onDisable(reset);

    ctx.on("tick", () => {
      if (Date.now() - lastFlush >= ctx.options.interval.value * 1000) flush();
    });

    ctx.onPacket("animate", (packet) => {
      if (!packet.isIncoming || !ctx.options.animate.value) return;

      // `animate` usa el ID de ejecución, la misma clave que `entities`.
      const entity = ctx.session.entityState.entities.get(packet.runtime_entity_id);
      const who = entity ? entity.name : `entidad ${packet.runtime_entity_id}`;
      add(`animate: ${packet.action_id} (${who})`);
    });

    ctx.onPacket("level_sound_event", (packet) => {
      if (!packet.isIncoming || !ctx.options.levelSound.value) return;

      // Trae `entity_unique_id`, que no es la clave de `entities`.
      add(`level_sound: ${packet.sound_id} (${packet.entity_type || "sin entidad"})`);
    });

    ctx.onPacket("play_sound", (packet) => {
      if (!packet.isIncoming || !ctx.options.playSound.value) return;

      // Sin volumen ni tono para que los repetidos se agrupen.
      add(`play_sound: ${packet.name}`);
    });

    ctx.onPacket("emote", (packet) => {
      if (!packet.isIncoming || !ctx.options.emote.value) return;

      const { emote_id: id, emote_length_ticks: ticks } = packet;

      // No repetir el mismo emote de la misma entidad en menos de 1 s.
      const key = `${packet.entity_id}:${id}`;
      const now = Date.now();
      if (now - (recentEmotes.get(key) ?? -Infinity) < 1000) return;
      recentEmotes.set(key, now);

      // Los datos raros no se ocultan: se muestran con un aviso.
      const problems: string[] = [];
      if (!UUID_PATTERN.test(id) || id === EMPTY_UUID) problems.push("UUID no válido");
      if (!Number.isInteger(ticks) || ticks <= 0 || ticks > ctx.options.maxEmoteTicks.value) {
        problems.push("duración fuera de rango");
      }

      const entity = ctx.session.entityState.entities.get(packet.entity_id);
      const who = entity ? entity.name : `entidad ${packet.entity_id}`;

      show(`emote de ${who}`);
      show(`emote_id: ${id}`);
      show(`emote_length_ticks: ${ticks} (~${(ticks / 20).toFixed(1)} s)`);
      show(problems.length > 0 ? `§c${problems.join(", ")}` : "§aformato UUID y duración OK");
    });
  },
);
