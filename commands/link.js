const {SlashCommandBuilder,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle} = require('discord.js')
const axios = require('axios').default
const wordList = ['green','apple',"car","sky","blue","plane","desk","airport","guitar","charity","soup","piano","year","nature"]
const userSchema = require('../Schemas/user')
//https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${interaction.options.getString('roblox_username')}&size=420x420&format=Png&isCircular=false

module.exports = {
    cooldown : 300, //Seconds!
    data : 
    new SlashCommandBuilder()
    .setName('link')
    .setDescription('Links your Discord to you Roblox account. This allows you to make purchases in the HUB.')
    .addStringOption(option => option.setName('roblox_username').setDescription('Your username on roblox').setRequired(true)),
    
    async execute(interaction) {
        const users = await userSchema.findOne({discordUserId : interaction.user.id})
        
        if (users && users.robloxUserId != 0) {
            await interaction.reply({content : `There already is a Roblox account (ID: ${users.robloxUserId}), linked to this discord account.`,ephemeral : true})
            return
        }

        const robloxUsername = await interaction.options.get('roblox_username').value

        axios.post('https://users.roblox.com/v1/usernames/users',{usernames: [robloxUsername],excludebannedusers: true}).then(async (response) => {
            
            const cooldownCollection = interaction.client.cooldownCollection
            const cooldownsForCmd = cooldownCollection.get(interaction.commandName)

            if (response.data.data.length === 0) {
                await interaction.reply('Please enter a valid username.')
                return
            }


            const embed = new EmbedBuilder()
            .setTitle('How to verify')
            .setColor('#ff004d')
            .addFields(
                {name : 'Step 1', value : 'Go to your Roblox profile profile page.'},
                {name : 'Step 2', value : 'Click the edit icon next to "About" on your profile page.'},
                {name : 'Step 3', value : 'Paste the code mentioned at the top of this message into your about section and click save.'},
                {name : 'Final step', value : 'After you pasted the code into your about me section and saved it. Click the green verify button at the bottom of this message.'}
            )
            const button = new ButtonBuilder()
            .setStyle(ButtonStyle.Success)
            .setLabel('Verify')
            .setCustomId('verifyButton')

            const row = new ActionRowBuilder()
            .addComponents(button)
        
            let code = ""
            for (let i = 0; i < 6; i++) {
                const item = wordList[Math.floor(Math.random()*wordList.length)]
                if (i === 0) {
                code = code + item
                } else {
                code = code + ' '
                code = code + item
                }
            }

            interaction.reply({content : `Linking account : ${robloxUsername}\n**__Code__** : ${code}`,embeds : [embed],components : [row],ephemeral : false})
            interaction.client.activeCodeLinks.set(interaction.user.id,{code : code,robloxUserId : response.data.data[0].id})
            let now = Math.floor(Date.now() / 1000)
            cooldownsForCmd.set(interaction.user.id,now+this.cooldown)
        })
    },

    async verifyAccount(interaction) {
        const data = interaction.client.activeCodeLinks.get(interaction.user.id)
        if (!data) {
            await interaction.reply({content : `You don't have an active verification code. Please run the /link command to get one.`,ephemeral : true})
            return
        }
        try {
            const response = await axios.get(`https://users.roblox.com/v1/users/${data.robloxUserId}`)
            const userDesc = response.data.description
            const userResult = await userSchema.findOne({discordUserId : interaction.user.id})

            if (userDesc.includes(data.code)) {
                if (userResult) {
                    userResult.robloxUserId = data.robloxUserId
                    await userResult.save()
                } else {
                    const user = new userSchema({
                        robloxUserId : data.robloxUserId,
                        discordUserId : interaction.user.id,
                        boughtProducts : []
                    })
                    await user.save()
                }
                interaction.client.activeCodeLinks.delete(interaction.user.id)
                await interaction.reply({content : `Successfully linked the accounts with discord ID: ${interaction.user.id} and roblox ID: ${data.robloxUserId}!`,ephemeral : true})
            } else {
                await interaction.reply({content : `Verification failed. The code wasn't found in your profile description`,ephemeral : true})
            }

        } catch (err) {
            console.log(err)
            await interaction.reply({content : `Something wen't wrong during the verification process, please try again. If this issue persists please contact support.`,ephemeral : true})
        }
    }
}