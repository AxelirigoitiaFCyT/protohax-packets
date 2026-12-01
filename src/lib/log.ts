// Mensajes con el nombre del módulo, para encontrarlos en el registro:
// %TEMP%\ProtoHax\log.txt
export function createLogger(moduleName: string) {
  return (message: string) => console.log(`[${moduleName}] ${message}`);
}
