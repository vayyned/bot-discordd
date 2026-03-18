module.exports = {
    name: 'hello',
    run: async (message) => {
        message.reply(`¡Hola ${message.author.username}! 👋`);
    }
};
