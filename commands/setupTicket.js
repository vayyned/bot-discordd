const { MessageEmbed, MessageActionRow, MessageButton } = require('discord.js');

module.exports = {
    name: 'setup-ticket',
    run: async (message) => {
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

        const sent = await message.channel.send({ embeds: [embed], components: [botones] });
        try {
            await sent.pin();
        } catch {
            // Ignorar si no tiene permiso de pin
        }

        message.reply('✅ Mensaje de tickets enviado y fijado (si tengo permiso).');
    }
};
