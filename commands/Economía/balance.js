const { saveDatabase } = require('../../lib/database');
const { formatMoney } = require('../../lib/utils');

module.exports = {
    name: 'balance',
    alias: ['bal', 'cartera', 'dinero'],
    category: 'Economía',
    desc: 'Te recuerda tu estatus socioeconómico.',

    run: async (sock, msg, { sender, pushName, styleText }) => {
        
        const user = global.db.economy[sender] || { balance: 0 };
        global.db.economy[sender] = user; 
        saveDatabase('economy');

        const balance = user.balance;
        const role = balance > 100000 ? 'Burgués' : (balance > 1000 ? 'Proletario' : 'Indigente');

        let text = `╭─── ${styleText("BILLETERA")} ───\n`;
        text += `│ 👤 ${styleText("Usuario:")} ${pushName}\n`;
        text += `│ 💸 ${styleText("Saldo:")} ${formatMoney(balance)} Pendus\n`;
        text += `│ 📊 ${styleText("Clase:")} ${role}\n`;
        text += `╰─────────────────────`;

        await sock.sendMessage(msg.key.remoteJid, { text: text }, { quoted: msg });
    }
};