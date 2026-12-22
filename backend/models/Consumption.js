
const mongoose = require("mongoose");

const consumptionSchema = new mongoose.Schema({
    grocery: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Grocery"
    },

    groceryName: String,

    quantity: Number,

    unit: String,

    date: {
        type: Date,
        default: Date.now
    }
});

const Consumption = mongoose.model("Consumption", consumptionSchema);

module.exports = Consumption;
