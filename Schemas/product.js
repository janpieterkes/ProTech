const {Schema,model} = require('mongoose')

const createdProductSchemas = new Schema({
    id : {type : Number,required : true},
    name : {type : String, required : true},
    description : {type : String, required : true},
    iconImageId : {type : String},
    creatorDiscordId : {type : Number,required : true}
})

module.exports = model('createdProduct',createdProductSchemas)