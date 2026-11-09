async function install(m){return m.evaluate(()=>{
 if(wx.__homeShareTrace)return {installed:true,already:true};
 wx.__homeShareTrace={calls:[],exports:[],nativeMocksUsed:false};const originals={};wx.__homeShareRestore=()=>{for(const [name,original]of Object.entries(originals))wx[name]=original;delete wx.__homeShareTrace;delete wx.__homeShareRestore;return true;};
 for(const name of ['canvasToTempFilePath','showShareImageMenu']){
  const original=wx[name];originals[name]=original;if(typeof original!=='function'){wx.__homeShareTrace.calls.push({name,available:false});continue;}
  wx[name]=function(options,...rest){wx.__homeShareTrace.calls.push({name,path:options?.path||'',canvasId:options?.canvasId||''});
   const value={...options,success(result){if(name==='canvasToTempFilePath')wx.__homeShareTrace.exports.push({path:result.tempFilePath});wx.__homeShareTrace.calls.push({name,status:'success'});if(options.success)options.success(result);},fail(error){wx.__homeShareTrace.calls.push({name,status:'fail',message:error.errMsg});if(options.fail)options.fail(error);}};
   return original.apply(wx,[value,...rest]);
  };
 }
 return {installed:true,nativeMocksUsed:false};
});}
module.exports={install};
