export function readWorkbook(data: ArrayBuffer): Promise<unknown[][]> {
  return new Promise((resolve,reject) => {
    const worker=new Worker(new URL("./xlsx.worker.ts",import.meta.url),{type:"module"});
    const stop=() => { clearTimeout(timer); worker.terminate(); };
    const timer=setTimeout(() => { stop(); reject(new Error("La lectura excedió 15 segundos. Reduce el archivo o importa CSV.")); },15000);
    worker.onmessage=(event: MessageEvent<{ rows?: unknown[][]; error?: string }>) => { stop(); if (event.data.rows) resolve(event.data.rows); else reject(new Error(event.data.error ?? "No se pudo leer el archivo.")); };
    worker.onerror=() => { stop(); reject(new Error("No se pudo abrir el XLSX. Intenta guardar sus valores como CSV.")); };
    worker.postMessage(data,[data]);
  });
}
