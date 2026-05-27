const {SlashCommandBuilder,AttachmentBuilder} = require('discord.js')
const userSchema = require('../Schemas/user')
const productSchema = require('../Schemas/product')

module.exports = {
    cooldown : 15, // Seconds
    data : new SlashCommandBuilder()
    .setName('retrieve')
    .setDescription('Sends you the product file.')
    .addStringOption(option => option.setName('product_name').setDescription('The name of the product.').setRequired(true)),

    async execute(interaction) {
        try {
            const name = interaction.options.get('product_name').value
            const productDoc = await productSchema.findOne({name : name})
            const userDoc = await userSchema.findOne({discordUserId : interaction.user.id})
            if (!productDoc) {
                await interaction.reply({content : `The mentioned product doesn't exist.`,ephemeral : true})
                return
            }
            if (!userDoc.boughtProducts.includes(productDoc.id)) {
                await interaction.reply({content : `You do not have access to product ${name}`,ephemeral : true})
                return
            }
            const attachment = new AttachmentBuilder()
            .setName(`${productDoc.id}.rbxm`)
            .setFile(`../ProTech/products/${productDoc.id}.rbxm`)

            interaction.reply({content : ` `,ephemeral : true, files : [attachment]})
            interaction.client.cooldownCollection.get(interaction.commandName).set(interaction.user.id,Math.floor(Date.now() / 1000)+this.cooldown)
        } catch (err) {
            await interaction.reply({content : `Something wen't wrong.`,ephemeral : true})
            console.log(err)
        }

    }
}