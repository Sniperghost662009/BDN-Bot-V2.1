const { saveDatabase } = require('../../lib/database');
const { formatTime, formatMoney } = require('../../lib/utils');

module.exports = {
    name: 'rob',
    alias: ['robar', 'crimen'],
    category: 'economy',
    desc: 'Redistribución de riqueza no solicitada (con inmunidad diplomática).',

    run: async (sock, msg, { sender, args, esMod, styleText }) => {
        // 1. Validar Víctima
        const contextInfo = msg.message.extendedTextMessage?.contextInfo;
        const mentioned = contextInfo?.mentionedJid || [];
        let victim = mentioned[0] ? mentioned[0] : (contextInfo?.participant ? contextInfo.participant : null);

        if (!victim) {
            return sock.sendMessage(msg.key.remoteJid, { text: styleText('¿A quién vas a robar? Etiqueta a alguien, no seas inútil.') }, { quoted: msg });
        }

        if (victim === sender) {
            return sock.sendMessage(msg.key.remoteJid, { text: styleText('Robarte a ti mismo solo demuestra tu nivel de desesperación.') }, { quoted: msg });
        }

        // 2. Inicializar Datos
        if (!global.db.economy[sender]) global.db.economy[sender] = { balance: 0 };
        if (!global.db.timers[sender]) global.db.timers[sender] = {};
        if (!global.db.economy[victim]) global.db.economy[victim] = { balance: 0 };

        // 3. Comprobar Cooldown (Saltado si esMod es verdadero)
        const cooldown = 2 * 60 * 60 * 1000; // 2 Horas
        const lastRob = global.db.timers[sender].rob || 0;
        const timeLeft = cooldown - (Date.now() - lastRob);

        // --- LOS MODS Y EL OWNER NO TIENEN COOLDOWN ---
        if (!esMod && timeLeft > 0) {
            return sock.sendMessage(msg.key.remoteJid, { 
                text: `🚓 ${styleText(`La policía te busca. Escóndete por:`)} *${formatTime(timeLeft / 1000)}*` 
            }, { quoted: msg });
        }

        // 4. Lógica de Robo
        const userBalance = global.db.economy[sender].balance;
        const victimBalance = global.db.economy[victim].balance;

        // Protección para los extremadamente pobres (a menos que seas mod, quizás?)
        if (victimBalance < 500) {
            return sock.sendMessage(msg.key.remoteJid, { text: styleText('Ese usuario es tan pobre que robarle solo te daría lástima.') }, { quoted: msg });
        }

        // Probabilidad de éxito (50%)
        const success = Math.random() > 0.5;

        if (success) {
            const porcentaje = (Math.random() * 0.3) + 0.1; // 10% - 40%
            const loot = Math.floor(victimBalance * porcentaje);

            global.db.economy[sender].balance += loot;
            global.db.economy[victim].balance -= loot;
            
            await sock.sendMessage(msg.key.remoteJid, { 
                text: `🔫 ${styleText('¡Asalto exitoso!')}\nLe quitaste *${formatMoney(loot)} Pendus* a la víctima.\n\n_El crimen sí paga, si no te atrapan._` 
            }, { quoted: msg });
        } else {
            const multa = Math.floor(Math.random() * 1000) + 500;
            global.db.economy[sender].balance = Math.max(0, userBalance - multa);

            await sock.sendMessage(msg.key.remoteJid, { 
                text: `🚔 ${styleText('¡Te atraparon!')}\nLa policía te dio una lección y perdiste *${formatMoney(multa)} Pendus* en sobornos.` 
            }, { quoted: msg });
        }

        // 5. Guardar y poner cooldown (aunque el mod lo ignore, lo registramos por si acaso)
        global.db.timers[sender].rob = Date.now();
        saveDatabase('economy');
        saveDatabase('timers');
    }
};