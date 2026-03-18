require("dotenv").config();
const { Client, Intents } = require("discord.js");
const fs = require("fs");
const path = require("path");

const client = new Client({ 
    intents: [
        Intents.FLAGS.GUILDS,
        Intents.FLAGS.GUILD_MESSAGES,
        Intents.FLAGS.MESSAGE_CONTENT
    ]
});

const commands = new Map();
const usuariosCreando = new Map();

// Cargar comandos
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    commands.set(command.name, command);
    console.log(`✅ Comando cargado: ${command.name}`);
}

client.on("clientReady", async () => {
    console.log(`Bot conectado como ${client.user.tag}`);

    // Restablecer panel de tickets si ya había uno configurado
    const ticketCommand = commands.get('ticket');
    if (ticketCommand && ticketCommand.loadConfig && ticketCommand.createSetupMessage) {
        const config = ticketCommand.loadConfig();

        if (config.channelId) {
            const channel = await client.channels.fetch(config.channelId).catch(() => null);
            if (channel && channel.isText()) {
                const exists = await channel.messages.fetch(config.messageId).then(() => true).catch(() => false);
                if (!exists) {
                    console.log('🔧 Mensaje de tickets no encontrado, recreando...');
                    await ticketCommand.createSetupMessage(channel);
                }
            }
        }
    }
});

client.on("messageCreate", async (message) => {
    if (message.author.bot) return;
    
    const args = message.content.slice(1).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();
    
    // Verificar si es un comando
    if (message.content.startsWith("!")) {
        const command = commands.get(commandName);
        
        if (command) {
            try {
                await command.run(message, args, usuariosCreando);
            } catch (error) {
                console.error(error);
                message.reply("❌ Hubo un error al ejecutar el comando");
            }
        }
    }
    
    // Sistema de pasos para crear mensajes
    const crearCommand = commands.get('crear');
    if (crearCommand && crearCommand.crearMensaje) {
        await crearCommand.crearMensaje(message, usuariosCreando);
    }
    
    // Sistema de tickets
    const ticketCommand = commands.get('ticket');
    if (ticketCommand && ticketCommand.crearTicket) {
        await ticketCommand.crearTicket(message, usuariosCreando, client);
    }
});

// Manejar interacciones de botones
client.on("interactionCreate", async (interaction) => {
    if (!interaction.isButton()) return;

    const ticketCommand = commands.get('ticket');
    
    if (interaction.customId.startsWith('ticket_')) {
        if (ticketCommand && ticketCommand.manejarBoton) {
            await ticketCommand.manejarBoton(interaction, client);
        }
    }
    
    if (interaction.customId === 'cerrar_ticket') {
        if (ticketCommand && ticketCommand.cerrarBoton) {
            await ticketCommand.cerrarBoton(interaction, client);
        }
    }
});

client.login(process.env.DISCORD_TOKEN);
