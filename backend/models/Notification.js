const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
    message: {
        type: String,
        required: true
    },

    type: {
        type: String,
        required: true
    },

    grocery: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Grocery"
    },

    isRead: {
        type: Boolean,
        default: false
    }
});

const Notification = mongoose.model("Notification", notificationSchema);

module.exports = Notification;