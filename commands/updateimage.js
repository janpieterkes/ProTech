const {SlashCommandBuilder} = require('discord.js')
const productSchema = require('../Schemas/product')

module.exports = {
    ownerOnly : true,
    cooldown : 0,
    data : new SlashCommandBuilder()
    .setName('updateimage')
    .setDescription('Updates the image in the HUB of a product.')
    .addStringOption(option => option.setName('product_name').setDescription('The name of the product you wish to edit.').setRequired(true))
    .addStringOption(option => option.setName('image_id').setDescription('The Roblox image ID of the icon that shows in the HUB.').setRequired(true)),

    async execute(interaction) {
        try {
            const name = interaction.options.get('product_name').value
            const doc = await productSchema.findOne({name : name})
            if (!doc) {
                await interaction.reply({content : `The mentioned product does not exist!`,ephemeral : true})
                return
            }
            doc.iconImageId = await interaction.options.get('image_id').value
            await doc.save()
            await interaction.reply({content :`Successfully updated ${doc.name}`,ephemeral : true})
        } catch (err) {
            await interaction.reply({content : `Something wen't wrong.`,ephemeral : true})
            console.log(err)
        }
    }
}