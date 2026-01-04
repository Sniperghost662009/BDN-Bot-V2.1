const webp = require('node-webpmux'); // Requisito: npm install node-webpmux

// --- FUNCIÓN PRIVADA: INYECTOR DE METADATA (EXIF) ---
async function addExif(webpBuffer, packname, author) {
    const img = new webp.Image();
    const json = { 
        "sticker-pack-id": "com.bdn.bot", 
        "sticker-pack-name": packname, 
        "sticker-pack-publisher": author, 
        "emojis": ["💀", "🤖"] 
    };

    // Construcción del header Exif (Little Endian)
    // No intentes entender estos bytes a menos que te guste el dolor de cabeza
    const exifAttr = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]);
    const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf-8');
    const exif = Buffer.concat([exifAttr, jsonBuffer]);
    
    // Inyectar la longitud del JSON en el byte 14
    exif.writeUIntLE(jsonBuffer.length, 14, 4);

    await img.load(webpBuffer);
    img.exif = exif;
    
    return await img.save(null);
}

// --- EXPORTACIÓN DE UTILIDADES ---
module.exports = {
    // Dormir (Pausa artificial)
    sleep: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

    // Elegir algo al azar de un array
    pickRandom: (list) => {
        return list[Math.floor(Math.random() * list.length)];
    },

    // Formatear tiempo (Segundos a "1h 20m 3s")
    formatTime: (seconds) => {
        seconds = Number(seconds);
        const d = Math.floor(seconds / (3600 * 24));
        const h = Math.floor(seconds % (3600 * 24) / 3600);
        const m = Math.floor(seconds % 3600 / 60);
        const s = Math.floor(seconds % 60);
        
        const dDisplay = d > 0 ? d + (d == 1 ? " día, " : " días, ") : "";
        const hDisplay = h > 0 ? h + (h == 1 ? " hora, " : " horas, ") : "";
        const mDisplay = m > 0 ? m + (m == 1 ? " min, " : " min, ") : "";
        const sDisplay = s > 0 ? s + (s == 1 ? " seg" : " seg") : "";
        return dDisplay + hDisplay + mDisplay + sDisplay;
    },

    // Formatear números a moneda (1000 -> 1,000)
    formatMoney: (number) => {
        return new Intl.NumberFormat('en-US').format(number);
    },

    // La nueva función de stickers
    addExif
};