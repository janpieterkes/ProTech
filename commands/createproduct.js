const {SlashCommandBuilder} = require('discord.js')
const productSchema = require('../Schemas/product')
const userSchema = require('../Schemas/user')
const request = require('request')
const fs = require('fs')

module.exports = {
    ownerOnly : true,
    cooldown : 0, // Seconds
    data : new SlashCommandBuilder()
    .setName('createproduct')
    .setDescription('Creates a new product.')
    .addStringOption(option => option.setName('name').setDescription('The name you wish to give the product.').setRequired(true))
    .addStringOption(option => option.setName('description').setDescription('The description of the product that shows in the HUB.').setRequired(true))
    .addNumberOption(option => option.setName('developer_product_id').setDescription('The Roblox dev product ID.').setRequired(true))
    .addAttachmentOption(option => option.setName('file').setDescription('The file you wish to link to this product.').setRequired(true))
    .addStringOption(option => option.setName('image_id').setDescription('The Roblox image ID of the icon that shows in the HUB. This is optional.')),

    async execute(interaction) {

        const name = interaction.options.get('name').value
        const description = interaction.options.get('description').value
        const id = interaction.options.get('developer_product_id').value
        const AttachmentObject = interaction.options.get('file').attachment
        const imageId = interaction.options.get('image_id')

        try {
            const user = await userSchema.findOne({discordUserId : interaction.user.id})
            if (!user) {
                await interaction.reply({content : `Please link your account before using this command.`,ephemeral : true})
                return
            }
            if (await productSchema.findOne({id : id})) {
                await interaction.reply({content : `A different product is already linked to ID: ${id}`,ephemeral : true})
                return
            }
            
            const wr = await fs.createWriteStream(__dirname + `/../products/${id}.rbxm`)
            request.get(AttachmentObject.attachment).pipe(wr)
            wr.on('end',() => {
                wr.end()
            })
            
            const product = new productSchema({
                name : name,
                description : description,
                id : id,
                creatorDiscordId : interaction.user.id
            })
            if (imageId) {
                product.iconImageId = imageId.value
            }

            product.save()
            const creator = await userSchema.findOne({discordUserId : interaction.user.id})
            creator.boughtProducts.push(product.id)
            await creator.save()
            interaction.reply({content : `Successfully created product : ${name}`,ephemeral : true})

        } catch (err) {interaction.reply({content : `Something wen't wrong please try again later.`,ephemeral : true}); console.log(err)}
    }
}