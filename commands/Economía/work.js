const { saveDatabase } = require('../../lib/database');
const { formatTime, pickRandom, formatMoney } = require('../../lib/utils');

module.exports = {
    name: 'work',
    alias: ['w', 'chambear', 'trabajar'],
    category: 'economy',
    desc: 'Vende tu tiempo por monedas virtuales sin valor.',

    run: async (sock, msg, { sender, esMod, styleText }) => {
        // 1. Inicializar datos
        if (!global.db.economy[sender]) global.db.economy[sender] = { balance: 0 };
        if (!global.db.timers[sender]) global.db.timers[sender] = {};

        // 2. Comprobar Cooldown (Ignorado si esMod es true)
        const cooldown = 5 * 60 * 1000;
        const lastWork = global.db.timers[sender].work || 0;
        const timeLeft = cooldown - (Date.now() - lastWork);

        // --- INMUNIDAD PARA MODS Y OWNER ---
        if (!esMod && timeLeft > 0) {
            return sock.sendMessage(msg.key.remoteJid, { 
                text: `⏳ ${styleText(`Estás cansado. Vuelve a la esclavitud en:`)} *${formatTime(timeLeft / 1000)}*` 
            }, { quoted: msg });
        }

        // 3. Ejecutar Trabajo
        const ganancia = Math.floor(Math.random() * 5500) + 500; 
        global.db.economy[sender].balance += ganancia;
        global.db.timers[sender].work = Date.now();

        saveDatabase('economy');
        saveDatabase('timers');

        // 5. Narrativa Cínica
        const trabajos = [
            "Explotaste a niños en una fábrica de zapatos",
            "Vendiste tus datos personales a una IA",
            "Hiciste de moderador de Discord por 12 horas",
            "Ayudaste a lavar dinero para un político",
            "Fuiste cobaya humana en pruebas farmacéuticas"
        ];
        const trabajo = pickRandom(trabajos);

        await sock.sendMessage(msg.key.remoteJid, { 
            text: `🛠️ ${styleText(trabajo)} y ganaste:\n💰 *+${formatMoney(ganancia)} Pendus*` 
        }, { quoted: msg });
    }
};