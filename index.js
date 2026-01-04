require('./config.js');
const { loadDatabase } = require('./lib/database');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
const path = require('path');
const qrcode = require('qrcode-terminal');

// --- CARGA DE BASE DE DATOS (NUEVO) ---
loadDatabase();

// --- INICIALIZACIÓN GLOBAL ---
global.commands = new Map();
const color = (text, colorCode) => `\x1b[${colorCode}m${text}\x1b[0m`;

// --- IMPORTACIÓN DINÁMICA DEL HANDLER ---
let handler = require('./handler').handler;
const handlerPath = require.resolve('./handler');

fs.watchFile(handlerPath, () => {
    try {
        delete require.cache[handlerPath];
        handler = require('./handler').handler;
        console.log(color('[SYSTEM] 🔄 handler.js actualizado en caliente.', '35'));
    } catch (e) {
        console.error(color(`[ERROR] Fallo al recargar el handler: ${e.message}`, '31'));
    }
});

// --- CARGADOR DE COMANDOS ---
const commandsFolder = path.join(__dirname, 'commands');

const readCommands = (folder) => {
    try {
        if (!fs.existsSync(folder)) fs.mkdirSync(folder);
        const files = fs.readdirSync(folder);
        for (const file of files) {
            const filePath = path.join(folder, file);
            const stat = fs.statSync(filePath);
            if (stat.isDirectory()) {
                readCommands(filePath);
            } else if (file.endsWith('.js')) {
                try {
                    const cmd = require(filePath);
                    if (cmd.name && cmd.run) {
                        global.commands.set(cmd.name, cmd);
                        if (cmd.alias) cmd.alias.forEach(a => global.commands.set(a, cmd));
                        
                        fs.watchFile(filePath, () => {
                            try {
                                delete require.cache[require.resolve(filePath)];
                                const reloadedCmd = require(filePath);
                                global.commands.set(reloadedCmd.name, reloadedCmd);
                                if (reloadedCmd.alias) reloadedCmd.alias.forEach(a => global.commands.set(a, reloadedCmd));
                                console.log(color(`[UPDATE] Comando '${file}' actualizado.`, '32'));
                            } catch (e) { console.error(`Error recargando ${file}: ${e.message}`); }
                        });
                    }
                } catch (e) { console.error(`Error en ${file}: ${e.message}`); }
            }
        }
    } catch (e) { console.log(color(`[WARN] Carpeta commands vacía o no existe.`, '33')); }
};

readCommands(commandsFolder);
console.log(color(`[SYSTEM] ${global.commands.size} comandos cargados en memoria.`, '33'));

// --- FUNCIÓN DE CONEXIÓN ---
async function startBot() {
    console.log(color("--- INICIANDO CONEXIÓN ---", '36'));
    
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');

    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: state,
        browser: ['BDN Bot', 'Chrome', '1.0.0']
    });

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
        if (qr) qrcode.generate(qr, { small: true });

        if (connection === 'close') {
            const shouldReconnect = lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log(color(`[CONN] Conexión perdida. Reconectando: ${shouldReconnect}`, '31'));
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log(color(`[CONN] Conectado.`, '32'));
        }
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('messages.upsert', async (m) => {
        if (m.type === 'notify') {
            await handler(sock, m);
        }
    });
}

startBot();