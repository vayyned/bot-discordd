const { MessageEmbed } = require('discord.js');

module.exports = {
    name: 'crear',
    run: async (message, args, usuariosCreando) => {
        usuariosCreando.set(message.author.id, { step: 0, channel: message.channel });
        
        const pasos = new MessageEmbed()
            .setTitle("📝 Crear Mensaje Personalizado")
            .setColor("#5A189A")
            .setDescription("Responde las siguientes preguntas para crear tu mensaje:\n\n")
            .addField("Paso 1", "¿En cuál canal quieres enviar el mensaje? (menciona el canal con #)", false);
        
        message.reply({ embeds: [pasos] });
    },
    crearMensaje: async (message, usuariosCreando) => {
        if (usuariosCreando.has(message.author.id)) {
            const datos = usuariosCreando.get(message.author.id);
            
            if (datos.step === 0) {
                // Obtener canal mencionado
                const canalMencionado = message.mentions.channels.first();
                if (canalMencionado) {
                    datos.canalDestino = canalMencionado;
                    datos.step = 1;
                    message.reply(`✅ Canal seleccionado: ${canalMencionado}. Ahora, ¿quieres un mensaje **simple** o un **embed** bonito?`);
                } else {
                    message.reply("❌ Por favor menciona un canal válido con # (ejemplo: #general)");
                }
            }
            else if (datos.step === 1) {
                const tipo = message.content.toLowerCase();
                if (tipo === "simple" || tipo === "embed") {
                    datos.tipo = tipo;
                    datos.step = 2;
                    message.reply("✅ Entendido. Ahora, ¿cuál es el **título** de tu mensaje?");
                } else {
                    message.reply("❌ Responde con **simple** o **embed**");
                }
            } 
            else if (datos.step === 2) {
                datos.titulo = message.content;
                datos.step = 3;
                message.reply("✅ Bien. Ahora, ¿cuál es la **descripción** o contenido?");
            } 
            else if (datos.step === 3) {
                datos.descripcion = message.content;
                
                if (datos.tipo === "simple") {
                    try {
                        await datos.canalDestino.send(`**${datos.titulo}**\n${datos.descripcion}`);
                        message.reply("✅ ¡Mensaje enviado!");
                        usuariosCreando.delete(message.author.id);
                    } catch (error) {
                        console.error(error);
                        message.reply("❌ Error al enviar el mensaje. Verifica los permisos del canal.");
                        usuariosCreando.delete(message.author.id);
                    }
                } else {
                    datos.step = 4;
                    message.reply("✅ Perfecto. Para terminar, ¿de qué **color** quieres el embed? (ejemplo: #5A189A)");
                }
            } 
            else if (datos.step === 4) {
                const color = message.content.includes("#") ? message.content : "#5A189A";
                
                const embed = new MessageEmbed()
                    .setTitle(datos.titulo)
                    .setColor(color)
                    .setDescription(datos.descripcion)
                    .setTimestamp();
                
                try {
                    await datos.canalDestino.send({ embeds: [embed] });
                    message.reply("✅ ¡Embed enviado!");
                    usuariosCreando.delete(message.author.id);
                } catch (error) {
                    console.error(error);
                    message.reply("❌ Error al enviar el mensaje. Verifica los permisos del canal.");
                    usuariosCreando.delete(message.author.id);
                }
            }
            return true;
        }
        return false;
    }
};
