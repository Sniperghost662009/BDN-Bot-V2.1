const fs = require('fs');
const path = require('path');

// Mapeo de archivos
const files = {
    economy: path.join(process.cwd(), 'economy.json'),
    timers: path.join(process.cwd(), 'timers.json'),
    users: path.join(process.cwd(), 'profiles.json'),
    mods: path.join(process.cwd(), 'mods.json') // <--- Archivo de mods
};

// Inicialización de memoria volátil
global.db = {
    economy: {},
    timers: {},
    users: {},
    mods: [] // <--- Array vacío por defecto
};

// --- FUNCIÓN PARA CARGAR DATOS (LA CURA DEL ALZHEIMER) ---
const loadDatabase = () => {
    try {
        // 1. Cargar Economía
        if (fs.existsSync(files.economy)) {
            global.db.economy = JSON.parse(fs.readFileSync(files.economy));
        } else {
            fs.writeFileSync(files.economy, JSON.stringify({}));
        }

        // 2. Cargar Timers
        if (fs.existsSync(files.timers)) {
            global.db.timers = JSON.parse(fs.readFileSync(files.timers));
        } else {
            fs.writeFileSync(files.timers, JSON.stringify({}));
        }

        // 3. Cargar Usuarios (Perfiles)
        if (fs.existsSync(files.users)) {
            global.db.users = JSON.parse(fs.readFileSync(files.users));
        } else {
            fs.writeFileSync(files.users, JSON.stringify({}));
        }

        // 4. Cargar Mods (ESTO ERA LO QUE FALTABA)
        if (fs.existsSync(files.mods)) {
            const modsData = JSON.parse(fs.readFileSync(files.mods));
            // Aseguramos que sea un array, si no, lo reseteamos para evitar crash
            global.db.mods = Array.isArray(modsData) ? modsData : [];
        } else {
            fs.writeFileSync(files.mods, JSON.stringify([]));
        }

    } catch (e) {
        console.error("🔥 Error crítico cargando base de datos:", e);
    }
};

// --- FUNCIÓN PARA GUARDAR DATOS ---
const saveDatabase = (type) => {
    try {
        if (type === 'economy') {
            fs.writeFileSync(files.economy, JSON.stringify(global.db.economy, null, 2));
        } 
        else if (type === 'timers') {
            fs.writeFileSync(files.timers, JSON.stringify(global.db.timers, null, 2));
        }
        else if (type === 'users') {
            fs.writeFileSync(files.users, JSON.stringify(global.db.users, null, 2));
        }
        else if (type === 'mods') {
            // Guardamos el array de mods
            fs.writeFileSync(files.mods, JSON.stringify(global.db.mods, null, 2));
        }
    } catch (e) {
        console.error(`❌ Error guardando ${type}:`, e);
    }
};

// Cargamos todo inmediatamente al iniciar
loadDatabase();

module.exports = {
    loadDatabase,
    saveDatabase
};