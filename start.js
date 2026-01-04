const { spawn } = require('child_process');
const path = require('path');

// Función para iniciar el caos
function start() {
    console.log('\x1b[36m%s\x1b[0m', '--- INVOCANDO AL BOT DESDE EL INFIERNO ---');
    
    // Spawn: Crea un proceso hijo (el bot real)
    const args = [path.join(__dirname, 'index.js'), ...process.argv.slice(2)];
    const child = spawn(process.argv[0], args, {
        stdio: ['inherit', 'inherit', 'inherit', 'ipc']
    });

    // Si el bot muere (código de salida o cierre), lo revivimos
    child.on('close', (code) => {
        console.log('\x1b[31m%s\x1b[0m', `[SYSTEM] El bot murió con código: ${code}`);
        console.log('\x1b[33m%s\x1b[0m', `[SYSTEM] Resucitando en 3 segundos...`);
        
        // Evitamos bucles de muerte instantánea dando un respiro de 3s
        setTimeout(() => {
            start();
        }, 3000);
    });

    // Si el bot pide reiniciarse (opcional, por si añades comandos de restart)
    child.on('message', (data) => {
        if (data === 'reset') {
            console.log('Reiniciando a petición del bot...');
            child.kill();
            start();
        }
    });
}

start();