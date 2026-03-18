const { MessageEmbed, MessageButton, MessageActionRow } = require('discord.js');
const fs = require('fs');
const path = require('path');

const ticketsActivos = new Map();
const configPath = path.join(__dirname, '..', 'ticketConfig.json');

const defaultConfig = {
    channelId: null,
    messageId: null
};

function saveConfig(config) {
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

function loadConfig() {
    if (!fs.existsSync(configPath)) return { ...defaultConfig };
    try {
        return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    } catch {
        return { ...defaultConfig };
    }
}

async function createSetupMessage(channel) {
    const embed = new MessageEmbed()
        .setTitle('🎟️ Tickets - EGO STORE')
        .setColor('#5A189A')
        .setDescription('Haz click en el botón según el tipo de ticket que necesites. El ticket se abrirá en un canal privado automáticamente.')
        .setFooter('Puedes borrar este mensaje cuando quieras, el sistema seguirá funcionando con el botón.');

    const botones = new MessageActionRow().addComponents(
        new MessageButton().setCustomId('ticket_compra').setLabel('🛒 Compra').setStyle('SUCCESS'),
        new MessageButton().setCustomId('ticket_bug').setLabel('🐛 Bug').setStyle('DANGER'),
        new MessageButton().setCustomId('ticket_duda').setLabel('❓ Duda').setStyle('PRIMARY')
    );

    const sent = await channel.send({ embeds: [embed], components: [botones] });
    try {
        await sent.pin();
    } catch {
        // No importa si no tiene permiso para pinear
    }

    const config = loadConfig();
    config.channelId = channel.id;
    config.messageId = sent.id;
    saveConfig(config);

    return sent;
}

module.exports = {
    name: 'ticket',
    run: async (message, args) => {
        await createSetupMessage(message.channel);
        message.reply('✅ Panel de tickets creado.');
    },
    
    crearTicket: async (message, usuariosCreando, client) => {
        // (mantiene la lógica previa, no se modifica)
        if (usuariosCreando.has(message.author.id)) {
            const datos = usuariosCreando.get(message.author.id);
            
            if (datos.step === 0) {
                const tipo = message.content.toLowerCase();
                
                if (["compra", "bug", "duda"].includes(tipo)) {
                    datos.tipo = tipo;
                    
                    // Crear canal privado para el ticket
                    try {
                        const guild = message.guild;
                        const ticketId = `${tipo}-${message.author.id}-${Date.now()}`;
                        
                        const canal = await guild.channels.create(`ticket-${message.author.username}`, {
                            type: 'GUILD_TEXT',
                            parent: null,
                            permissionOverwrites: [
                                {
                                    id: guild.id,
                                    deny: ['VIEW_CHANNEL']
                                },
                                {
                                    id: message.author.id,
                                    allow: ['VIEW_CHANNEL', 'SEND_MESSAGES', 'READ_MESSAGE_HISTORY']
                                }
                            ]
                        });

                        // Mensaje en el nuevo canal
                        const embedTicket = new MessageEmbed()
                            .setTitle(`🎟️ Ticket - ${tipo.toUpperCase()}`)
                            .setColor("#5A189A")
                            .setDescription(`**Usuario:** ${message.author}\n**Tipo:** ${tipo.toUpperCase()}`)
                            .setFooter("El staff pronto responderá tu ticket");

                        const botonesCerrar = new MessageActionRow()
                            .addComponents(
                                new MessageButton()
                                    .setCustomId('cerrar_ticket')
                                    .setLabel('❌ Cerrar Ticket')
                                    .setStyle('DANGER')
                            );

                        await canal.send({ embeds: [embedTicket], components: [botonesCerrar] });
                        
                        // Guardar datos del ticket
                        datos.canalTicket = canal.id;
                        datos.step = 1;
                        
                        message.reply(`✅ Ticket creado: ${canal}`);
                        await canal.send(`${message.author}, describe tu problema o pregunta:`);
                        
                    } catch (error) {
                        console.error(error);
                        message.reply("❌ Error al crear el ticket. Verifica los permisos del bot.");
                        usuariosCreando.delete(message.author.id);
                    }
                } else {
                    message.reply("❌ Responde con: **compra**, **bug**, o **duda**");
                }
            }
            else if (datos.step === 1 && message.channel.id === datos.canalTicket) {
                // El usuario escribió su problema
                const embedDescripcion = new MessageEmbed()
                    .setTitle("📝 Descripción recibida")
                    .setColor("#5A189A")
                    .setDescription(message.content)
                    .setFooter("El staff pronto revisará tu ticket");

                await message.channel.send({ embeds: [embedDescripcion] });
                
                // Marca como completado
                datos.step = 2;
                
                return true;
            }
        }
        return false;
    },

    manejarBoton: async (interaction, client) => {
        const usuario = interaction.user;
        const guild = interaction.guild;
        
        if (!interaction.customId.startsWith('ticket_')) return;

        const tipo = interaction.customId.replace('ticket_', '');
        
        // Verificar si el usuario ya tiene un ticket abierto
        if (ticketsActivos.has(usuario.id)) {
            await interaction.reply({ content: "❌ Ya tienes un ticket abierto", ephemeral: true });
            return;
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            // Crear canal privado para el ticket
            const canal = await guild.channels.create(`ticket-${usuario.username}`, {
                type: 'GUILD_TEXT',
                parent: null,
                permissionOverwrites: [
                    {
                        id: guild.id,
                        deny: ['VIEW_CHANNEL']
                    },
                    {
                        id: usuario.id,
                        allow: ['VIEW_CHANNEL', 'SEND_MESSAGES', 'READ_MESSAGE_HISTORY']
                    }
                ]
            });

            if (!canal) {
                await interaction.editReply('❌ Error: No se pudo crear el canal. Verifica permisos del bot.');
                return;
            }

            // Guardar ticket activo
            ticketsActivos.set(usuario.id, { canalId: canal.id, tipo: tipo });

            // Mensaje en el nuevo canal
            const embedTicket = new MessageEmbed()
                .setTitle(`🎟️ Ticket - ${tipo.toUpperCase()}`)
                .setColor("#5A189A")
                .setDescription(`**Usuario:** ${usuario}\n**Tipo:** ${tipo.toUpperCase()}\n\nDescribe tu problema o pregunta abajo.`)
                .setFooter("El staff pronto responderá");

            const botonesCerrar = new MessageActionRow()
                .addComponents(
                    new MessageButton()
                        .setCustomId('cerrar_ticket')
                        .setLabel('❌ Cerrar Ticket')
                        .setStyle('DANGER')
                );

            await canal.send({ embeds: [embedTicket], components: [botonesCerrar] });
            await interaction.editReply(`✅ Ticket creado: ${canal}`);

        } catch (error) {
            console.error('Error creando ticket:', error);
            await interaction.editReply('❌ Error al crear el ticket. Verifica permisos del bot y que el canal no esté limitado.');
            ticketsActivos.delete(usuario.id);
        }
    },

    cerrarBoton: async (interaction, cliente) => {
        if (interaction.customId !== 'cerrar_ticket') return;

        if (!interaction.channel.name.includes('ticket')) {
            await interaction.reply({ content: "❌ Este comando solo funciona en canales de ticket", ephemeral: true });
            return;
        }

        await interaction.reply('⏳ Cerrando ticket...');
        try {
            // Recuperar datos del ticket
            const usuarioId = Array.from(ticketsActivos.entries())
                .find(([_, data]) => data.canalId === interaction.channel.id)?.[0];

            const ticketData = usuarioId ? ticketsActivos.get(usuarioId) : null;
            const tipo = ticketData?.tipo || 'general';

            // Construir transcript del canal
            const messages = await interaction.channel.messages.fetch({ limit: 100 });
            const ordered = Array.from(messages.values()).reverse();
            const transcriptLines = ordered.map(m => {
                const time = new Date(m.createdTimestamp).toISOString();
                const author = `${m.author.username}#${m.author.discriminator}`;
                const content = m.content || '';
                const attachments = m.attachments.size > 0 ? ` [Attachments: ${m.attachments.map(a => a.url).join(', ')}]` : '';
                return `[${time}] ${author}: ${content}${attachments}`;
            });
            const transcriptText = transcriptLines.join('\n');

            // Encontrar o crear canal de transcripción
            const transcriptName = `transcript-${tipo}`;
            let transcriptChannel = interaction.guild.channels.cache.find(c => c.name === transcriptName && c.type === 'GUILD_TEXT');
            if (!transcriptChannel) {
                transcriptChannel = await interaction.guild.channels.create(transcriptName, {
                    type: 'GUILD_TEXT',
                    permissionOverwrites: [
                        {
                            id: interaction.guild.id,
                            deny: ['SEND_MESSAGES']
                        }
                    ]
                });
            }

            // Enviar transcript como embed y archivo
            const buffer = Buffer.from(transcriptText, 'utf-8');
            const embedTranscript = new MessageEmbed()
                .setTitle(`📄 Transcripción del ticket (${tipo.toUpperCase()})`)
                .setColor('#5A189A')
                .setDescription(transcriptLines.slice(0, 20).join('\n'))
                .setFooter('Archivo adjunto contiene todo el historial');
            const creadorTag = ticketData && ticketData.creadorTag ? ticketData.creadorTag : 'Usuario desconocido';
            const creadorId = usuarioId ? `<@${usuarioId}>` : 'Usuario';
            await transcriptChannel.send({
                content: `Transcripción de ${creadorId} (${creadorTag})`,
                embeds: [embedTranscript],
                files: [{ attachment: buffer, name: `ticket-${usuarioId || 'desconocido'}-${Date.now()}.txt` }]
            });

            // Limpiar y eliminar canal
            if (usuarioId) ticketsActivos.delete(usuarioId);
            await new Promise(resolve => setTimeout(resolve, 2000));
            await interaction.channel.delete();
        } catch (error) {
            console.error('Error al cerrar el ticket:', error);
            await interaction.followUp('❌ Error al cerrar el ticket. Verifica permisos del bot.');
        }
    },

    createSetupMessage,
    loadConfig
};


