// Copia el script compilado a la carpeta de scripts del cliente.
// Destino: PROTOHAX_SCRIPTS_DIR o, por defecto, %APPDATA%\ProtoHax\scripts.
import { copyFileSync, existsSync } from "node:fs";
import { basename, join } from "node:path";

const source = "dist/protohax-packets.js";
const appData = process.env.APPDATA;
const targetDir =
  process.env.PROTOHAX_SCRIPTS_DIR ?? (appData ? join(appData, "ProtoHax", "scripts") : undefined);

if (!existsSync(source)) {
  console.error(`No existe ${source}. Ejecuta primero: npm run build`);
  process.exit(1);
}

if (!targetDir || !existsSync(targetDir)) {
  console.error(
    `No encontré la carpeta de scripts (${targetDir ?? "APPDATA no definido"}).\n` +
      "Define PROTOHAX_SCRIPTS_DIR con la ruta correcta.",
  );
  process.exit(1);
}

const target = join(targetDir, basename(source));
copyFileSync(source, target);
console.log(`Copiado a ${target}`);
console.log("Reinicia el cliente para cargar los cambios.");
