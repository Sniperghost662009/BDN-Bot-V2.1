const fs = require('fs');
const path = require('path');

module.exports = {
    name: 'gen',
    alias: ['account', 'cuentas', 'generador'],
    category: 'Herrammientas',
    desc: 'Generador de cuentas compartidas (Streaming, etc).',

    run: async (sock, msg, { args, esMod, styleText, from }) => {
        const action = args[0] ? args[0].toLowerCase() : null;
        const dbPath = path.join(process.cwd(), 'cuentas.json');

        // Función auxiliar para cargar DB
        const loadDB = () => {
            if (!fs.existsSync(dbPath)) fs.writeFileSync(dbPath, JSON.stringify({}));
            try {
                return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
            } catch (e) { return {}; }
        };

        // --- MODO ADMIN: AGREGAR CUENTAS (#gen add disney user:pass) ---
        if (action === 'add') {
            if (!esMod) return sock.sendMessage(from, { text: styleText('❌ Sin permisos.') }, { quoted: msg });
            
            const servicio = args[1]?.toLowerCase();
            const cuenta = args[2]; // Formato user:pass

            if (!servicio || !cuenta || !cuenta.includes(':')) {
                return sock.sendMessage(from, { text: `⚠️ ${styleText("Formato incorrecto.")}\nUso: #gen add netflix correo@gmail.com:password123` }, { quoted: msg });
            }

            const db = loadDB();
            if (!db[servicio]) db[servicio] = [];
            
            if (db[servicio].includes(cuenta)) {
                return sock.sendMessage(from, { text: styleText('⚠️ Esa cuenta ya existe en la lista.') }, { quoted: msg });
            }

            db[servicio].push(cuenta);
            fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

            return sock.sendMessage(from, { text: `✅ *CUENTA AÑADIDA*\n\nServicio: ${servicio}\nTotal: ${db[servicio].length}` }, { quoted: msg });
        }

        // --- MODO ADMIN: BORRAR CUENTAS (#gen del disney user:pass) ---
        if (action === 'del') {
            if (!esMod) return sock.sendMessage(from, { text: styleText('❌ Sin permisos.') }, { quoted: msg });

            const servicio = args[1]?.toLowerCase();
            const cuenta = args[2];

            if (!servicio || !cuenta) return sock.sendMessage(from, { text: `⚠️ Uso: #gen del netflix correo:pass` }, { quoted: msg });

            const db = loadDB();
            if (!db[servicio]) return sock.sendMessage(from, { text: styleText('❌ No existe ese servicio.') }, { quoted: msg });

            const initialLength = db[servicio].length;
            db[servicio] = db[servicio].filter(c => c !== cuenta);

            if (db[servicio].length === initialLength) {
                return sock.sendMessage(from, { text: styleText('❌ Esa cuenta no estaba en la lista.') }, { quoted: msg });
            }

            if (db[servicio].length === 0) delete db[servicio];

            fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
            return sock.sendMessage(from, { text: `🗑️ *CUENTA ELIMINADA*` }, { quoted: msg });
        }

        // --- MODO PÚBLICO: LISTAR (#gen list) ---
        if (action === 'list') {
            const db = loadDB();
            const servicios = Object.keys(db);
            
            if (servicios.length === 0) return sock.sendMessage(from, { text: styleText('📦 No hay cuentas disponibles hoy.') }, { quoted: msg });

            let txt = `📦 *CATÁLOGO DISPONIBLE*\n\n`;
            servicios.forEach(s => {
                txt += `🔹 *${s.toUpperCase()}*: ${db[s].length} cuentas\n`;
            });
            txt += `\n_Usa #gen <servicio> para obtener una._`;
            
            return sock.sendMessage(from, { text: txt }, { quoted: msg });
        }

        // --- MODO USUARIO: GENERAR (#gen disney) ---
        const servicio = args[0]?.toLowerCase();
        if (!servicio) {
            return sock.sendMessage(from, { text: `⚠️ ${styleText("Especifica el servicio.")}\nEjemplo: #gen disney` }, { quoted: msg });
        }

        const db = loadDB();

        // Verificamos stock
        if (!db[servicio] || db[servicio].length === 0) {
            return sock.sendMessage(from, { 
                text: `❌ *AGOTADO:* No quedan cuentas de "${servicio}".\nDile al admin que trabaje.` 
            }, { quoted: msg });
        }

        // Selección aleatoria
        const cuentasDisponibles = db[servicio];
        const cuentaGanadora = cuentasDisponibles[Math.floor(Math.random() * cuentasDisponibles.length)];
        
        let [email, password] = cuentaGanadora.includes(':') ? cuentaGanadora.split(':') : [cuentaGanadora, '???'];
       
        const textoRespuesta = `🎟️ *CUENTA: ${servicio.toUpperCase()}*\n` +
                               `⚠️ _Se autodestruirá en 60s_\n\n` +
                               `*⚠️ REGLAS (LEAN):*\n` +
                               `❌ No crear perfiles.\n` +
                               `❌ No cambiar pass.\n` +
                               `_Si la rompen, se quedan sin nada._\n\n` +
                               `📧 *User:* \`${email.trim()}\`\n` +
                               `🔑 *Pass:* \`${password.trim()}\`\n\n` +
                               `_Cópiala rápido._`;

        const sentMsg = await sock.sendMessage(from, { 
            text: textoRespuesta,
            contextInfo: {
                externalAdReply: {
                    title: "⏳ Tic Tac...",
                    body: "El tiempo corre.",
                    thumbnailUrl: "https://cdn-icons-png.flaticon.com/512/2972/2972531.png",
                    mediaType: 1,
                    renderLargerThumbnail: true
                }
            }
        }, { quoted: msg });

        // Autodestrucción
        setTimeout(async () => {
            try {
                await sock.sendMessage(from, { delete: sentMsg.key });
            } catch (error) { }
        }, 60000); 
    }
};