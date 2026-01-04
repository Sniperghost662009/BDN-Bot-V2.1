const { saveDatabase } = require('../../lib/database');

module.exports = {
    name: 'delmod',
    alias: ['demote', 'quitar'],
    category: 'owner',
    desc: 'Quita el poder de moderador.',

    run: async (sock, msg, { args, esCreador, styleText, from }) => {
        if (!esCreador) return sock.sendMessage(from, { text: styleText('❌ Solo el Owner puede despedir gente.') }, { quoted: msg });

        const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid || [];
        const target = mentioned[0] ? mentioned[0] : (args[0] ? args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net' : null);

        if (!target) return sock.sendMessage(from, { text: `⚠️ ${styleText("Menciona a quien vas a despedir.")}` }, { quoted: msg });

        if (!global.db.mods || !global.db.mods.includes(target)) {
            return sock.sendMessage(from, { text: styleText('⚠️ Ese usuario NO es Moderador.') }, { quoted: msg });
        }

        // Filtramos el array para quitar al usuario
        global.db.mods = global.db.mods.filter(m => m !== target);
        saveDatabase('mods');

        await sock.sendMessage(from, { text: `🚮 *MODERADOR ELIMINADO*\n\n👤 @${target.split('@')[0]} vuelve a ser un mortal.`, mentions: [target] }, { quoted: msg });
    }
};