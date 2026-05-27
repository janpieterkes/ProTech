const {SlashCommandBuilder} = require('discord.js')
const productDb = require('../Schemas/product')
const request = require('request')
const fs = require('fs')

module.exports = {
    ownerOnly : true,
    data : new SlashCommandBuilder()
    .setName('update_product')
    .setDescription('This is a special command intended to update a product after the big change.')
    .addStringOption(option => option.setName('product_name').setDescription('The name of the product you wish to update.').setRequired(true))
    .addAttachmentOption(option => option.setName('file').setDescription('The file you wish to link to this product.').setRequired(true)),

    async execute(interaction) {
        try {
            const attachmentURL = interaction.options.get('file').attachment.attachment
            const name = interaction.options.get('product_name').value
            const oldDoc = await productDb.findOne({name : name})
            
            if (!oldDoc) {
                await interaction.reply({content : `The mentioned product doesn't exist.`,ephemeral : true})
                return
            }

            const newDoc = new productDb({
                id : oldDoc.id,
                name : name,
                description : oldDoc.description,
                creatorDiscordId : oldDoc.creatorDiscordId
            })

            const wr = await fs.createWriteStream(__dirname + `/../products/${oldDoc.id}.rbxm`)
            request.get(attachmentURL).pipe(wr)
            wr.on('end',() => {
                wr.end()
            })

            if (oldDoc.iconImageId) {
                newDoc.iconImageId = oldDoc.iconImageId
            }

            await oldDoc.deleteOne()
            newDoc.save()

            interaction.reply({content : `Successfully updated product ${name}`,ephemeral : true})

        } catch(err) {console.log(err)}
    }
}