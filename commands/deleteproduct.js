const {SlashCommandBuilder} = require('discord.js')
const productSchema = require('../Schemas/product')
const userSchema = require('../Schemas/user')

module.exports = {
    ownerOnly : true,
    cooldown : 0,
    data : new SlashCommandBuilder()
    .setName('deleteproduct')
    .setDescription('Deletes a product.')
    .addStringOption(option => option.setName('name').setDescription('The name of the product you wish to delete.').setRequired(true)),

    async execute(interaction) {
        try {
            const name = interaction.options.get('name').value
            const product = await productSchema.findOne({name : name})
            let count = 0

            if (!product) {
                await interaction.reply({content : `The mentioned product doesn't exist.`,ephemeral : true})
                return
            }

            await interaction.reply({content : `Deleting... (this may take a minute).`})

            for (const user of (await userSchema.find({}))) {
                if (user.boughtProducts.includes(product.id)) {
                    user.boughtProducts.splice(user.boughtProducts.indexOf(product.id))
                    user.save()
                    count += 1
                }
            }

            await product.deleteOne()
            await interaction.editReply({content : `Successfully deleted ${name} and remove it from ${count} account(s).`,ephemeral : true})

       } catch (err) {
            await interaction.reply({content : `Something wen't wrong.`,ephemeral : true})
            console.log(err)
        }
    }
}