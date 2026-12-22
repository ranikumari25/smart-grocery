const express = require("express");

const router = express.Router();

const Grocery = require("../models/Grocery");
const Notification = require("../models/Notification");


// Get All Groceries
router.get("/", async (req, res) => {
    try {
        const groceries = await Grocery.find().sort({
            createdAt: -1
        });

        res.json(groceries);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


// Add New Grocery
router.post("/", async (req, res) => {
    try {
        const {
            name,
            emoji,
            quantity,
            unit,
            purchaseDate,
            lowStockThreshold
        } = req.body;

        if (!name || quantity === undefined || !unit) {
            return res.status(400).json({
                message: "Name, quantity and unit are required"
            });
        }

        const grocery = new Grocery({
            name: name,
            emoji: emoji,
            quantity: Number(quantity),
            unit: unit,
            purchaseDate: purchaseDate,
            lowStockThreshold: lowStockThreshold || 1
        });

        await grocery.save();

        // Check Low Stock
        if (grocery.quantity === 0 || grocery.quantity <= grocery.lowStockThreshold) {

            let type = "low-stock";

            if (grocery.quantity === 0) {
                type = "out-of-stock";
            }

            const notification = new Notification({
                message: `${grocery.name} ${type === "out-of-stock" ? "is out of stock" : "is running low"}.`,
                type: type,
                grocery: grocery._id
            });

            await notification.save();
        }

        res.status(201).json(grocery);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


// Update Grocery
router.put("/:id", async (req, res) => {
    try {
        const grocery = await Grocery.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!grocery) {
            return res.status(404).json({
                message: "Grocery not found"
            });
        }

        res.json(grocery);

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});


// Delete Grocery
router.delete("/:id", async (req, res) => {
    try {
        const grocery = await Grocery.findByIdAndDelete(req.params.id);

        if (!grocery) {
            return res.status(404).json({
                message: "Grocery not found"
            });
        }

        await Notification.deleteMany({
            grocery: grocery._id
        });

        res.json({
            message: "Grocery deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;