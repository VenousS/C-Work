import {WASI,File,OpenFile,PreopenDirectory,ConsoleStdout} from '@bjorn3/browser_wasi_shim';
self.onmessage=async({data:{module,library,code,input}})=>{
try{
const encoder=new TextEncoder();
const stdout=new TextDecoder(),stderr=new TextDecoder();
let output='',errors='',size=0;
function stream(decoder,append){
return new ConsoleStdout(chunk=>{
size+=chunk.length;
if(size>32768)throw new Error('Слишком много вывода. Проверь цикл.');
append(decoder.decode(chunk,{stream:true}));
});
}
const fds=[
new OpenFile(new File(encoder.encode(input),{readonly:true})),
stream(stdout,s=>output+=s),stream(stderr,s=>errors+=s),
new PreopenDirectory('/usr/local/lib',[['python312.zip',new File(library,{readonly:true})]])
];
const wasi=new WASI(['python','-S','-B','-c',code],['PYTHONPATH=/usr/local/lib/python312.zip','PYTHONHOME=/usr/local','PYTHONUTF8=1','PYTHONHASHSEED=0'],fds,{debug:false});
const api=wasi.wasiImport;
// WASI counts UTF-8 bytes including each trailing zero.
api.args_sizes_get=(argc,size)=>{
const memory=new DataView(wasi.inst.exports.memory.buffer);
memory.setUint32(argc,wasi.args.length,true);
memory.setUint32(size,wasi.args.reduce((sum,arg)=>sum+encoder.encode(arg).length+1,0),true);
return 0;
};
const open=api.path_open;
api.path_open=(...args)=>args[4]!==0?76:open(...args);
for(const name of ['path_create_directory','path_unlink_file','path_rename','fd_allocate','fd_filestat_set_size','fd_pwrite'])api[name]=()=>76;
const instance=await WebAssembly.instantiate(module,{wasi_snapshot_preview1:api});
const status=wasi.start(instance);
self.postMessage({output,error:status?errors||'Программа завершилась с ошибкой.':''});
}catch(error){self.postMessage({error:error.message})}
}

