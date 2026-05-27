const {SlashCommandBuilder} = require('discord.js')
const productSchema = require('../Schemas/product')
const userSchema = require('../Schemas/user')

module.exports = {
    ownerOnly : true,
    cooldown : 0, // Seconds
    data : new SlashCommandBuilder()
    .setName('removelicense')
    .setDescription(`Removes a product from a user's owned products`)
    .addUserOption(option => option.setName('user').setDescription('The user who should get the product.').setRequired(true))
    .addStringOption(option => option.setName('product_name').setDescription('The name of the product you wish to add.').setRequired(true)),

    async execute(interaction) {
        try {
            const userOption = interaction.options.get('user')
            const productName = interaction.options.get('product_name').value
            const productDoc = await productSchema.findOne({name : productName})
            const userDoc = await userSchema.findOne({discordUserId : userOption.user.id})

            if (!userDoc |! productDoc) {
                await interaction.reply({content : `The mentioned user doesn't have an account linked or the mentioned product doesn't exist.`,ephemeral : true})
                return
            }

            if (!userDoc.boughtProducts.includes(productDoc.id)) {
                await interaction.reply({content : `The mentioned user doesn't own ${productDoc.name}.`,ephemeral : true})
                return
            }

            userDoc.boughtProducts.splice(userDoc.boughtProducts.indexOf(productDoc.id))
            await userDoc.save()
            interaction.reply({content : `Successfully removed license ${productDoc.name}.`})

        } catch (err) {
            await interaction.reply({content : `Something wen't wrong.`,ephemeral : true})
            console.log(err)
        }
    }
}