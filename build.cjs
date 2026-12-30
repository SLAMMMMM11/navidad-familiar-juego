const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8')
const js=require('esbuild').buildSync({entryPoints:['client/game.js'],bundle:true,write:false,minify:true,legalComments:'inline',target:'es2020'}).outputFiles[0].text
let page=read('client/game.html').replace(/FONT-(\w+)-(\d+)/g,(_,face,n)=>fs.readFileSync('node_modules/@fontsource/'+face+'/files/'+face+'-latin-'+n+'-normal.woff2').toString('base64')).replace('/*CODE*/',()=>js.replaceAll('</script','<\\/script'))
for(let pkg of ['three','@fontsource/nunito','@fontsource/fredoka','socket.io-client'])page+='\n<!-- '+read('node_modules/'+pkg+'/LICENSE').replaceAll('--','- -')+' -->'
fs.mkdirSync('public',{recursive:true})
fs.writeFileSync('public/index.html',page)
