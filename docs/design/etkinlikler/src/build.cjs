const fs=require('fs'),path=require('path'),g=path.resolve(__dirname,'../../../../www');
const read=p=>fs.readFileSync(path.resolve(__dirname,p),'utf8'),data=(p,m='image/webp')=>'data:'+m+';base64,'+fs.readFileSync(path.join(g,p)).toString('base64');
const files={blue:'sc/rival-1',red:'sc/rival-0',purple:'sc/rival-2',ribbon:'sc/finish-ribbon',meadow:'bg_meadow',pamuk:'bg_pamukkale',pistol:'w_pistol',glove:'w_glove',trophy:'ev/trophy_s',cherry:'clay/cherry',rocket:'w_rocket'};
for (const key of 'target star coin clay cards cal gift globe boot lock arenas'.split(' '))files[key]='ev/'+key;
for(const key in files)files[key]=data('assets/'+files[key]+'.webp');
let fonts=read(g+'/fonts/fonts.css').split('\n').slice(1,3).join('\n').replace(/url\(\.\/(.*?)\)/g,(m,name)=>'url('+data('fonts/'+name,'font/woff2')+')');
let html=read('template.html').replace('%FONT%',()=>fonts).replace('%FILES%',()=>JSON.stringify(files)).replace('%SCRIPTS%',()=>read('views.js')+read('nav.js')).replace('</style>',()=>read('more.css')+'\n</style>');
fs.writeFileSync(path.resolve(__dirname, '../Savrul-Etkinlikler.html'),html);
