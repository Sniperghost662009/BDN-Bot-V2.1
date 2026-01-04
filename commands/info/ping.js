module.exports = {
    name: 'ping',
    alias: ['p', 'velocidad', 'latency'],
    category: 'info',
    desc: 'Muestra qué tan rápido (o lento) responde este montón de chatarra.',

    run: async (sock, msg, { pushName, styleText }) => {
        const start = Date.now();
        
        // Mensaje inicial de carga usando el nuevo styleText (monospace nativo)
        const { key } = await sock.sendMessage(
            msg.key.remoteJid, 
            { text: `📡 ${styleText('Localizando señal...')}` }, 
            { quoted: msg }
        );

        const ping = Date.now() - start;

        // Determinamos el estado según el ping
        let status = 'Excelente';
        if (ping > 200) status = 'Decente';
        if (ping > 500) status = 'Basura';
        if (ping > 1000) status = 'Inutilizable';

        // Construcción del mensaje. 
        // Nota: styleText ahora añade ``` automáticamente gracias al nuevo handler.
        let response = `🚀 *${styleText('REPORTE DE ESTADO')}*\n\n`;
        response += `🛰️ ${styleText('Ping:')} *${ping}ms*\n`;
        response += `🔋 ${styleText('Status:')} *${styleText(status)}*\n`;
        response += `👤 ${styleText('Sujeto:')} *${pushName}*\n\n`;
        response += `_${styleText('Procesando tu insignificancia en tiempo récord.')}_`;

        // Editamos el mensaje original
        await sock.sendMessage(msg.key.remoteJid, { 
            text: response, 
            edit: key 
        });
    }
};