const fs = require('fs');
const path = require('path');

module.exports = {
    name: 'delchar',
    alias: ['borrar', 'delete'],
    category: 'Mod',
    desc: 'Borra un personaje de la existencia (Solo creador).',

    run: async (sock, msg, { args, esCreador, styleText, from }) => {
        if (!esCreador) {
            return sock.sendMessage(from, { text: styleText('❌ No tienes permiso para extinguir especies.') }, { quoted: msg });
        }

        const nombreInput = args.join(" ").trim();

        if (!nombreInput) {
            return sock.sendMessage(from, { text: `⚠️ ${styleText("Falta el nombre.")}\nEjemplo: #delchar Goku` }, { quoted: msg });
        }

        const dbPath = path.join(process.cwd(), 'personajes.json');
        if (!fs.existsSync(dbPath)) return sock.sendMessage(from, { text: styleText('📂 Base de datos vacía.') }, { quoted: msg });

        let personajes = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
        const index = personajes.findIndex(p => p.nombre.toLowerCase() === nombreInput.toLowerCase());

        if (index === -1) {
            return sock.sendMessage(from, { text: `❌ ${styleText("No encontrado:")} "${nombreInput}"` }, { quoted: msg });
        }

        const personajeBorrado = personajes[index];
        const safeName = personajeBorrado.nombre.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase(); 
        const rutaImagen = path.join(process.cwd(), 'files', `${safeName}.jpg`);

        let mensajeExtra = "";

        // Borrado de archivo físico
        try {
            if (fs.existsSync(rutaImagen)) {
                fs.unlinkSync(rutaImagen); 
                mensajeExtra = "\n🗑️ Imagen eliminada del caché.";
            } else {
                mensajeExtra = "\n(No tenía imagen en disco)";
            }
        } catch (e) {
            console.error("Error borrando imagen:", e);
            mensajeExtra = "\n⚠️ Error de permisos al borrar archivo.";
        }

        // Borrado de base de datos
        personajes.splice(index, 1);
        fs.writeFileSync(dbPath, JSON.stringify(personajes, null, 2));

        await sock.sendMessage(from, { 
            text: `💀 *${styleText("ELIMINADO")}*\n\n👤 *${personajeBorrado.nombre}* ha dejado de existir.${styleText(mensajeExtra)}` 
        }, { quoted: msg });
    }
};