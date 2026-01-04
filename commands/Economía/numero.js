const fs = require('fs');
const path = require('path');
const { saveDatabase } = require('../../lib/database');
const { formatMoney } = require('../../lib/utils');

module.exports = {
    name: 'number',
    alias: ['num', 'sim', 'virtual'],
    category: 'economía',
    desc: 'Compra números virtuales o gestiona el stock.',

    // Agregamos esMod a los argumentos
    run: async (sock, msg, { args, sender, isGroup, esMod, styleText, from }) => {
        const action = args[0] ? args[0].toLowerCase() : null;
        const numerosPath = path.join(process.cwd(), 'numeros.json');

        // Función auxiliar para cargar stock
        const loadStock = () => {
            if (!fs.existsSync(numerosPath)) fs.writeFileSync(numerosPath, JSON.stringify({}));
            return JSON.parse(fs.readFileSync(numerosPath, 'utf-8'));
        };

        // --- MODO ADMIN: AGREGAR NÚMEROS (#number add +1 xxxxx) ---
        if (action === 'add') {
            // CAMBIO: Ahora los Mods también pueden rellenar el stock
            if (!esMod) return sock.sendMessage(from, { text: styleText('❌ Sin permisos. No toques la mercancía.') }, { quoted: msg });
            
            const lada = args[1];
            const numero = args[2];

            if (!lada || !numero) return sock.sendMessage(from, { text: `⚠️ Uso: #number add +1 5551234567` }, { quoted: msg });

            const stock = loadStock();
            if (!stock[lada]) stock[lada] = [];
            
            // Evitar duplicados
            if (stock[lada].includes(numero)) {
                return sock.sendMessage(from, { text: styleText('⚠️ Ese número ya está en stock.') }, { quoted: msg });
            }

            stock[lada].push(numero);
            fs.writeFileSync(numerosPath, JSON.stringify(stock, null, 2));

            return sock.sendMessage(from, { text: `✅ *STOCK AÑADIDO*\n\nLada: ${lada}\nNúmero: ${numero}\nTotal: ${stock[lada].length}` }, { quoted: msg });
        }

        // --- MODO ADMIN: BORRAR NÚMEROS (#number del +1 xxxxx) ---
        if (action === 'del') {
            // CAMBIO: Mods también pueden borrar
            if (!esMod) return sock.sendMessage(from, { text: styleText('❌ Sin permisos. Deja eso ahí.') }, { quoted: msg });

            const lada = args[1];
            const numero = args[2];

            if (!lada || !numero) return sock.sendMessage(from, { text: `⚠️ Uso: #number del +1 5551234567` }, { quoted: msg });

            const stock = loadStock();
            if (!stock[lada]) return sock.sendMessage(from, { text: styleText('❌ No existe esa lada.') }, { quoted: msg });

            const initialLength = stock[lada].length;
            stock[lada] = stock[lada].filter(n => n !== numero);

            if (stock[lada].length === initialLength) {
                return sock.sendMessage(from, { text: styleText('❌ Ese número no estaba en la lista.') }, { quoted: msg });
            }

            // Si la lista queda vacía, borramos la key
            if (stock[lada].length === 0) delete stock[lada];

            fs.writeFileSync(numerosPath, JSON.stringify(stock, null, 2));
            return sock.sendMessage(from, { text: `🗑️ *STOCK ELIMINADO*\n\nNúmero ${numero} borrado.` }, { quoted: msg });
        }

        // --- MODO PÚBLICO: LISTAR (#number list) ---
        if (action === 'list') {
            const stock = loadStock();
            const ladas = Object.keys(stock);
            
            if (ladas.length === 0) return sock.sendMessage(from, { text: styleText('📦 El almacén está vacío. Vuelve mañana.') }, { quoted: msg });

            let txt = `📦 *STOCK DISPONIBLE*\n\n`;
            ladas.forEach(lada => {
                txt += `🔹 *${lada}*: ${stock[lada].length} números\n`;
            });
            txt += `\n_Precio: 2 Millones por número._`;
            
            return sock.sendMessage(from, { text: txt }, { quoted: msg });
        }

        // --- MODO COMPRA (Usuarios normales) ---
        // 1. REGLA DE PRIVACIDAD
        if (isGroup) {
            return sock.sendMessage(from, { 
                text: `🕵️ *NEGOCIOS TURBIOS*\n\n@${sender.split('@')[0]}, esto no se hace en público.\nEscríbeme al privado.\n_Las ratas del grupo te robarán el código._`,
                mentions: [sender]
            }, { quoted: msg });
        }

        const prefijo = args[0]; // Puede ser +1, +52, etc.
        if (!prefijo) {
            return sock.sendMessage(from, { 
                text: `⚠️ ${styleText("Uso incorrecto.")}\n\n🛒 Comprar: #number +1\n📋 Ver stock: #number list\n👮 Admin: #number add/del` 
            }, { quoted: msg });
        }

        // 2. SISTEMA DE COBRO
        if (!global.db.economy[sender]) global.db.economy[sender] = { balance: 0 };
        
        const precio = 2000000;
        const saldoActual = global.db.economy[sender].balance;

        if (saldoActual < precio) {
            return sock.sendMessage(from, { 
                text: `💸 *FONDOS INSUFICIENTES*\n\nCuesta: *${formatMoney(precio)} Pendus*\nTienes: *${formatMoney(saldoActual)} Pendus*\n\n_Vete a trabajar (#work)._` 
            }, { quoted: msg });
        }

        // 3. STOCK
        const stock = loadStock();
        if (!stock[prefijo] || stock[prefijo].length === 0) {
            return sock.sendMessage(from, { text: `❌ *AGOTADO:* No hay números con lada "${prefijo}".` }, { quoted: msg });
        }

        // 4. TRANSACCIÓN
        global.db.economy[sender].balance -= precio;
        saveDatabase('economy'); 

        const numerosDisponibles = stock[prefijo];
        // Seleccionar y BORRAR del stock para no vender el mismo dos veces
        const indexGanador = Math.floor(Math.random() * numerosDisponibles.length);
        const numeroGanador = numerosDisponibles[indexGanador];

        // Lo quitamos del array (Venta única)
        stock[prefijo].splice(indexGanador, 1);
        if (stock[prefijo].length === 0) delete stock[prefijo];
        
        fs.writeFileSync(numerosPath, JSON.stringify(stock, null, 2));

        const textoRespuesta = `📱 *NÚMERO VIRTUAL: ${prefijo}*\n` +
                               `💸 _Costo: ${formatMoney(precio)} (Pagado)_\n` +
                               `⚠️ _Se autodestruirá en 60s_\n\n` +
                               `📞 *Número:* \`${numeroGanador.trim()}\`\n\n` +
                               `🔐 *¿CÓDIGO SMS?*\n` +
                               `👉 *Habla con +505 8740 5690 (Jairo)*\nDile que vienes de parte del Bot.\n` +
                               `_Él tiene los códigos. Apúrate._`;

        const sentMsg = await sock.sendMessage(from, { 
            text: textoRespuesta,
            contextInfo: {
                externalAdReply: {
                    title: "💎 Compra Exitosa",
                    body: "Stock descontado.",
                    thumbnailUrl: "https://cdn-icons-png.flaticon.com/512/3064/3064197.png", 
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