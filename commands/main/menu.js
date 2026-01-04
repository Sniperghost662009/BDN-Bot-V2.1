const fs = require('fs');
const path = require('path');

module.exports = {
    name: 'menu',
    alias: ['help', 'ayuda', 'comandos'],
    category: 'main',
    desc: 'Muestra la lista de formas en las que puedo perder el tiempo contigo, ahora con imágenes.',

    run: async (sock, msg, { pushName, styleText, prefix = '#' }) => {
        // 1. Obtener todos los comandos y organizarlos
        const commands = Array.from(global.commands.values());
        const categories = {};

        commands.forEach(cmd => {
            const cat = cmd.category ? cmd.category.toLowerCase() : 'otros';
            if (!categories[cat]) categories[cat] = [];
            // Evitamos duplicados
            const exists = categories[cat].find(c => c.name === cmd.name);
            if (!exists) categories[cat].push(cmd);
        });

        // 2. Calcular Uptime
        const uptime = process.uptime();
        const horas = Math.floor(uptime / 3600);
        const minutos = Math.floor((uptime % 3600) / 60);
        const segundos = Math.floor(uptime % 60);

        // 3. Construir la Cabecera Estética
        let text = `╭─── ${styleText("SYSTEM STATUS")} ───\n`;
        text += `│ 👤 ${styleText("Usuario:")} ${pushName}\n`;
        text += `│ 🕒 ${styleText("Activo:")} ${horas}h ${minutos}m ${segundos}s\n`;
        text += `│ 🤖 ${styleText("Bot:")} BDN Bot v2\n`;
        text += `╰─────────────────────\n\n`;
        
        text += `_${styleText("Una imagen dice más que mil palabras, pero aquí tienes las palabras de todos modos:")}_\n\n`;

        // 4. Loop de Categorías
        const sortedCategories = Object.keys(categories).sort();
        
        for (const cat of sortedCategories) {
            text += `╭── [ *${styleText(cat.toUpperCase())}* ] ──\n`;
            categories[cat].forEach(cmd => {
                text += `│ ▫️ ${prefix}${styleText(cmd.name)}\n`;
            });
            text += `╰─────────────────────\n\n`;
        }

        text += `> ${styleText("Si la imagen no carga, es culpa de tu internet de pobreza.")}`;

        // 5. Enviar el testamento CON IMAGEN LOCAL
        // Buscamos la imagen en la raíz del proyecto
        const imagePath = path.join(process.cwd(), 'menu.jpeg');

        if (fs.existsSync(imagePath)) {
            // Si la imagen existe, la leemos y la enviamos como caption
            await sock.sendMessage(msg.key.remoteJid, { 
                image: fs.readFileSync(imagePath),
                caption: text
            }, { quoted: msg });
        } else {
            // Si olvidaste poner la imagen, enviamos solo texto para no quedar mal
            console.warn('[WARN] No encontré menu.jpeg. Enviando menú de texto plano.');
            await sock.sendMessage(msg.key.remoteJid, { 
                text: text
            }, { quoted: msg });
        }
    }
};