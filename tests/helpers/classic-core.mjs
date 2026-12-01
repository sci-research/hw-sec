import {readFile} from "node:fs/promises";
import vm from "node:vm";

// Load classic browser scripts in caller-specified dependency order.
// No network, DOM or persistent storage is supplied by the harness.
export async function loadClassicCore(sources, expression) {
  const context=vm.createContext({});
  for(const source of sources) {
    const code=await readFile(source,"utf8");
    vm.runInContext(code,context,{filename:String(source),timeout:2000});
  }
  return vm.runInContext(expression,context,{timeout:2000});
}

// VM objects have a different prototype realm. Normalize only JSON-compatible
// outputs, preserving null; use exact keys and explicit floating tolerance.
export function plain(value) { return JSON.parse(JSON.stringify(value)); }
