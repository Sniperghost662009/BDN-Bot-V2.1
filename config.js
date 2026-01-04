const fs = require('fs'); 
const path = require('path');

// --- JERARQUÍA DE PODER ---
global.owner = [
    // [Numero/ID, Nombre, EsCreador?]
    ['5214922108173', 'El Caos (Principal)', true],  // Tu número de teléfono
    ['17553950769367', 'El Caos (LID)', true]        // Tu ID fantasma de WhatsApp
];

global.mods = []; 
global.premium = []; 

// --- IDENTIDAD DEL BOT ---
global.botname = 'BDN Bot v2.0';
global.packname = 'Sticker de';
global.author = 'BDN Bot';
global.wm = 'BDN Bot - By El Caos';
global.titulowm = '🤖 𝙱𝙳𝙽 𝙱𝙾𝚃 🤖';

// --- IMÁGENES ---
global.imagen1 = fs.existsSync('./menu.jpeg') ? fs.readFileSync('./menu.jpeg') : { url: 'https://i.imgur.com/TuImagen.jpeg' };
global.redes = ['https://github.com/tu_usuario'];

// --- CONFIGURACIÓN TÉCNICA ---
global.prefix = /^[#./!]/; 
global.wait = '⏳ *Procesando...*';
global.error = '❌ *Error.*';

// --- RECARGA AUTOMÁTICA ---
let file = require.resolve(__filename);
fs.watchFile(file, () => {
    fs.unwatchFile(file);
    console.log(`\x1b[31m[UPDATE]\x1b[0m config.js actualizado.`);
    delete require.cache[file];
    require(file);
});