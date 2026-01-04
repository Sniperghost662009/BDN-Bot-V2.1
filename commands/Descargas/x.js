const axios = require('axios');

module.exports = {
    name: 'X',
    alias: ['tw', 'x', 'twt'],
    category: 'Descargas',
    desc: 'Descarga multimedia de Twitter/X (usando vxtwitter).',

    run: async (sock, msg, { args, styleText, from }) => {
        const url = args[0];
        // Regex que soporta http/s, www, x.com y twitter.com
        const regexTw = /^(https?:\/\/)?(www\.)?(twitter\.com|x\.com)\/.+/i;

        if (!url || !regexTw.test(url)) {
            return sock.sendMessage(from, { text: `⚠️ ${styleText("Enlace inválido.")}\nDame un link de X o Twitter.` }, { quoted: msg });
        }

        await sock.sendMessage(from, { react: { text: "🐦", key: msg.key } });

        try {
            // Transformamos la URL a la API de vxtwitter (hack directo y eficiente)
            // Reemplazamos tanto x.com como twitter.com por api.vxtwitter.com
            let apiUrl = url.replace(/(twitter\.com|x\.com)/, 'api.vxtwitter.com');

            console.log(`\x1b[36m[TWITTER] Consultando: ${apiUrl}\x1b[0m`);

            const { data } = await axios.get(apiUrl).catch(e => {
                throw new Error("El tweet no existe o es privado.");
            });

            // Validación de contenido
            if (!data || !data.media_extended || data.media_extended.length === 0) {
                return sock.sendMessage(from, { text: styleText('❌ Este tweet es puro texto (o puro aburrimiento). No hay multimedia.') }, { quoted: msg });
            }

            // Construcción del Caption Estilizado
            const caption = `🐦 *X (Twitter)*\n\n` +
                            `👤 ${styleText("Autor:")} ${data.user_name} (@${data.user_screen_name})\n` +
                            `❤️ ${styleText("Likes:")} ${data.likes} | 🔁 ${styleText("RTs:")} ${data.retweets}\n\n` +
                            `📝 ${data.text}\n\n` +
                            `_Descargado por BDN Bot_`;

            const mediaList = data.media_extended;

            // Iteramos para enviar (Manejando múltiples imágenes/videos)
            for (let i = 0; i < mediaList.length; i++) {
                const item = mediaList[i];
                const isFirst = i === 0; // Solo ponemos el texto en el primer archivo para no hacer spam

                if (item.type === 'image') {
                    await sock.sendMessage(from, { 
                        image: { url: item.url }, 
                        caption: isFirst ? caption : '' 
                    }, { quoted: msg });
                } 
                else if (item.type === 'video' || item.type === 'gif') {
                    await sock.sendMessage(from, { 
                        video: { url: item.url }, 
                        caption: isFirst ? caption : '',
                        mimetype: 'video/mp4' // Importante para que Android lo reproduzca bien
                    }, { quoted: msg });
                }
            }

            await sock.sendMessage(from, { react: { text: "✅", key: msg.key } });

        } catch (e) {
            console.error("[TWITTER ERROR]:", e.message);
            await sock.sendMessage(from, { text: styleText(`❌ Error: ${e.message}`) }, { quoted: msg });
        }
    }
};