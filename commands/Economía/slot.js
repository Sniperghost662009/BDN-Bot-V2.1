const { saveDatabase } = require('../../lib/database');
const { formatMoney, sleep, pickRandom } = require('../../lib/utils');

module.exports = {
    name: 'slot',
    alias: ['apostar', 'casino', 'bet'],
    category: 'economy',
    desc: 'La forma más rápida de perder tus ahorros.',

    run: async (sock, msg, { sender, args, esMod, styleText }) => {
        // 1. Validar Apuesta
        const user = global.db.economy[sender] || { balance: 0 };
        const apuesta = parseInt(args[0]);

        if (!apuesta || isNaN(apuesta) || apuesta < 100) {
            return sock.sendMessage(msg.key.remoteJid, { text: styleText('⚠️ Debes apostar al menos 100 Pendus. Ejemplo: #slot 500') }, { quoted: msg });
        }

        if (user.balance < apuesta) {
            return sock.sendMessage(msg.key.remoteJid, { text: styleText(`❌ No tienes dinero. Tienes: ${formatMoney(user.balance)} Pendus.`) }, { quoted: msg });
        }

        // 2. Ejecutar Apuesta
        user.balance -= apuesta;
        saveDatabase('economy');

        const { key } = await sock.sendMessage(msg.key.remoteJid, { text: '🎰 Girando...' }, { quoted: msg });
        
        const emojis = ["🍒", "🍋", "🍉", "🍇", "💎", "7️⃣"];
        let a, b, c;

        await sleep(1000);

        const winChance = Math.random();
        
        if (winChance < 0.10) { 
            const item = pickRandom(emojis);
            a = item; b = item; c = item;
        } else if (winChance < 0.30) {
            const item = pickRandom(emojis);
            a = item; b = item;
            c = pickRandom(emojis.filter(e => e !== item));
        } else {
            a = pickRandom(emojis);
            b = pickRandom(emojis);
            c = pickRandom(emojis);
            if (a === b && b === c) c = pickRandom(emojis.filter(e => e !== a));
        }

        // 3. Calcular Resultado
        let resultText = '';
        let ganancia = 0;

        if (a === b && b === c) {
            ganancia = apuesta * 5;
            user.balance += ganancia;
            resultText = `🎉 *¡JACKPOT!* Ganaste *${formatMoney(ganancia)} Pendus*`;
        } else if (a === b || b === c || a === c) {
            ganancia = Math.floor(apuesta * 1.5);
            user.balance += ganancia;
            resultText = `✨ *Casi.* Ganaste *${formatMoney(ganancia)} Pendus*`;
        } else {
            resultText = `❌ *Perdiste.* La casa gana (como siempre).`;
        }

        saveDatabase('economy');

        await sock.sendMessage(msg.key.remoteJid, { 
            text: `🎰 | *CASINO BDN* | 🎰\n\n[ ${a} | ${b} | ${c} ]\n\n${styleText(resultText)}\n💳 Saldo: ${formatMoney(user.balance)}`,
            edit: key 
        });
    }
};