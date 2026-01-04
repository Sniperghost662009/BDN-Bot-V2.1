const { saveDatabase } = require('../../lib/database');

module.exports = {
    name: 'addmod',
    alias: ['moderador', 'newmod'],
    category: 'owner',
    desc: 'Otorga poder de moderador a un usuario.',

    run: async (sock, msg, { args, esCreador, styleText, sender, from }) => {
        if (!esCreador) return sock.sendMessage(from, { text: styleText('❌ Solo el Owner puede nombrar moderadores.') }, { quoted: msg });

        // Detectar usuario (mención o tag)
        const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid || [];
        const target = mentioned[0] ? mentioned[0] : (args[0] ? args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net' : null);

        if (!target) return sock.sendMessage(from, { text: `⚠️ ${styleText("Menciona a alguien.")}\nEjemplo: #addmod @usuario` }, { quoted: msg });

        if (!global.db.mods) global.db.mods = [];

        if (global.db.mods.includes(target)) {
            return sock.sendMessage(from, { text: styleText('⚠️ Ese usuario ya es Moderador.') }, { quoted: msg });
        }

        global.db.mods.push(target);
        saveDatabase('mods');

        await sock.sendMessage(from, { text: `✅ *NUEVO MODERADOR*\n\n👤 @${target.split('@')[0]} ahora tiene inmunidad y permisos.`, mentions: [target] }, { quoted: msg });
    }
};