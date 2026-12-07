let pending;
export async function loadCompatibleWasm(wasmPaths) {
  const base=new URL('../ort117/',wasmPaths);
  if(!pending) pending=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=new URL('ort.wasm.min.js',base).href;
    script.onload=()=>{const runtime=globalThis.ort;if(runtime?.env?.versions?.web!=='1.17.3'){pending=null;reject(Error('WASM runtime version mismatch'));return;}runtime.env.wasm.numThreads=1;runtime.env.wasm.proxy=false;runtime.env.wasm.wasmPaths=base.href;resolve(runtime);};
    script.onerror=()=>{pending=null;script.remove();reject(Error('Compatible WASM runtime download failed'));};
    document.head.append(script);
  });
  return pending;
}
