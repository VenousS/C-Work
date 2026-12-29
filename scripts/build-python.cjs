const fs=require('fs'),zlib=require('zlib'),path=require('path');
const root=process.argv[2];
const wasm=fs.readFileSync(path.join(root,'bin/python-3.12.0.wasm'));
const zip=fs.readFileSync(path.join(root,'usr/local/lib/python312.zip'));
let pos=8;
function read(){let value=0,shift=0;do{value|=(wasm[pos]&127)<<shift;shift+=7}while(wasm[pos++]&128);return value}
let parts=[wasm.subarray(0,8)],limited=false;
while(pos<wasm.length){
 const start=pos,id=wasm[pos++],length=read(),end=pos+length;
 if(id===5){
 if(read()!==1)throw Error('Unexpected memory count');
 read();const min=read();
 if(min>=1024)throw Error('Initial memory above limit');
 const minimum=min<128?[min]:[128|(min&127),min>>7];
 parts.push(Buffer.from([5,4+minimum.length,1,1,...minimum,128,8]));limited=true;
 }else if(id!==0)parts.push(wasm.subarray(start,end));
 pos=end;
}
const bytes=Buffer.concat(parts);
if(!limited||!WebAssembly.validate(bytes))throw Error('Invalid wasm');
const worker=require('esbuild').buildSync({entryPoints:['scripts/python-worker.mjs'],bundle:true,write:false,minify:true,nodePaths:[path.join(root,'node_modules')]}).outputFiles[0].text;
const pack=buffer=>zlib.gzipSync(buffer,{level:9}).toString('base64');
fs.writeFileSync('assets/vendor/python/runtime.js',`registerPython('${pack(bytes)}','${pack(zip)}',${JSON.stringify(worker)});\n`);
