// Mide qué paquetes del servidor llegan más y cuánto pesan (aprox.).
// Solo lee: nunca retiene ni modifica paquetes.
import { defineModule } from "@protohax/userscript";
import type { PacketQueueChecker } from "@protohax/userscript";

// Límites para que medir no sea más caro que el propio paquete.
const MAX_NODES = 2000; // valores visitados como máximo por paquete
const SAMPLE = 16; // elementos de un array que se miden; el resto se extrapola
const MAX_DEPTH = 8;

type Stats = { count: number; bytes: number; max: number };

// Tamaño aproximado del paquete ya decodificado, en bytes.
// No es el tamaño real en la red (que va comprimido): sirve para comparar.
function estimateSize(body: unknown): number {
  let budget = MAX_NODES;

  const visit = (v: unknown, depth: number): number => {
    if (--budget < 0) return 0;
    if (v === null || v === undefined) return 1;

    switch (typeof v) {
      case "number":
        return 4;
      case "bigint":
        return 8;
      case "boolean":
        return 1;
      case "string":
        return v.length + 1;
      case "object":
        break;
      default:
        return 0; // funciones y símbolos
    }

    // Datos binarios (chunks, skins...): su tamaño es exacto y barato.
    if (ArrayBuffer.isView(v)) return v.byteLength;
    if (v instanceof ArrayBuffer) return v.byteLength;
    if (depth >= MAX_DEPTH) return 8;

    if (Array.isArray(v)) {
      if (v.length === 0) return 1;
      const k = Math.min(v.length, SAMPLE);
      let sum = 0;
      for (let i = 0; i < k; i++) sum += visit(v[i], depth + 1);
      return Math.round((sum * v.length) / k);
    }

    if (v instanceof Map || v instanceof Set) return v.size * 8;

    let sum = 0;
    for (const key in v) sum += visit((v as Record<string, unknown>)[key], depth + 1);
    return sum;
  };

  try {
    return visit(body, 0);
  } catch {
    return 0; // un getter que falla no debe romper la medición
  }
}

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;
const fmt = (bytes: number) => (bytes < 1024 ? `${Math.round(bytes)} B` : kb(bytes));

function addTo(map: Map<string, Stats>, name: string, size: number) {
  const s = map.get(name) ?? { count: 0, bytes: 0, max: 0 };
  s.count++;
  s.bytes += size;
  s.max = Math.max(s.max, size);
  map.set(name, s);
}

const byBytes = (map: Map<string, Stats>) => [...map].sort((a, b) => b[1].bytes - a[1].bytes);

defineModule(
  { name: "PacketProfiler" },
  {
    top: { type: "number", name: "Top", def: 10, min: 3, max: 30, step: 1 },
    liveReport: { type: "boolean", name: "Live Report", def: false },
    interval: { type: "number", name: "Interval (s)", def: 10, min: 5, max: 60, step: 5 },
  },
  (ctx) => {
    const total = new Map<string, Stats>();
    const windowStats = new Map<string, Stats>();
    let startedAt = 0;
    let lastReport = 0;
    let second = 0;
    let inSecond = 0;
    let peakPerSecond = 0;

    // Solo lo ves tú, no se envía al servidor.
    const show = (message: string) =>
      ctx.session.sendChatMessage(`§6[PacketProfiler] §f${message}`);

    const checker: PacketQueueChecker = {
      shouldQueue(name, body, isIncoming, isInjected) {
        if (!isIncoming || isInjected) return false;

        const size = estimateSize(body);
        addTo(total, name, size);
        if (ctx.options.liveReport.value) addTo(windowStats, name, size);

        // Pico de paquetes en un mismo segundo.
        const now = Math.floor(Date.now() / 1000);
        if (now !== second) {
          peakPerSecond = Math.max(peakPerSecond, inSecond);
          second = now;
          inSecond = 0;
        }
        inSecond++;

        return false; // solo observar
      },
    };

    ctx.onEnable(() => {
      total.clear();
      windowStats.clear();
      startedAt = lastReport = Date.now();
      second = inSecond = peakPerSecond = 0;
      // Mientras está activo, el cliente decodifica todos los paquetes.
      ctx.session.connection.addPacketQueueChecker(checker);
      show("midiendo... desactívalo para ver el informe");
    });

    ctx.on("tick", () => {
      if (!ctx.options.liveReport.value) return;
      if (Date.now() - lastReport < ctx.options.interval.value * 1000) return;
      lastReport = Date.now();

      const top = byBytes(windowStats).slice(0, 3);
      windowStats.clear();
      if (top.length === 0) return;

      show(`§7últimos ${ctx.options.interval.value} s: ` +
        top.map(([name, s]) => `${name} ${kb(s.bytes)} (${s.count})`).join(" §7| §f"));
    });

    ctx.onDisable(() => {
      ctx.session.connection.removePacketQueueChecker(checker);
      peakPerSecond = Math.max(peakPerSecond, inSecond);

      const seconds = Math.max((Date.now() - startedAt) / 1000, 1);
      let packets = 0;
      let bytes = 0;
      for (const s of total.values()) {
        packets += s.count;
        bytes += s.bytes;
      }

      if (packets === 0) {
        show("no llegó ningún paquete del servidor");
        return;
      }

      show(`${seconds.toFixed(0)} s | ${packets} paquetes (${(packets / seconds).toFixed(0)}/s, pico ${peakPerSecond}/s) | ~${kb(bytes)} (${kb(bytes / seconds)}/s)`);
      show("§7más pesados (tamaño estimado):");

      for (const [name, s] of byBytes(total).slice(0, ctx.options.top.value)) {
        const share = ((s.bytes / bytes) * 100).toFixed(0);
        show(`${name}: ${kb(s.bytes)} §7${share}% | ${s.count}x | media ${fmt(s.bytes / s.count)} | máx ${fmt(s.max)}`);
      }
    });
  },
);
