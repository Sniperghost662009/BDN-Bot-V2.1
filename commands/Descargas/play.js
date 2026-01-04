const yts = require('yt-search');
const axios = require('axios');

module.exports = {
    name: 'play',
    alias: ['buscaraudio', 'musica', 'yt'],
    category: 'Descargas',
    desc: 'Buscador y descargador de música optimizado.',

    run: async (sock, msg, { args, styleText }) => {
        const text = args.join(" ");
        if (!text) return sock.sendMessage(msg.key.remoteJid, { text: `⚠️ ${styleText("Ingresa el nombre de la canción.")}` }, { quoted: msg });

        // 1. BÚSQUEDA DE VIDEO
        console.log(`\x1b[36m[PLAY] Buscando: ${text}\x1b[0m`);
        await sock.sendMessage(msg.key.remoteJid, { react: { text: "🔍", key: msg.key } });
        
        try {
            const search = await yts(text);
            const video = search.videos[0];

            if (!video) {
                return sock.sendMessage(msg.key.remoteJid, { text: styleText('❌ No se encontraron resultados.') }, { quoted: msg });
            }

            console.log(`\x1b[32m[PLAY] Encontrado: ${video.title}\x1b[0m`);

            // 2. MOSTRAR INFO
            let infoText = `╭─── ${styleText("REPRODUCTOR")} ───\n`;
            infoText += `│ 💿 ${styleText("Título:")} ${video.title}\n`;
            infoText += `│ ⏱️ ${styleText("Duración:")} ${video.timestamp}\n`;
            infoText += `│ 👤 ${styleText("Autor:")} ${video.author.name}\n`;
            infoText += `╰─────────────────────\n\n`;
            infoText += `_Procesando audio..._`;

            await sock.sendMessage(msg.key.remoteJid, { 
                image: { url: video.thumbnail }, 
                caption: infoText 
            }, { quoted: msg });

            // 3. ARRAY DE APIS (Lógica importada de tu código)
            const apis = [
                {
                    name: "Hasumi", 
                    url: `https://api-hasumi.vercel.app/api/ytmp3?url=${video.url}`,
                    extract: (data) => data.url || data.download?.url || data.result // Extracción flexible
                },
                {
                    name: "DavidCyril",
                    url: `https://api.davidcyriltech.my.id/download/ytmp3?url=${video.url}`,
                    extract: (data) => data.result?.download_url
                },
                {
                    name: "Vreden",
                    url: `https://api.vreden.web.id/api/ytmp3?url=${video.url}`,
                    extract: (data) => data.data?.url
                },
                {
                    name: "Ryzen",
                    url: `https://api.ryzendesu.vip/api/downloader/ytmp3?url=${video.url}`,
                    extract: (data) => data.url
                }
            ];

            let downloadUrl = null;

            // 4. ITERACIÓN DE APIS
            for (const api of apis) {
                try {
                    console.log(`\x1b[33m[DEBUG] Intentando con: ${api.name}...\x1b[0m`);
                    const { data } = await axios.get(api.url, { timeout: 10000 });
                    
                    const link = api.extract(data);

                    if (link && typeof link === 'string' && link.startsWith('http')) {
                        downloadUrl = link;
                        console.log(`\x1b[32m[DEBUG] ✅ ¡${api.name} funcionó!\x1b[0m`);
                        break; 
                    }
                } catch (e) {
                    console.log(`\x1b[31m[DEBUG] ❌ ${api.name} falló.\x1b[0m`);
                }
            }

            if (!downloadUrl) {
                return sock.sendMessage(msg.key.remoteJid, { text: styleText('❌ No se pudo procesar el audio en ningún servidor.') }, { quoted: msg });
            }

            // 5. ENVÍO
            await sock.sendMessage(msg.key.remoteJid, { react: { text: "🎧", key: msg.key } });

            await sock.sendMessage(msg.key.remoteJid, { 
                audio: { url: downloadUrl }, 
                mimetype: 'audio/mpeg', 
                ptt: false, // Cambiar a true si quieres nota de voz
                contextInfo: {
                    externalAdReply: {
                        title: video.title,
                        body: "BDN Music",
                        thumbnailUrl: video.thumbnail,
                        sourceUrl: video.url,
                        mediaType: 1,
                        renderLargerThumbnail: true
                    }
                }
            }, { quoted: msg });

        } catch (e) {
            console.error("[PLAY ERROR]:", e.message);
            await sock.sendMessage(msg.key.remoteJid, { text: styleText(`❌ Error interno: ${e.message}`) }, { quoted: msg });
        }
    }
};