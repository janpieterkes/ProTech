const {SlashCommandBuilder,EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, InteractionCollector, ComponentType} = require('discord.js')
const userSchema = require('../Schemas/user')
const productSchema = require('../Schemas/product')
const axios = require('axios').default

module.exports = {
    cooldown : 150, // Seconds!
    data : new SlashCommandBuilder()
    .setName('profile')
    .setDescription('Displays some information about the mentioned user.')
    .addUserOption(option => option.setName('user').setDescription('The user whose profile you wish to see.').setRequired(true)),

    async execute(interaction) {
        const cooldownsForCmd = interaction.client.cooldownCollection.get(interaction.commandName)
        const userOption = interaction.options.get('user')
        const document = await userSchema.findOne({discordUserId : userOption.user.id})

        if (document && document.robloxUserId != 0) {
            try {
                const userResponse = await axios.get(`https://users.roblox.com/v1/users/${document.robloxUserId}`)
                const thumbnailResponse = await axios.get(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${document.robloxUserId}&size=48x48&format=Png&isCircular=false`)
                const productsArray = []
                const pages = []
                let productString = 'None'
                let currentPage = false

                for (const id of document.boughtProducts) {
                    const product = await productSchema.findOne({id : id})
                    productsArray.push(product.name)
                }

                if (productsArray.length !== 0) {
                    while (productsArray.length > 0) {
                        let string = productsArray.splice(0,10).toString()
                        pages.push(string.replace(new RegExp(',','g'),'\n'))
                    }
                    productString = pages[0]
                    currentPage = 0
                }

                const embed = new EmbedBuilder()
                .setTitle(`Profile`)
                .setAuthor({name : userResponse.data.name, iconURL : thumbnailResponse.data.data[0].imageUrl})
                .setColor('#ff004d')
                .addFields(
                    {name : `Discord ID`, value : `${document.discordUserId}`,inline : true},
                    {name : 'Discord User', value : `<@${document.discordUserId}>`, inline : true},
                    {name : "Roblox ID", value : `${document.robloxUserId}`,inline : true},
                    {name : 'Owned Products', value : `${productString}`}
                )

                if (currentPage === 0 && pages.length > 1) {
                    embed.setFooter({text : `Page 1 of ${pages.length}`})

                    const forwardButton = new ButtonBuilder()
                    .setLabel('Next page')
                    .setCustomId('forwardButton')
                    .setStyle(ButtonStyle.Primary)

                    const previousButton = new ButtonBuilder()
                    .setLabel('Previous page')
                    .setCustomId('previousButton')
                    .setStyle(ButtonStyle.Primary)
                    .setDisabled(true)

                    const row = new ActionRowBuilder()
                    .addComponents([forwardButton,previousButton])

                    const InteractionResponse = await interaction.reply({content : ``,embeds : [embed],ephemeral : true,components : [row]})
                    const collector = InteractionResponse.createMessageComponentCollector({componentType : ComponentType.Button, time : 120000})


                    collector.on('collect',async buttonInteraction => {

                        if (buttonInteraction.customId === 'forwardButton') {
                            currentPage ++
                            productString = pages[currentPage]

                            if (currentPage === pages.length -1) {
                                forwardButton.setDisabled(true)
                                previousButton.setDisabled(false)
                            } else {forwardButton.setDisabled(false); previousButton.setDisabled(false)}

                        } else if (buttonInteraction.customId === 'previousButton') {
                            currentPage --
                            productString = pages[currentPage]

                            if (currentPage === 0) {
                                previousButton.setDisabled(true)
                                forwardButton.setDisabled(false)
                            } else {forwardButton.setDisabled(false); previousButton.setDisabled(false)}
                        }

                        const newEmbed = new EmbedBuilder()
                        .setFooter({text : `Page ${currentPage +1} of ${pages.length}`})
                        .setTitle(`Profile`)
                        .setAuthor({name : userResponse.data.name, iconURL : thumbnailResponse.data.data[0].imageUrl})
                        .setColor('#ff004d')
                        .addFields(
                            {name : `Discord ID`, value : `${document.discordUserId}`,inline : true},
                            {name : 'Discord User', value : `<@${document.discordUserId}>`, inline : true},
                            {name : "Roblox ID", value : `${document.robloxUserId}`,inline : true},
                            {name : 'Owned Products', value : `${productString}`}
                        )
                        buttonInteraction.deferUpdate()
                        await interaction.editReply({content : '',embeds : [newEmbed],ephemeral : true,components : [row]})

                    })

                } else {
                    await interaction.reply({content : ``,embeds : [embed],ephemeral : true})
                }


            } catch (err) {
                interaction.reply({content : `Something wen't wrong while loading the user's profile.`,ephemeral : true})
                console.log(err)
            }


        } else {
            interaction.reply({content : `This user is not verified :x:.`,ephemeral : true})
        }
        cooldownsForCmd.set(interaction.user.id,Math.floor(Date.now() / 1000)+this.cooldown)
    }
}