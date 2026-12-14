const fs=require('node:fs'),sharp=require('sharp');
(async()=>{
 fs.mkdirSync('assets/optimized',{recursive:true});
 for(const name of fs.readdirSync('assets/screens').filter(n=>n.endsWith('.jpg'))){
  const source='assets/screens/'+name;
  for(const size of name.includes('phone')?[240,390]:[640,1200]){
   for(const format of ['webp','avif']){
    const out='assets/optimized/'+name.slice(0,-4)+'-'+size+'.'+format;
    if(fs.existsSync(out)&&fs.statSync(out).mtimeMs>fs.statSync(source).mtimeMs)continue;
    await sharp(source).resize({width:size,withoutEnlargement:true}).toFormat(format,{quality:format==='webp'?84:60,effort:4}).toFile(out);
   }
  }
 }
})().catch(err=>{console.error(err);process.exit(1)});
