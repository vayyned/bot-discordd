module.exports = {
    name: 'closeticket',
    run: async (message, args) => {
        // Verificar si está en un canal de ticket
        if (!message.channel.name.includes('ticket')) {
            message.reply("❌ Este comando solo funciona en canales de ticket");
            return;
        }

        const embed = new (require('discord.js').MessageEmbed)()
            .setTitle("🔒 Ticket Cerrado")
            .setColor("#FF0000")
            .setDescription(`Este ticket fue cerrado por ${message.author.username}`);

        await message.channel.send({ embeds: [embed] });

        try {
            await new Promise(resolve => setTimeout(resolve, 2000));
            await message.channel.delete();
        } catch (error) {
            console.error(error);
            message.reply("❌ Error al cerrar el ticket");
        }
    }
};
