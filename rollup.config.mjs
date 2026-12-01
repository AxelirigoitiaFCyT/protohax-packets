import swc from "@rollup/plugin-swc";
import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";

export default {
  input: "src/index.ts",
  output: {
    file: "dist/protohax-packets.js",
    format: "es",
    sourcemap: "inline",
    // Un userscript siempre es un único archivo.
    inlineDynamicImports: true,
  },
  // El cliente resuelve estas importaciones al cargar el script.
  // No deben incluirse en el archivo compilado.
  external: [
    "@protohax/userscript",
    "preact",
    "preact/compat",
    "@preact/compat",
    "htm",
    /^phaxuser:/,
  ],
  plugins: [
    resolve({
      extensions: [".ts", ".mjs", ".js", ".json"],
      browser: false,
      preferBuiltins: false,
    }),
    commonjs(),
    swc({ swc: { jsc: { target: "esnext", parser: { syntax: "typescript" } } } }),
  ],
};
