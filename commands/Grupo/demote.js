module.exports = {
    name: 'demote',
    alias: ['unadmin', 'quitaradmin', 'bajar', 'degradar'],
    category: 'group',
    desc: 'Quita el poder de administrador.',

    run: async (sock, msg, { args, isGroup, esCreador, styleText, from, sender }) => {
        // 1. VALIDACIÓN BÁSICA
        if (!isGroup) return sock.sendMessage(from, { text: `⚠️ ${styleText("Esto es solo para grupos.")}` }, { quoted: msg });

        try {
            const groupMetadata = await sock.groupMetadata(from);
            const participants = groupMetadata.participants;

            // 2. VERIFICAR SI EL BOT ES ADMIN
            const botId = sock.user.id.replace(/:.*@/, '@');
            const botEsAdmin = participants.find(p => p.id.replace(/:.*@/, '@') === botId)?.admin !== null;

            if (!botEsAdmin) {
                return sock.sendMessage(from, { text: `⛔ ${styleText("No tengo poder.")}\nNecesito ser Admin para degradar a otros.` }, { quoted: msg });
            }

            // 3. VERIFICAR SI QUIEN ORDENA ES ADMIN O CREADOR
            const usuario = participants.find(p => p.id.replace(/:.*@/, '@') === sender);
            const esAdminGrupo = usuario && (usuario.admin === 'admin' || usuario.admin === 'superadmin');

            if (!esAdminGrupo && !esCreador) {
                return sock.sendMessage(from, { text: `🚫 ${styleText("No tienes rango.")}\nNo puedes derrocar reyes siendo un peón.` }, { quoted: msg });
            }

            // 4. DETECTAR EL OBJETIVO (LÓGICA MEJORADA)
            const contextInfo = msg.message.extendedTextMessage?.contextInfo;
            const mentioned = contextInfo?.mentionedJid || [];
            const quotedParticipant = contextInfo?.participant;

            let target = null;

            // Prioridad 1: Mención directa
            if (mentioned.length > 0) {
                target = mentioned[0];
            } 
            // Prioridad 2: Mensaje citado
            else if (quotedParticipant) {
                // CASO ESPECIAL: Cita propia
                if (quotedParticipant === sender) {
                    const quotedMsg = contextInfo.quotedMessage;
                    const mentionsInQuote = quotedMsg?.extendedTextMessage?.contextInfo?.mentionedJid || 
                                          quotedMsg?.imageMessage?.contextInfo?.mentionedJid || [];
                    
                    if (mentionsInQuote.length > 0) target = mentionsInQuote[0];
                    else return sock.sendMessage(from, { text: styleText('⚠️ Te citaste a ti mismo sin etiquetar a nadie.') }, { quoted: msg });
                } else {
                    target = quotedParticipant;
                }
            }
            // Prioridad 3: Número manual
            else if (args[0]) {
                target = args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net';
            }

            if (!target) {
                return sock.sendMessage(from, { text: `⚠️ ${styleText("Falta la víctima.")}\nEtiqueta, cita o escribe el número.` }, { quoted: msg });
            }

            // 5. VERIFICACIONES FINALES
            const targetClean = target.replace(/:.*@/, '@');
            const participantData = participants.find(p => p.id.replace(/:.*@/, '@') === targetClean);

            if (!participantData) {
                return sock.sendMessage(from, { text: styleText('❌ Ese usuario no está en el grupo.') }, { quoted: msg });
            }

            if (!participantData.admin) {
                return sock.sendMessage(from, { text: styleText('⚠️ Ese usuario ya es un plebeyo. No puedo bajarlo más.') }, { quoted: msg });
            }

            // PROTECCIÓN DE INMUNIDAD (CREADOR)
            const safeOwners = global.owner.map(o => o[0] + '@s.whatsapp.net');
            if (safeOwners.includes(targetClean)) {
                return sock.sendMessage(from, { text: `🛡️ ${styleText("Golpe de estado fallido.")}\nNo puedo degradar a mi Creador.` }, { quoted: msg });
            }

            // 6. EJECUCIÓN
            await sock.groupParticipantsUpdate(from, [targetClean], 'demote');
            
            await sock.sendMessage(from, { 
                text: `📉 @${targetClean.split('@')[0]} ha vuelto al fango.\n_Bienvenido de nuevo a la prole._`, 
                mentions: [targetClean] 
            }, { quoted: msg });

        } catch (e) {
            console.error("Fallo en demote.js:", e);
            await sock.sendMessage(from, { text: styleText('❌ Error interno. Tal vez WhatsApp no quiere que lo degrades.') }, { quoted: msg });
        }
    }
};