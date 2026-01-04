module.exports = {
    name: 'promote',
    alias: ['admin', 'daradmin', 'ascender'],
    category: 'group',
    desc: 'Otorga poder de administrador.',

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
                return sock.sendMessage(from, { text: `⛔ ${styleText("No tengo poder.")}\nHazme admin primero si quieres que reparta coronas.` }, { quoted: msg });
            }

            // 3. VERIFICAR SI QUIEN ORDENA ES ADMIN O CREADOR
            const usuario = participants.find(p => p.id.replace(/:.*@/, '@') === sender);
            const esAdminGrupo = usuario && (usuario.admin === 'admin' || usuario.admin === 'superadmin');

            if (!esAdminGrupo && !esCreador) {
                return sock.sendMessage(from, { text: `🚫 ${styleText("No tienes rango.")}\nVuelve a tu rincón, mortal.` }, { quoted: msg });
            }

            // 4. DETECTAR EL OBJETIVO (LÓGICA MEJORADA)
            const contextInfo = msg.message.extendedTextMessage?.contextInfo;
            const mentioned = contextInfo?.mentionedJid || [];
            const quotedParticipant = contextInfo?.participant; // Quien escribió el mensaje citado

            let target = null;

            // Prioridad 1: Mención directa en el comando (#promote @Juan)
            if (mentioned.length > 0) {
                target = mentioned[0];
            } 
            // Prioridad 2: Mensaje citado
            else if (quotedParticipant) {
                // CASO ESPECIAL: Si te citas a ti mismo
                if (quotedParticipant === sender) {
                    // Buscamos si en ESE mensaje tuyo antiguo habías etiquetado a alguien
                    const quotedMsg = contextInfo.quotedMessage;
                    const mentionsInQuote = quotedMsg?.extendedTextMessage?.contextInfo?.mentionedJid || 
                                          quotedMsg?.imageMessage?.contextInfo?.mentionedJid || [];
                    
                    if (mentionsInQuote.length > 0) {
                        target = mentionsInQuote[0];
                    } else {
                        return sock.sendMessage(from, { text: styleText('⚠️ Te citaste a ti mismo, pero no veo a nadie etiquetado ahí.') }, { quoted: msg });
                    }
                } else {
                    // Si citas a otro, ese es el objetivo
                    target = quotedParticipant;
                }
            }
            // Prioridad 3: Escribir el número manual (#promote 521...)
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

            if (participantData.admin) {
                return sock.sendMessage(from, { text: styleText('⚠️ Ya es administrador. ¿Quieres darle dos coronas?') }, { quoted: msg });
            }

            // 6. EJECUCIÓN
            await sock.groupParticipantsUpdate(from, [targetClean], 'promote');
            
            await sock.sendMessage(from, { 
                text: `👑 @${targetClean.split('@')[0]} ha sido ascendido.\n_Disfruta tu poder efímero._`, 
                mentions: [targetClean] 
            }, { quoted: msg });

        } catch (e) {
            console.error("Fallo en promote.js:", e);
            await sock.sendMessage(from, { text: styleText('❌ Error interno al intentar ascenderlo.') }, { quoted: msg });
        }
    }
};