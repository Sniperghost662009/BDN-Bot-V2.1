module.exports = {
    name: 'kick',
    alias: ['ban', 'echar', 'sacar', 'largate'],
    category: 'Grupo',
    desc: 'Expulsa a un usuario del grupo (Solo Admins).',

    run: async (sock, msg, { args, isGroup, esCreador, styleText, from, sender }) => {
        // 1. VALIDACIÓN DE ENTORNO
        if (!isGroup) {
            return sock.sendMessage(from, { text: `⚠️ ${styleText("¿Sacar a quién? Aquí solo estamos tú, yo y mi creciente desprecio por la humanidad.")}` }, { quoted: msg });
        }

        try {
            const groupMetadata = await sock.groupMetadata(from);
            const participants = groupMetadata.participants;
            
            // 2. VERIFICAR SI EL BOT ES ADMIN
            // Si el bot no tiene la "escoba" (Admin), no puede limpiar.
            const botId = sock.user.id.replace(/:.*@/, '@');
            const botEsAdmin = participants.find(p => p.id.replace(/:.*@/, '@') === botId)?.admin !== null;

            if (!botEsAdmin) {
                return sock.sendMessage(from, { text: `⛔ ${styleText("Sin permisos.")}\nHazme Administrador primero si quieres que haga el trabajo sucio.` }, { quoted: msg });
            }

            // 3. VERIFICAR SI EL USUARIO ES ADMIN (O EL CREADOR)
            // Aquí NO incluimos a esMod. Los mods no tienen poder en grupos ajenos.
            const usuario = participants.find(p => p.id.replace(/:.*@/, '@') === sender);
            const esAdminGrupo = usuario && (usuario.admin === 'admin' || usuario.admin === 'superadmin');

            if (!esAdminGrupo && !esCreador) {
                return sock.sendMessage(from, { text: `🚫 ${styleText("No tienes rango.")}\nSolo los Admins del grupo o mi Creador pueden ordenar un destierro.` }, { quoted: msg });
            }

            // 4. IDENTIFICAR VÍCTIMA
            let victim = msg.message.extendedTextMessage?.contextInfo?.participant || 
                         msg.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];

            if (!victim && args[0]) {
                // Limpiamos el número si lo escribieron manual (+52 1 55...)
                victim = args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net';
            }

            if (!victim) {
                return sock.sendMessage(from, { text: `⚠️ ${styleText("Dime a quién eliminar.")}\nEtiquétalo o escribe su número.` }, { quoted: msg });
            }

            const victimClean = victim.replace(/:.*@/, '@');

            // Verificar si la víctima está en el grupo
            const victimInGroup = participants.find(p => p.id.replace(/:.*@/, '@') === victimClean);
            if (!victimInGroup) {
                return sock.sendMessage(from, { text: styleText('❌ Ese usuario no está aquí. Quizás ya huyó.') }, { quoted: msg });
            }

            // 5. INMUNIDAD DIPLOMÁTICA (Solo Creadores)
            // Verificamos si la víctima está en la lista global de Owners
            const safeOwners = global.owner.map(o => o[0] + '@s.whatsapp.net'); // Formato JID
            
            // Si intentan sacar al Creador...
            if (safeOwners.includes(victimClean) || victimClean === botId) {
                return sock.sendMessage(from, { text: `🛡️ ${styleText("Acceso Denegado.")}\nThis is not a game kid.` }, { quoted: msg });
            }

            // Nota: Los Mods NO están protegidos aquí. Si son molestos, se van.

            // 6. EJECUCIÓN
            await sock.groupParticipantsUpdate(from, [victimClean], 'remove');
            
            await sock.sendMessage(from, { 
                text: `🗑️ ${styleText("RESIDUO ELIMINADO")}\n\n@${victimClean.split('@')[0]} ha sido removido de esta existencia.\nEl aire se siente más puro.`,
                mentions: [victimClean]
            }, { quoted: msg });

        } catch (e) {
            console.error("Error en kick.js:", e);
            // Error común: Intentar sacar a otro admin siendo el bot un admin normal
            await sock.sendMessage(from, { text: `❌ No pude sacarlo. Posiblemente es Admin y yo no tengo rango suficiente.` }, { quoted: msg });
        }
    }
};