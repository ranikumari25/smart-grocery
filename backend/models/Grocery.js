const mongoose = require("mongoose");

const grocerySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },

    emoji: {
        type: String,
        default: "🛒"
    },

    quantity: {
        type: Number,
        required: true,
        min: 0
    },

    unit: {
        type: String,
        required: true
    },

    purchaseDate: {
        type: Date,
        default: Date.now
    },

    lowStockThreshold: {
        type: Number,
        default: 1
    }
});

const Grocery = mongoose.model("Grocery", grocerySchema);

module.exports = Grocery;