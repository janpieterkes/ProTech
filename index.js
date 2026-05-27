require('dotenv').config()
const Koa = require('koa')
const KoaRouter = require('@koa/router')
const bodyParser = require('koa-bodyparser')
const {default : mongoose} = require('mongoose')
const userSchema = require('./Schemas/user')
const productSchema = require('./Schemas/product')
const discord = require('discord.js')
const fs = require('fs')
const path = require('path')


const app = new Koa()
app.use(bodyParser())
const router = new KoaRouter()

const REST = new discord.REST().setToken(process.env.DiscordToken)
const gateWayIntents = [discord.GatewayIntentBits.GuildMessages,discord.GatewayIntentBits.DirectMessages]
const Bot = new discord.Client({intents : gateWayIntents})


app.use( async (ctx, next) => { // Auth check
    if (process.env.RobloxToken != ctx.req.headers['roblox-token']) {
        ctx.res.statusCode = 403
        return
    } else {await next()}
})


router.post('/bought',async (ctx, next) => {
    try {
        const doc = await userSchema.findOne({robloxUserId : ctx.request.body.robloxUserId})
        doc.boughtProducts.push(ctx.request.body.ProductId)
        doc.save()
        ctx.res.statusCode = 200
    } catch (err) {
        console.log(`An error occured while user @${ctx.request.body.robloxUserId} was buying ${ctx.request.body.ProductId}!`,err)
        ctx.res.statusCode = 500
    }
})

router.get('/check',async (ctx,next) => {
    const userId = ctx.URL.searchParams.get('userId')
    const productName = ctx.URL.searchParams.get('productName')
    const productDoc = await productSchema.findOne({name : productName})
    const userDoc = await userSchema.findOne({robloxUserId : userId})
    if (!productDoc |! userDoc) {
        ctx.body = false
        ctx.res.statusCode = 200
        return
    }
    if (userDoc.boughtProducts.includes(productDoc.id)) {
        ctx.body = true
        ctx.res.statusCode = 200
    } else {
        ctx.body = false
        ctx.res.statusCode = 200
    }
})

router.get('/joined', async (ctx, next) =>{
    const userId = (ctx.URL.searchParams.get('userId'))
    const data = await userSchema.findOne({robloxUserId : userId})
    if (data && data.robloxUserId != 0) {
        ctx.body = data
    }
    ctx.res.statusCode = 200
})

router.get('/load', async (ctx, next) => {
    const documentArray = await productSchema.find({})
    ctx.body = documentArray
    ctx.res.statusCode = 200
})


app.use(router.routes())
app.listen(80)
mongoose.connect(process.env.MongoURI,{dbName : 'ProTechBot'}).catch((err) => console.log(err)).then(console.log('Connected to MongoDB'))
Bot.login(process.env.DiscordToken)

Bot.on('ready',(something) => {
    console.log(`${Bot.user.displayName} is ready to rumble!`)
});


Bot.on(discord.Events.InteractionCreate, async (interaction) => {
    if (interaction.isChatInputCommand()) {
        if (!interaction.guild) {return}
        const command = interaction.client.commands.get(interaction.commandName)

        if (interaction.user.id != 773563204990271519 && interaction.user.id != 543775715242410004 && command.ownerOnly) {
            await interaction.reply({content : `Only the beloved Familyggaming is allowed to use this command.`,ephemeral : true})
            return
        }

        const {cooldownCollection} = interaction.client
        if (!cooldownCollection.has(interaction.commandName)) {
            cooldownCollection.set(interaction.commandName,new discord.Collection())
        }
        
        const now = Math.floor(Date.now() / 1000) // Seconds
        const cooldownsForCmd = cooldownCollection.get(interaction.commandName)

        let userCooldown = cooldownsForCmd.get(interaction.user.id)
        if (userCooldown &! interaction.memberPermissions.has(discord.PermissionsBitField.Flags.Administrator)) { // All GuildMembers with the Admin permission are immune to cooldowns.
            if (userCooldown > now) {
                await interaction.reply({content : `You're currently on cooldown for this command. Please wait ${userCooldown-now} seconds before trying again.`})
                return
            }
        }
        interaction.guild.ownerId
        command.execute(interaction)
    } else if (interaction.isButton()) {

        if (interaction.customId === 'verifyButton') {
            const {verifyAccount} = require('./commands/link')
            verifyAccount(interaction)
        }

    }
})


//Deploying commands
const filePath = path.join(__dirname,'commands')
Bot.commands = new discord.Collection()
Bot.cooldownCollection = new discord.Collection()
Bot.activeCodeLinks = new discord.Collection()

for (const file of fs.readdirSync(filePath)) {
    const command = require(path.join(filePath,file))
    Bot.commands.set(command.data.name,command)
};

async function deployCommands() {
    try {
        const serverCommands = []
        await Bot.commands.forEach(async command => {
            serverCommands.push(command.data.toJSON())
        });
        const data = await REST.put(
            discord.Routes.applicationCommands(process.env.AppId,process.env.GuildId),
            {body : serverCommands}
        )
        console.log(`Successfully deployed ${data.length} command(s)!`)
    } catch(err) {console.log(err)}
}

deployCommands()