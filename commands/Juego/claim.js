const fs = require('fs');
const path = require('path');
const { saveDatabase } = require('../../lib/database');
const { formatTime } = require('../../lib/utils');

module.exports = {
    name: 'claim',
    alias: ['c', 'reclamar', 'mio'],
    category: 'fun',
    desc: 'Reclama un personaje del gacha antes de que te lo ganen.',

    // Agregamos esMod a los parámetros recibidos
    run: async (sock, msg, { sender, esMod, styleText, from }) => {
        // 1. VALIDAR SI RESPONDE A UN MENSAJE
        const quotedMsg = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
        if (!quotedMsg) {
            return sock.sendMessage(from, { text: `⚠️ ${styleText("Responde al mensaje del personaje.")}` }, { quoted: msg });
        }

        const textoRespondido = quotedMsg.imageMessage?.caption || quotedMsg.conversation || quotedMsg.extendedTextMessage?.text || "";

        // 2. VERIFICAR QUE SEA UN MENSAJE DE GACHA
        if (!textoRespondido.includes("GACHA") && !textoRespondido.includes("Valor:")) {
            return sock.sendMessage(from, { text: styleText('⚠️ Esto no parece un personaje oficial.') }, { quoted: msg });
        }

        // 3. EXTRAER NOMBRE
        const match = textoRespondido.match(/👤[\s\S]*?:\s*([^\n]+)/);
        
        if (!match) {
            return sock.sendMessage(from, { text: styleText('❌ No pude leer el nombre. ¿Es un gacha válido?') }, { quoted: msg });
        }

        const nombrePersonaje = match[1].trim();

        // 4. GESTIÓN DE COOLDOWN (Con inmunidad para Mods/Owners)
        const espera = 10 * 60 * 1000; 
        if (!global.db.timers[sender]) global.db.timers[sender] = {};

        const ultimoClaim = global.db.timers[sender].claim || 0;
        const tiempoRestante = espera - (Date.now() - ultimoClaim);

        // --- CAMBIO AQUÍ: esMod incluye al creador y a los moderadores ---
        if (!esMod && tiempoRestante > 0) {
            return sock.sendMessage(from, { 
                text: `⏳ ${styleText("Avaricia controlada.")}\nEspera *${formatTime(tiempoRestante / 1000)}* para reclamar otro.` 
            }, { quoted: msg });
        }

        // 5. OPERACIONES EN BASE DE DATOS
        const dbPath = path.join(process.cwd(), 'personajes.json');
        if (!fs.existsSync(dbPath)) return sock.sendMessage(from, { text: styleText('❌ Error: No existe la DB.') }, { quoted: msg });

        let personajes = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
        const index = personajes.findIndex(p => p.nombre.toLowerCase() === nombrePersonaje.toLowerCase());

        if (index === -1) {
            return sock.sendMessage(from, { text: `❌ El personaje "${nombrePersonaje}" no existe en la base de datos.` }, { quoted: msg });
        }

        const personaje = personajes[index];

        // 6. VERIFICAR PROPIEDAD
        if (personaje.owner) {
            if (personaje.owner === sender) {
                return sock.sendMessage(from, { text: styleText('Ya es tuyo. Deja de intentarlo.') }, { quoted: msg });
            }
            const currentOwnerId = personaje.owner.split('@')[0];
            return sock.sendMessage(from, { 
                text: `🔒 ${styleText("Llegas tarde.")}\nYa pertenece a @${currentOwnerId}`, 
                mentions: [personaje.owner] 
            }, { quoted: msg });
        }

        // 7. ASIGNAR DUEÑO Y GUARDAR
        personajes[index].owner = sender;
        personajes[index].fechaClaim = new Date().toISOString();

        fs.writeFileSync(dbPath, JSON.stringify(personajes, null, 2));

        // Actualizar cooldown (solo si no es mod, o déjalo así para que se registre el tiempo)
        global.db.timers[sender].claim = Date.now();
        saveDatabase('timers');

        await sock.sendMessage(from, { 
            text: `🎉 *${styleText("ADQUISICIÓN EXITOSA")}*\n\nHas reclamado a: *${personaje.nombre}*\nValor: ${personaje.valor || 0}\n\n_Ahora eres dueño de un dibujo digital. Gran logro para tu currículum._`
        }, { quoted: msg });
    }
};