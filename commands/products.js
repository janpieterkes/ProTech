const {SlashCommandBuilder,EmbedBuilder,ButtonBuilder,ActionRowBuilder,ButtonStyle,ComponentType} = require('discord.js')
const productSchema = require('../Schemas/product')

module.exports = {
    cooldown : 150, // Seconds
    data : new SlashCommandBuilder()
    .setName('products')
    .setDescription('Returns a list of all created products.'),

    handlePage(array) {
        let nameString = ''
        for (const doc of array) {
            nameString += `**Name:** ${doc.name}`
            nameString += ` **ID:** ${doc.id}`
            nameString += '\n'
        }
        if (nameString === '') {
            nameString = 'None'
        }
        return nameString
    },

    async execute(interaction) {
        try {
            const cooldownsForCmd = interaction.client.cooldownCollection.get(interaction.commandName)
            const docArray = await productSchema.find({})
            let currentPage = false
            const pages = []

            if (docArray.length !== 0) {
                while (docArray.length > 0) {
                    let array = docArray.splice(0,10)
                    pages.push(array)
                }
                currentPage = 0
            }

            let nameString = this.handlePage(pages[0])

            const embed = new EmbedBuilder()
            .setFooter({text : `Page 1 of ${pages.length}`})
            .setTitle('Products')
            .addFields(
                {name : ' ', value : nameString}
            )
            .setColor('#ff004d')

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
            
            cooldownsForCmd.set(interaction.user.id,Math.floor(Date.now() / 1000)+this.cooldown)
            const InteractionResponse = await interaction.reply({content : '',embeds : [embed],ephemeral : true,components : [row]})

            if (currentPage === 0 && pages.length > 1) {
                const collector = InteractionResponse.createMessageComponentCollector({componentType : ComponentType.Button, time : 120000})

                collector.on('collect',async buttonInteraction => {

                    if (buttonInteraction.customId === 'forwardButton') {
                        currentPage ++
                        nameString = this.handlePage(pages[currentPage])

                        if (currentPage === pages.length -1) {
                            forwardButton.setDisabled(true)
                            previousButton.setDisabled(false)
                        } else {forwardButton.setDisabled(false); previousButton.setDisabled(false)}

                    } else if (buttonInteraction.customId === 'previousButton') {
                        currentPage --
                        nameString = this.handlePage(pages[currentPage])

                        if (currentPage === 0) {
                            previousButton.setDisabled(true)
                            forwardButton.setDisabled(false)
                        } else {forwardButton.setDisabled(false); previousButton.setDisabled(false)}
                    }

                    const newEmbed = new EmbedBuilder()
                    .setFooter({text : `Page ${currentPage + 1} of ${pages.length}`})
                    .setTitle('Products')
                    .addFields(
                       {name : ' ', value : nameString}
                    )
                    .setColor('#ff004d')
                    buttonInteraction.deferUpdate()
                    await interaction.editReply({content : '',embeds : [newEmbed],ephemeral : true,components : [row]})

                })

            }
        } catch (err) {
            console.log(err)
            await interaction.reply({content : `Something wen't wrong.`,ephemeral : true})
        }
    } 
}