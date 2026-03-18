const { MessageEmbed } = require('discord.js');

module.exports = {
    name: 'catalogo',
    run: async (message) => {
        const embed = new MessageEmbed()
            .setTitle("📦 CATÁLOGO - EGO STORE")
            .setColor("#5A189A")
            .setDescription("Bienvenido a nuestra tienda. Estos son nuestros productos disponibles:")
            .addField("👕 Producto 1", "Descripción aquí - **$10.00**", false)
            .addField("👕 Producto 2", "Descripción aquí - **$15.00**", false)
            .addField("👕 Producto 3", "Descripción aquí - **$20.00**", false)
            .setFooter("Reacciona con ❤️ para comprar")
            .setTimestamp();
        
        message.channel.send({ embeds: [embed] });
    }
};
