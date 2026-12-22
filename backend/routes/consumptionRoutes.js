const express = require("express");

const router = express.Router();

const Grocery = require("../models/Grocery");
const Consumption = require("../models/Consumption");
const Notification = require("../models/Notification");

// Add Consumption
router.post("/", async (req, res) => {
    try {
        const { groceryId, quantity, date } = req.body;

        const amount = Number(quantity);

        if (!groceryId || !Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({
                message: "Valid grocery and quantity are required"
            });
        }

        const grocery = await Grocery.findById(groceryId);

        if (!grocery) {
            return res.status(404).json({
                message: "Grocery not found"
            });
        }

        if (amount > grocery.quantity) {
            return res.status(400).json({
                message: "Not enough stock available"
            });
        }

        grocery.quantity = grocery.quantity - amount;

        await grocery.save();

        const record = new Consumption({
            grocery: grocery._id,
            groceryName: grocery.name,
            quantity: amount,
            unit: grocery.unit,
            date: date || new Date()
        });

        await record.save();

        // Check stock and create notification
        if (grocery.quantity === 0 || grocery.quantity <= grocery.lowStockThreshold) {

            let type = "low-stock";

            if (grocery.quantity === 0) {
                type = "out-of-stock";
            }

            const notification = new Notification({
                message: `${grocery.name} is running low. Remaining: ${grocery.quantity} ${grocery.unit}`,
                type: type,
                grocery: grocery._id
            });

            await notification.save();
        }

        res.status(201).json({
            message: "Consumption recorded successfully",
            record: record,
            grocery: grocery
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


// Get Consumption History
router.get("/", async (req, res) => {
    try {
        const history = await Consumption.find().sort({
            date: -1
        }).limit(200);

        res.json(history);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;