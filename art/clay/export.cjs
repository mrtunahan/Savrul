// Convert only the in-game layers. The full portraits stay in the art directory.
const path = require('node:path');
const fs = require('node:fs');
const sharp = require('sharp');
const folder = path.join(__dirname, 'png');
const target = path.join(__dirname, '../../www/assets/clay');
async function run() {
  const files = fs.readdirSync(folder).filter(file=>file.endsWith('.png') && !file.startsWith('portrait-'));
  if (files.length !== 57) throw Error('Expected 20 bodies, 36 weapon layers and one rolling pin');
  fs.mkdirSync(target,{recursive:true});
  for (const file of files) {
    const name = path.basename(file, '.png');
    await sharp(path.join(folder,file)).webp({quality:91}).toFile(path.join(target,name+'.webp'));
  }
  console.log('Exported',files.length,'layers.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
