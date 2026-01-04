const { saveDatabase } = require('../../lib/database');

module.exports = {
    name: 'setwm',
    alias: ['wm', 'take',],
    category: 'Herramientas',
    desc: 'Personaliza tu marca de agua en los stickers.',

    run: async (sock, msg, { args, styleText, sender }) => {
        const text = args.join(" ");
        const [packname, author] = text.split('|');

        if (!packname || !author) {
            return sock.sendMessage(msg.key.remoteJid, { 
                text: `⚠️ ${styleText("Formato incorrecto.")}\nUso: #setwm Tu Paquete | Tu Nombre\n\nEjemplo:\n#setwm Propiedad de | El Caos` 
            }, { quoted: msg });
        }

        // Inicializamos la DB del usuario si no existe
        if (!global.db.users) global.db.users = {};
        if (!global.db.users[sender]) global.db.users[sender] = {};

        // Guardamos los datos
        global.db.users[sender].packname = packname.trim();
        global.db.users[sender].author = author.trim();

        saveDatabase('users'); // Guardamos en disco

        await sock.sendMessage(msg.key.remoteJid, { 
            text: `✅ ${styleText("Marca de agua actualizada.")}\n\n📦 Pack: ${packname.trim()}\n👤 Autor: ${author.trim()}\n\n_Ahora crea un sticker para ver el cambio._` 
        }, { quoted: msg });
    }
};