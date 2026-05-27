const {Schema, model} = require('mongoose')

const userData = new Schema({
    robloxUserId : {type : String, required : true},
    boughtProducts : {type : Array, required : true},
    discordUserId : {type : String, required : true}
})

module.exports = model('userdatas',userData)