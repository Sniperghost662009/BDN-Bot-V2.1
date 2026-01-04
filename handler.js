const fs = require('fs');
const path = require('path');
const axios = require('axios');

// --- UTILIDAD DE ESTILO ---
const styleText = (text) => {
    return text.split('').map(char => {
        const c = char.charCodeAt(0);
        if (c >= 97 && c <= 122) return String.fromCodePoint(c + 120361);
        if (c >= 65 && c <= 90) return String.fromCodePoint(c + 120367);
        if (c >= 48 && c <= 57) return String.fromCodePoint(c + 120774);
        return char;
    }).join('');
};

// --- CARGA DE CONFIGURACIÓN ---
let settings = { antilink: false, bannedUsers: [] };
const settingsPath = path.join(process.cwd(), 'settings.json');

const recargarDatos = () => {
    try {
        if (fs.existsSync(settingsPath)) settings = JSON.parse(fs.readFileSync(settingsPath));
        else fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
    } catch (e) { console.error(e.message); }
};

recargarDatos();
fs.watchFile(settingsPath, () => recargarDatos());

// --- ANTI-SPAM INTERNO ---
const processedMessages = new Set();

// --- LÓGICA DEL HANDLER ---
const handler = async (sock, m) => {
    const msg = m.messages[0];
    if (!msg.message || msg.key.fromMe) return;

    if (processedMessages.has(msg.key.id)) return;
    processedMessages.add(msg.key.id);
    setTimeout(() => processedMessages.delete(msg.key.id), 60000);

    const messageTimestamp = typeof msg.messageTimestamp === 'number' ? msg.messageTimestamp : msg.messageTimestamp.low;
    const diff = (Date.now() / 1000) - messageTimestamp;
    if (diff > 60) return;

    const from = msg.key.remoteJid;
    const isGroup = from.endsWith('@g.us');
    const rawSender = msg.key.participant || msg.key.remoteJid;
    const sender = rawSender.replace(/:.*@/, '@'); 
    const pushName = msg.pushName || 'Usuario';
    
    const caption = msg.message.conversation || msg.message.imageMessage?.caption || msg.message.extendedTextMessage?.text || msg.message.videoMessage?.caption || "";
    const body = caption.trim();
    const text = body.toLowerCase();

    if (!body) return;

    // --- ZONA DE JUEGOS ---
    const juegosPath = path.join(process.cwd(), 'juegos.json');
    if (fs.existsSync(juegosPath)) {
        let juegos = {};
        try { juegos = JSON.parse(fs.readFileSync(juegosPath)); } catch (e) {}
        const juegoActivo = juegos[from];
        if (juegoActivo && Date.now() < juegoActivo.expiresAt) {
            const quotedId = msg.message.extendedTextMessage?.contextInfo?.stanzaId;
            if (quotedId === juegoActivo.messageId && !['#', '.', '/'].some(p => body.startsWith(p))) {
                const respuestaUsuario = body.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
                let gano = false;
                if (juegoActivo.tipo === 'acertijo') {
                    if (juegoActivo.respuestas.some(r => respuestaUsuario.includes(r.normalize("NFD").replace(/[\u0300-\u036f]/g, "")))) gano = true;
                } else if (juegoActivo.tipo === 'vf') {
                    const c = juegoActivo.respuesta;
                    if ((c === 'v' && ['v', 'si'].includes(respuestaUsuario)) || (c === 'f' && ['f', 'no'].includes(respuestaUsuario))) gano = true;
                }

                if (gano) {
                    const economyPath = path.join(process.cwd(), 'economy.json');
                    let economy = JSON.parse(fs.readFileSync(economyPath) || '{}');
                    if (!economy[sender]) economy[sender] = { balance: 0 };
                    economy[sender].balance += juegoActivo.recompensa;
                    fs.writeFileSync(economyPath, JSON.stringify(economy, null, 2));

                    await sock.sendMessage(from, { 
                        text: `🎉 *${styleText("CORRECTO")}* @${sender.split('@')[0]}\n🧠: *${body}*\n💰: ${styleText("+" + juegoActivo.recompensa)}`, 
                        mentions: [sender] 
                    }, { quoted: msg });
                    delete juegos[from];
                    fs.writeFileSync(juegosPath, JSON.stringify(juegos, null, 2));
                    return;
                } else {
                    await sock.sendMessage(from, { text: `❌ ${styleText("Error.")}` }, { quoted: msg });
                }
            }
        }
    }

    // --- LÓGICA DE PERMISOS (ACTUALIZADA) ---
    const userNumber = sender.split('@')[0];
    const safeOwners = global.owner || []; 
    const esCreador = safeOwners.map(owner => owner[0]).includes(userNumber);

    // Verificación de Moderadores
    const listaMods = global.db?.mods || [];
    const esMod = listaMods.includes(sender) || esCreador; // Si es Creador, automáticamente es Mod

    if (settings.bannedUsers.includes(sender)) return;

    // --- ANTILINK ---
    if (isGroup && settings.antilink && text.includes('chat.whatsapp.com')) {
        try {
            const groupMetadata = await sock.groupMetadata(from);
            const adminList = groupMetadata.participants.filter(p => p.admin).map(p => p.id.replace(/:.*@/, '@'));
            if (!adminList.includes(sender) && !esMod) { // Los Mods también saltan el antilink
                if (!text.includes(await sock.groupInviteCode(from))) {
                    await sock.sendMessage(from, { text: styleText('Spam detectado. Eliminando basura.') });
                    await sock.groupParticipantsUpdate(from, [rawSender], 'remove');
                    return;
                }
            }
        } catch (e) {}
    }
    
    // --- INTERACCIÓN IA ---
    const miJid = "79309994434@s.whatsapp.net";
    const contextInfo = msg.message.extendedTextMessage?.contextInfo || msg.message.imageMessage?.contextInfo;
    const menciones = contextInfo?.mentionedJid || [];
    const prefijos = ['#', '.', '/'];
    const esIntentoDeComando = prefijos.some(p => body.startsWith(p));
    
    if ((text.includes("bot") || menciones.includes(miJid)) && !esIntentoDeComando) {
        try {
            const response = await axios.post('https://text.pollinations.ai/', {
                messages: [{ role: 'system', content: "Eres BDN Bot, un ente cínico y nihilista. Responde breve." }, { role: 'user', content: body }],
                model: 'openai'
            });
            await sock.sendMessage(from, { text: String(response.data) }, { quoted: msg });
            return;
        } catch (e) {}
    }

    if (!esIntentoDeComando) return;

    // --- PROCESAMIENTO DE COMANDOS ---
    const cmdName = body.slice(1).trim().split(" ")[0].toLowerCase();
    const args = body.trim().split(/ +/).slice(1);
    const command = global.commands.get(cmdName);

    if (!command) {
        const insultos = [`¿"${cmdName}"? No existe.`, `Usa el cerebro.`, `Mira el menú.`];
        await sock.sendMessage(from, { text: styleText(insultos[Math.floor(Math.random() * insultos.length)]) }, { quoted: msg });
        return;
    }

    try {
        console.log(`\x1b[36m🎮 [CMD]\x1b[0m ${cmdName} | \x1b[33m${pushName}\x1b[0m (${userNumber})`);
        // PASAMOS esMod A LOS COMANDOS vvv
        await command.run(sock, msg, { args, settings, esCreador, esMod, sender, from, isGroup, pushName, body, command: cmdName, styleText });
    } catch (e) {
        console.error(`🔴 ERROR ${cmdName}:`, e.message);
        await sock.sendMessage(from, { text: styleText(`Fallo crítico: ${e.message}`) });
    }
};

module.exports = { handler };