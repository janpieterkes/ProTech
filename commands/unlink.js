const {SlashCommandBuilder} = require('discord.js')
const userSchema = require('../Schemas/user')

module.exports = {
    cooldown : 120, // Seconds!
    data : new SlashCommandBuilder()
    .setName('unlink')
    .setDescription('Unlinks the Roblox account from your Discord account. This allows you to change the linked account.'),

    async execute(interaction) {
        const cooldownCollection = interaction.client.cooldownCollection
        const cooldownsForCmd = cooldownCollection.get(interaction.commandName)

        const userResult = await userSchema.findOne({discordUserId : interaction.user.id})
        if (userResult && userResult.robloxUserId != 0) {
            userSchema.updateOne({discordUserId : interaction.user.id},{robloxUserId : 0}).then(async () => {
                await interaction.reply({content : `Successfully unlinked account with ID: ${userResult.robloxUserId}`})
            })


        } else await interaction.reply({content : `There is no Roblox account linked to this Discord account.`})
        
        let now = Math.floor(Date.now() /1000)
        cooldownsForCmd.set(interaction.user.id,this.cooldown+now)
    }
}