const fs = require('fs');
const path = require('path');
const axios = require('axios');
const gis = require('g-i-s');
const { saveDatabase } = require('../../lib/database');
const { formatTime } = require('../../lib/utils');

module.exports = {
    name: 'gacha',
    alias: ['roll', 'waifu', 'husbando', 'rp'],
    category: 'fun',
    desc: 'Invoca un personaje aleatorio para llenar el vacío de tu alma.',

    // Agregamos esMod a la desestructuración
    run: async (sock, msg, { sender, esMod, styleText }) => {
        // 1. GESTIÓN DE COOLDOWN (Inmunidad para Mods y Owner)
        const espera = 60 * 60 * 1000; // 1 Hora
        if (!global.db.timers[sender]) global.db.timers[sender] = {};
        
        const ultimoUso = global.db.timers[sender].gacha || 0;
        const tiempoRestante = espera - (Date.now() - ultimoUso);

        // --- CAMBIO AQUÍ: esMod permite saltarse la espera ---
        if (!esMod && tiempoRestante > 0) {
            return sock.sendMessage(msg.key.remoteJid, { 
                text: `⏳ ${styleText("Desesperado, ¿eh?")}\nVuelve a intentar en: *${formatTime(tiempoRestante / 1000)}*` 
            }, { quoted: msg });
        }

        // 2. CARGAR BASE DE DATOS DE PERSONAJES
        const dbPath = path.join(process.cwd(), 'personajes.json');
        if (!fs.existsSync(dbPath)) return sock.sendMessage(msg.key.remoteJid, { text: styleText('📂 Error: No existe personajes.json') }, { quoted: msg });
        
        const personajes = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
        if (personajes.length === 0) return sock.sendMessage(msg.key.remoteJid, { text: styleText('📂 Error: La base de datos está vacía.') }, { quoted: msg });

        // 3. SELECCIÓN DE PERSONAJE
        const personaje = personajes[Math.floor(Math.random() * personajes.length)];
        
        // Actualizamos timer (aunque el mod no tenga espera, registramos el uso)
        global.db.timers[sender].gacha = Date.now();
        saveDatabase('timers');

        // Estado del personaje
        let estado = "🟢 LIBRE";
        let ownerTag = "";
        let captionExtra = `_Responde con ${styleText('#claim')} para reclamarlo._`;

        if (personaje.owner) {
            estado = "🔴 RECLAMADO";
            const ownerId = personaje.owner.split('@')[0];
            ownerTag = `@${ownerId}`;
            captionExtra = `_Ya tiene dueño. Llora en un rincón._`;
        }

        // 4. LÓGICA DE IMAGEN (CACHE LOCAL + GOOGLE)
        const safeName = personaje.nombre.trim().replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
        const filesDir = path.join(process.cwd(), 'files');
        const extensiones = ['.jpg', '.jpeg', '.png', '.webp'];
        
        let bufferImagen = null;

        // A) Buscar en local
        if (fs.existsSync(filesDir)) {
            for (const ext of extensiones) {
                const ruta = path.join(filesDir, `${safeName}${ext}`);
                if (fs.existsSync(ruta)) {
                    bufferImagen = fs.readFileSync(ruta);
                    break;
                }
            }
        }

        // B) Si no hay local, buscar en Google
        if (!bufferImagen) {
            try {
                bufferImagen = await new Promise((resolve) => {
                    const query = `${personaje.nombre} anime aesthetic icon`;
                    gis(query, async (error, results) => {
                        if (error || !results || results.length === 0) return resolve(null);
                        
                        for (const img of results.slice(0, 3)) {
                            try {
                                const res = await axios.get(img.url, { responseType: 'arraybuffer', timeout: 5000 });
                                if (!fs.existsSync(filesDir)) fs.mkdirSync(filesDir);
                                fs.writeFileSync(path.join(filesDir, `${safeName}.jpg`), res.data);
                                return resolve(res.data);
                            } catch (e) { continue; }
                        }
                        resolve(null);
                    });
                });
            } catch (e) { console.error("[GACHA] Error buscando imagen:", e); }
        }

        // 5. ENVIAR MENSAJE
        let texto = `🃏 | *GACHA SYSTEM* | 🃏\n\n`;
        texto += `👤 ${styleText("Nombre:")} ${personaje.nombre}\n`;
        texto += `💎 ${styleText("Valor:")} ${personaje.valor || 100}\n`;
        texto += `📊 ${styleText("Estado:")} ${styleText(estado)} ${ownerTag}\n\n`;
        texto += captionExtra;

        if (bufferImagen) {
            await sock.sendMessage(msg.key.remoteJid, { 
                image: bufferImagen, 
                caption: texto,
                mentions: personaje.owner ? [personaje.owner] : []
            }, { quoted: msg });
        } else {
            await sock.sendMessage(msg.key.remoteJid, { 
                text: texto,
                mentions: personaje.owner ? [personaje.owner] : []
            }, { quoted: msg });
        }
    }
};