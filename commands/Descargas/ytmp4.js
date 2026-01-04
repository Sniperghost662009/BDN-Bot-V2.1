const yts = require('yt-search');
const axios = require('axios');

module.exports = {
    name: 'ytmp4',
    alias: ['videoenlace', 'mp4enlace'],
    category: 'Descargas',
    desc: 'Descarga video directo desde un link de YouTube.',

    run: async (sock, msg, { args, styleText, from }) => {
        const url = args[0];
        const ytRegex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
        const match = url ? url.match(ytRegex) : null;

        if (!match) {
            return sock.sendMessage(from, { text: `⚠️ ${styleText("Enlace inválido.")}\nNecesito un link de YouTube.` }, { quoted: msg });
        }

        const videoId = match[1];
        await sock.sendMessage(from, { react: { text: "📽️", key: msg.key } });

        try {
            // 1. METADATA
            const videoInfo = await yts({ videoId: videoId });
            
            if (!videoInfo) {
                return sock.sendMessage(from, { text: styleText('❌ No pude leer la información del video.') }, { quoted: msg });
            }

            // 2. FICHA TÉCNICA
            let infoText = `╭─── ${styleText("YT VIDEO")} ───\n`;
            infoText += `│ 🎥 ${styleText("Título:")} ${videoInfo.title}\n`;
            infoText += `│ ⏱️ ${styleText("Duración:")} ${videoInfo.timestamp}\n`;
            infoText += `╰─────────────────────\n`;
            infoText += `_Procesando video (Paciencia, tarda)..._`;

            await sock.sendMessage(from, { 
                image: { url: videoInfo.thumbnail }, 
                caption: infoText 
            }, { quoted: msg });

            // 3. APIS (Endpoints MP4)
            const apis = [
                {
                    name: "Hasumi", 
                    // CORRECCIÓN AQUÍ: Cambiado video.url por url y ytmp3 por ytmp4
                    url: `https://api-hasumi.vercel.app/api/ytmp4?url=${url}`,
                    extract: (data) => data.url || data.download?.url || data.result 
                },
                {
                    name: "DavidCyril (MP4)",
                    url: `https://api.davidcyriltech.my.id/download/ytmp4?url=${url}`,
                    extract: (data) => data.result?.download_url
                },
                {
                    name: "Starlight (MP4)",
                    url: `https://apis-starlights-team.koyeb.app/starlight/youtube-mp4?url=${url}`,
                    extract: (data) => data.url || data.result
                }
            ];

            let downloadUrl = null;

            // 4. ROTACIÓN
            for (const api of apis) {
                try {
                    console.log(`\x1b[33m[DEBUG] Video Link - Intentando: ${api.name}...\x1b[0m`);
                    // 60 Segundos de timeout para video
                    const { data } = await axios.get(api.url, { timeout: 60000 }); 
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
                return sock.sendMessage(from, { text: styleText('❌ Servidores saturados. Intenta solo audio (#ytmp3).') }, { quoted: msg });
            }

            // 5. ENVÍO
            await sock.sendMessage(from, { react: { text: "⬆️", key: msg.key } });

            await sock.sendMessage(from, { 
                video: { url: downloadUrl }, 
                caption: `🎥 *${videoInfo.title}*`,
                mimetype: 'video/mp4'
            }, { quoted: msg });

        } catch (e) {
            console.error("[YTMP4 ERROR]:", e.message);
            await sock.sendMessage(from, { text: styleText(`❌ Error crítico: ${e.message}`) }, { quoted: msg });
        }
    }
};