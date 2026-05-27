const {SlashCommandBuilder} = require('discord.js')
const productSchema = require('../Schemas/product')

module.exports = {
    ownerOnly : true,
    cooldown : 0,
    data : new SlashCommandBuilder()
    .setName('updatefile')
    .setDescription('Change the file linked to a product.')
    .addStringOption(option => option.setName('product_name').setDescription('The name of the product you wish to update.').setRequired(true))
    .addAttachmentOption(option => option.setName('file').setDescription('The new file you wish to add.').setRequired(true)),

    async execute(interaction) {
        try {
            const name = interaction.options.get('product_name').value
            const AttachmentObject = interaction.options.get('file').attachment
            const doc = await productSchema.findOne({name : name})
            if (!doc) {
                await interaction.reply({content : `The mentioned product doesn't exist.`,ephemeral : true})
                return
            }
            console.log(AttachmentObject)
            doc.fileUrl = AttachmentObject.attachment
            await doc.save()
            interaction.reply({content : `Successfully updated product ${name}`,ephemeral : true})
        } catch (err) {interaction.reply({content : `Something wen't wrong while updating.`,ephemeral : true}); console.log(err)}
    }
}