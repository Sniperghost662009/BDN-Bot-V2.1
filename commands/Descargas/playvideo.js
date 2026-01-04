const yts = require('yt-search');
const axios = require('axios');

module.exports = {
    name: 'playvideo',
    alias: ['video', 'mp4', 'ytv'],
    category: 'Descargas',
    desc: 'Descarga video con MUCHA paciencia.',

    run: async (sock, msg, { args, styleText }) => {
        const text = args.join(" ");
        if (!text) return sock.sendMessage(msg.key.remoteJid, { text: `⚠️ ${styleText("Falta el nombre.")}` }, { quoted: msg });

        console.log(`\x1b[36m[VIDEO] Buscando: ${text}\x1b[0m`);
        await sock.sendMessage(msg.key.remoteJid, { react: { text: "🔍", key: msg.key } });
        
        try {
            const search = await yts(text);
            const video = search.videos[0];

            if (!video) return sock.sendMessage(msg.key.remoteJid, { text: styleText('❌ No encontrado.') }, { quoted: msg });

            let infoText = `╭─── ${styleText("VIDEO PLAYER")} ───\n`;
            infoText += `│ 🎥 ${styleText("Título:")} ${video.title}\n`;
            infoText += `│ ⏱️ ${styleText("Duración:")} ${video.timestamp}\n`;
            infoText += `╰─────────────────────\n`;
            infoText += `_⏳ Procesando video (Esto puede tardar hasta 1 min)..._`;

            await sock.sendMessage(msg.key.remoteJid, { 
                image: { url: video.thumbnail }, 
                caption: infoText 
            }, { quoted: msg });

            const apis = [
                {
                    name: "Hasumi", 
                    url: `https://api-hasumi.vercel.app/api/ytmp3?url=${video.url}`,
                    extract: (data) => data.url || data.download?.url || data.result // Extracción flexible
                },
                {
                    name: "DavidCyril (MP4)",
                    url: `https://api.davidcyriltech.my.id/download/ytmp4?url=${video.url}`,
                    extract: (data) => data.result?.download_url
                },
                {
                    name: "Starlight (MP4)",
                    url: `https://apis-starlights-team.koyeb.app/starlight/youtube-mp4?url=${video.url}`,
                    extract: (data) => data.url || data.result
                }
            ];

            let downloadUrl = null;

            for (const api of apis) {
                try {
                    console.log(`\x1b[33m[DEBUG] Video - ${api.name}... (Esperando 60s)\x1b[0m`);
                    // TIMEOUT AUMENTADO A 60000ms (1 Minuto)
                    const { data } = await axios.get(api.url, { timeout: 60000 });
                    
                    const link = api.extract(data);
                    if (link && typeof link === 'string' && link.startsWith('http')) {
                        downloadUrl = link;
                        console.log(`\x1b[32m[DEBUG] ✅ ¡${api.name} funcionó!\x1b[0m`);
                        break; 
                    }
                } catch (e) {
                    console.log(`\x1b[31m[DEBUG] ❌ ${api.name} falló/timeout.\x1b[0m`);
                }
            }

            if (!downloadUrl) {
                return sock.sendMessage(msg.key.remoteJid, { text: styleText('❌ Se agotó el tiempo. Las APIs están saturadas.') }, { quoted: msg });
            }

            await sock.sendMessage(msg.key.remoteJid, { react: { text: "⬆️", key: msg.key } });

            await sock.sendMessage(msg.key.remoteJid, { 
                video: { url: downloadUrl }, 
                caption: `🎥 *${video.title}*`,
                mimetype: 'video/mp4'
            }, { quoted: msg });

        } catch (e) {
            console.error(e);
            await sock.sendMessage(msg.key.remoteJid, { text: styleText(`❌ Error: ${e.message}`) }, { quoted: msg });
        }
    }
};