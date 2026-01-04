// Colores ANSI para la terminal
const colors = {
    reset: "\x1b[0m",
    bright: "\x1b[1m",
    red: "\x1b[31m",
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
    cyan: "\x1b[36m",
    magenta: "\x1b[35m"
};

const timestamp = () => {
    const now = new Date();
    return `[${now.toLocaleTimeString()}]`;
};

module.exports = {
    // Log normal de comando
    cmd: (cmd, user, id) => {
        console.log(
            `${colors.cyan}${timestamp()} 🎮 [CMD]${colors.reset} ${colors.bright}${cmd}${colors.reset} | ${colors.yellow}${user}${colors.reset} (${id})`
        );
    },
    // Log de error
    error: (cmd, err) => {
        console.error(
            `${colors.red}${timestamp()} 💀 [ERROR]${colors.reset} en ${colors.bright}${cmd}${colors.reset}: ${err}`
        );
    },
    // Log de sistema
    sys: (msg) => {
        console.log(`${colors.magenta}${timestamp()} ⚙️ [SYSTEM]${colors.reset} ${msg}`);
    }
};