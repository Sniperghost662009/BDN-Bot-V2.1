const yts = require('yt-search');
const axios = require('axios');

module.exports = {
    name: 'ytmp3',
    alias: ['ytenlace', 'audioenlace', 'mp3'],
    category: 'Descargas',
    desc: 'Descarga audio directo desde un link de YouTube.',

    run: async (sock, msg, { args, styleText, from }) => {
        const url = args[0];
        
        // Regex para validar que sea YouTube
        const ytRegex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
        const match = url ? url.match(ytRegex) : null;

        if (!match) {
            return sock.sendMessage(from, { text: `⚠️ ${styleText("Enlace inválido.")}\nDame una URL de YouTube real.` }, { quoted: msg });
        }

        const videoId = match[1];
        await sock.sendMessage(from, { react: { text: "🔗", key: msg.key } });

        try {
            // 1. OBTENER METADATA
            const videoInfo = await yts({ videoId: videoId });
            
            if (!videoInfo) {
                return sock.sendMessage(from, { text: styleText('❌ El video existe, pero no pude leer sus datos.') }, { quoted: msg });
            }

            // 2. MOSTRAR FICHA
            let infoText = `╭─── ${styleText("YT MP3")} ───\n`;
            infoText += `│ 💿 ${styleText("Título:")} ${videoInfo.title}\n`;
            infoText += `│ ⏱️ ${styleText("Duración:")} ${videoInfo.timestamp}\n`;
            infoText += `╰─────────────────────\n`;
            infoText += `_Extrayendo audio (Hasumi API)..._`;

            await sock.sendMessage(from, { 
                image: { url: videoInfo.thumbnail }, 
                caption: infoText 
            }, { quoted: msg });

            // 3. APIS (CORREGIDO: Usamos 'url' en lugar de 'video.url')
            const apis = [
                {
                    name: "Hasumi", 
                    url: `https://api-hasumi.vercel.app/api/ytmp3?url=${url}`,
                    extract: (data) => data.url || data.download?.url || data.result
                },
                {
                    name: "DavidCyril",
                    url: `https://api.davidcyriltech.my.id/download/ytmp3?url=${url}`,
                    extract: (data) => data.result?.download_url
                },
                {
                    name: "Starlight",
                    url: `https://apis-starlights-team.koyeb.app/starlight/youtube-mp3?url=${url}`,
                    extract: (data) => data.url || data.result
                },
                {
                    name: "Vreden (Backup)",
                    url: `https://api.vreden.web.id/api/ytmp3?url=${url}`,
                    extract: (data) => data.data?.url
                }
            ];

            let downloadUrl = null;

            // 4. ROTACIÓN DE APIS
            for (const api of apis) {
                try {
                    console.log(`\x1b[33m[DEBUG] Link Audio - Intentando: ${api.name}...\x1b[0m`);
                    const { data } = await axios.get(api.url, { timeout: 30000 }); // 30s Timeout
                    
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
                return sock.sendMessage(from, { text: styleText('❌ Todas las APIs fallaron. Tu suerte se acabó.') }, { quoted: msg });
            }

            // 5. ENVÍO
            await sock.sendMessage(from, { react: { text: "🎧", key: msg.key } });

            await sock.sendMessage(from, { 
                audio: { url: downloadUrl }, 
                mimetype: 'audio/mpeg', 
                ptt: false,
                contextInfo: {
                    externalAdReply: {
                        title: videoInfo.title,
                        body: "BDN Music System",
                        thumbnailUrl: videoInfo.thumbnail,
                        sourceUrl: url,
                        mediaType: 1,
                        renderLargerThumbnail: true
                    }
                }
            }, { quoted: msg });

        } catch (e) {
            console.error("[YTMP3 ERROR]:", e.message);
            await sock.sendMessage(from, { text: styleText(`❌ Error crítico: ${e.message}`) }, { quoted: msg });
        }
    }
};