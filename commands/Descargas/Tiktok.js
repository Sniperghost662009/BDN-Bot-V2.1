const axios = require('axios');

module.exports = {
    name: 'tiktok',
    alias: ['tt', 'tik'],
    category: 'Descargas',
    desc: 'Descarga videos de TikTok sin marca de agua (TikWM).',

    run: async (sock, msg, { args, styleText }) => {
        const textoCompleto = args.join(" ");
        // Regex mejorado para capturar enlaces cortos (vm.tiktok) y largos
        const regexTiktok = /(https?:\/\/(?:www\.|v[mt]\.|t\.)?tiktok\.com\/[^\s?]+)/g;
        const match = textoCompleto.match(regexTiktok);

        if (!match) {
            return sock.sendMessage(msg.key.remoteJid, { text: `⚠️ ${styleText("Enlace inválido.")}\nEnvía el link de un video de TikTok.` }, { quoted: msg });
        }

        const urlLimpia = match[0];
        console.log(`\x1b[36m[TIKTOK] Procesando: ${urlLimpia}\x1b[0m`);
        
        await sock.sendMessage(msg.key.remoteJid, { react: { text: "🎵", key: msg.key } });

        try {
            // 1. Configuración de la petición (Headers originales para evitar bloqueos)
            const params = new URLSearchParams();
            params.append('url', urlLimpia);
            params.append('count', 12);
            params.append('cursor', 0);
            params.append('web', 1);
            params.append('hd', 1);

            console.log(`\x1b[33m[DEBUG] Consultando TikWM...\x1b[0m`);

            const response = await axios.post('https://www.tikwm.com/api/', params, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36',
                    'Accept': 'application/json, text/javascript, */*; q=0.01',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                timeout: 15000 // 15s Timeout por seguridad
            });

            const resData = response.data;

            if (resData.code !== 0) {
                console.log(`\x1b[31m[TIKTOK ERROR] Code: ${resData.code} - Msg: ${resData.msg}\x1b[0m`);
                throw new Error(resData.msg || "El servidor rechazó el enlace.");
            }

            const data = resData.data;
            
            // Prioridad: HD Play > Play normal
            let videoUrl = data.hdplay || data.play;
            const titulo = data.title;
            const autor = data.author.nickname;
            const avatar = data.author.avatar;

            if (!videoUrl) {
                // Pequeño chequeo por si es un slide de fotos (TikWM devuelve 'images')
                if (data.images && data.images.length > 0) {
                    return sock.sendMessage(msg.key.remoteJid, { text: styleText('⚠️ Es una galería de fotos. Esta versión solo soporta videos por ahora.') }, { quoted: msg });
                }
                throw new Error("No se encontró el archivo de video.");
            }

            // Corrección de URL relativa si es necesario
            if (videoUrl && !videoUrl.startsWith('http')) {
                videoUrl = `https://www.tikwm.com${videoUrl}`;
            }

            console.log(`\x1b[32m[TIKTOK] Video encontrado. Descargando buffer...\x1b[0m`);

            // 2. Descargar el archivo a memoria (Buffer)
            // Esto es vital para TikTok, enviar el link directo suele fallar.
            const bufferVideo = await axios.get(videoUrl, { responseType: 'arraybuffer' });

            // 3. Envío
            await sock.sendMessage(msg.key.remoteJid, { 
                video: bufferVideo.data, 
                caption: `📦 *TIKTOK DOWNLOAD*\n👤 ${styleText(autor)}\n📝 ${titulo || 'Sin descripción'}`,
                mimetype: 'video/mp4'
            }, { quoted: msg });

            console.log(`\x1b[32m[TIKTOK] Enviado con éxito.\x1b[0m`);

        } catch (e) {
            console.error(`\x1b[31m[TIKTOK ERROR]: ${e.message}\x1b[0m`);
            await sock.sendMessage(msg.key.remoteJid, { text: styleText(`❌ Error: ${e.message}`) }, { quoted: msg });
        }
    }
};