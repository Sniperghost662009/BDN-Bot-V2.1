const fs = require('fs');
const path = require('path');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

module.exports = {
    name: 'addchar',
    alias: ['newchar', 'guardar'],
    category: 'Mod',
    desc: 'Agrega un nuevo personaje a la colección (Solo creador).',

    run: async (sock, msg, { args, esCreador, styleText, from }) => {
        if (!esCreador) return sock.sendMessage(from, { text: styleText('❌ Sin permisos. No eres Dios.') }, { quoted: msg });

        const textoCompleto = args.join(" ");
        const [nombreRaw, valorRaw] = textoCompleto.split('|');

        if (!nombreRaw || !valorRaw) {
            return sock.sendMessage(from, { text: `⚠️ ${styleText('Uso incorrecto.')}\nResponde a una imagen con:\n#addchar Nombre | Valor` }, { quoted: msg });
        }

        const nombre = nombreRaw.trim();
        const valor = parseInt(valorRaw.replace(/[^0-9]/g, ''));

        if (isNaN(valor)) return sock.sendMessage(from, { text: styleText('🔢 El valor debe ser un número.') }, { quoted: msg });

        // Detección de imagen (Directa o Citada)
        let messageToDownload = null;
        if (msg.message.imageMessage) {
            messageToDownload = msg;
        } else if (msg.message.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage) {
            const context = msg.message.extendedTextMessage.contextInfo;
            messageToDownload = {
                key: {
                    remoteJid: from,
                    id: context.stanzaId,
                    participant: context.participant
                },
                message: context.quotedMessage
            };
        }

        if (!messageToDownload) {
            return sock.sendMessage(from, { text: styleText('❌ Necesito una imagen. Responde a una FOTO.') }, { quoted: msg });
        }

        try {
            // Descargar
            const buffer = await downloadMediaMessage(
                messageToDownload,
                'buffer',
                { },
                { logger: console }
            );

            const safeName = nombre.trim().replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
            const filesDir = path.join(process.cwd(), 'files');
            if (!fs.existsSync(filesDir)) fs.mkdirSync(filesDir);

            const rutaFinal = path.join(filesDir, `${safeName}.jpg`);
            fs.writeFileSync(rutaFinal, buffer);

            // Guardar en JSON
            const dbPath = path.join(process.cwd(), 'personajes.json');
            let personajes = [];
            if (fs.existsSync(dbPath)) personajes = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));

            const index = personajes.findIndex(p => p.nombre.toLowerCase() === nombre.toLowerCase());
            
            const nuevoDatos = {
                nombre: nombre,
                valor: valor,
                owner: index !== -1 ? personajes[index].owner : null,
                creado: new Date().toISOString()
            };

            if (index !== -1) {
                personajes[index] = nuevoDatos;
            } else {
                personajes.push(nuevoDatos);
            }

            fs.writeFileSync(dbPath, JSON.stringify(personajes, null, 2));

            await sock.sendMessage(from, { 
                text: `✅ *${styleText("PERSONAJE GUARDADO")}*\n\n📝 ${styleText("Nombre:")} ${nombre}\n💰 ${styleText("Valor:")} ${valor}\n📁 ${styleText("Archivo:")} ${safeName}.jpg` 
            }, { quoted: msg });

        } catch (e) {
            console.error("[ADDCHAR ERROR]:", e);
            await sock.sendMessage(from, { text: styleText(`❌ Fallo crítico: ${e.message}`) }, { quoted: msg });
        }
    }
};