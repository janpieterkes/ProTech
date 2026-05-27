const readLine = require('node:readline')
const mongoose = require('mongoose')
require('dotenv').config()
const userSchema = require('./Schemas/user')
const productSchema = require('./Schemas/product')


const rl = readLine.createInterface({
    input : process.stdin,
    output : process.stdout
})

rl.question('Are you sure you want to continue? This will wipe ALL DATA. (no) ',(answer) => {
    answer = answer.toLowerCase()

    if (answer == '' || answer == 'no' || answer == 'n') {
        console.log('Aborted nuking all data. Wise choice.')
        rl.close()
        return
        
    }

    console.log('Nuking.....')
    
    mongoose.connect(process.env.MongoURI,{dbName : 'ProTechBot'}).catch((err) => console.log(err)).then(async () => {
        console.log('Connected to MongoDB')
        const one = await userSchema.deleteMany()
        const two = await productSchema.deleteMany()
        console.log(one.deletedCount,two.deletedCount)
    })
    rl.close()
})
