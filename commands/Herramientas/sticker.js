const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const crypto = require('crypto');

// --- AQUÍ ESTÁ LA CLAVE: IMPORTAMOS LA NUEVA FUNCIÓN ---
const { addExif } = require('../../lib/utils'); 

module.exports = {
    name: 'sticker',
    alias: ['s', 'stiker', 'pegatina'],
    category: 'Herramientas',
    desc: 'Crea stickers con tu marca de agua personalizada.',

    run: async (sock, msg, { args, styleText, from, sender }) => {
        // --- 0. PREPARAR CARPETA ---
        const tempDir = path.join(process.cwd(), 'temp');
        if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

        try {
            // --- 1. OBTENER MULTIMEDIA ---
            const obtenerContenidoMedia = (content) => {
                if (!content) return null;
                if (content.imageMessage) return { type: 'image', msg: content.imageMessage };
                if (content.videoMessage) return { type: 'video', msg: content.videoMessage };
                if (content.stickerMessage) return { type: 'image', msg: content.stickerMessage };
                if (content.viewOnceMessage?.message) return obtenerContenidoMedia(content.viewOnceMessage.message);
                if (content.viewOnceMessageV2?.message) return obtenerContenidoMedia(content.viewOnceMessageV2.message);
                if (content.extendedTextMessage?.contextInfo?.quotedMessage) return obtenerContenidoMedia(content.extendedTextMessage.contextInfo.quotedMessage);
                return null;
            };

            const mediaData = obtenerContenidoMedia(msg.message);

            if (!mediaData) {
                return sock.sendMessage(from, { text: styleText('🚩 Responde a una imagen o video.') }, { quoted: msg });
            }

            if (mediaData.type === 'video' && mediaData.msg.seconds > 10) {
                return sock.sendMessage(from, { text: styleText('⚠️ Video muy largo (Máx 10s).') }, { quoted: msg });
            }

            await sock.sendMessage(from, { react: { text: "⚙️", key: msg.key } });

            // --- 2. DESCARGA ---
            const stream = await downloadContentFromMessage(mediaData.msg, mediaData.type);
            let buffer = Buffer.from([]);
            for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

            const randomId = crypto.randomBytes(5).toString('hex');
            const ext = mediaData.type === 'video' ? 'mp4' : 'jpg';
            const inputFile = path.join(tempDir, `${randomId}.${ext}`);
            const outputFile = path.join(tempDir, `${randomId}.webp`);

            fs.writeFileSync(inputFile, buffer);

            // --- 3. CONVERSIÓN FFMPEG ---
            // Escala a 512x512, mantiene proporción, rellena con transparencia y quita audio
            const ffmpegCommand = `ffmpeg -i "${inputFile}" -vcodec libwebp -filter:v "scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000" -loop 0 -ss 00:00:00 -t 00:00:10 -preset default -an -vsync 0 -s 512x512 "${outputFile}"`;

            exec(ffmpegCommand, async (error) => {
                // Borramos el input inmediatamente
                if (fs.existsSync(inputFile)) fs.unlinkSync(inputFile);

                if (error) {
                    console.error("[FFMPEG ERROR]:", error);
                    return sock.sendMessage(from, { text: '💥 Error al convertir.' }, { quoted: msg });
                }

                if (fs.existsSync(outputFile)) {
                    // --- 4. AÑADIR METADATA (Exif) ---
                    let stickerBuffer = fs.readFileSync(outputFile);

                    // A) Buscamos si el usuario tiene datos personalizados en la DB
                    // Si no tiene, usa los valores globales del config.js
                    // Nota: global.db.users puede ser undefined si nadie ha usado comandos, así que usamos ?.
                    let userPack = global.db.users?.[sender]?.packname || global.packname || 'BDN Bot';
                    let userAuthor = global.db.users?.[sender]?.author || global.author || 'El Caos';

                    // B) Intentamos inyectar la metadata
                    try {
                        console.log(`[STICKER] Firmando como: ${userPack} | ${userAuthor}`);
                        stickerBuffer = await addExif(stickerBuffer, userPack, userAuthor);
                    } catch (e) {
                        console.error("Error inyectando Exif:", e);
                        // Si falla la firma, no importa, enviamos el sticker sin firmar
                    }

                    // --- 5. ENVIAR ---
                    await sock.sendMessage(from, { sticker: stickerBuffer }, { quoted: msg });
                    await sock.sendMessage(from, { react: { text: "✅", key: msg.key } });

                    // Limpieza final
                    if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
                }
            });

        } catch (e) {
            console.error("[STICKER ERROR]:", e);
            await sock.sendMessage(from, { text: `❌ Error: ${e.message}` }, { quoted: msg });
        }
    }
};