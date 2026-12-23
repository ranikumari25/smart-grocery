
const API_URL = "https://smart-grocery-backend-91nt.onrender.com/api";
// HTML Elements
const inventoryBody = document.querySelector(".inventory tbody");

const totalItems = document.getElementById("totalItems");
const totalStock = document.getElementById("totalStock");
const lowStockCount = document.getElementById("lowStockCount");
const outStockCount = document.getElementById("outStockCount");

const consumptionForm = document.getElementById("consumptionForm");
const consumeItem = document.getElementById("consumeItem");
const consumeQuantity = document.getElementById("consumeQuantity");
const consumeUnit = document.getElementById("consumeUnit");
const consumeDate = document.getElementById("consumeDate");

const historyRows = document.getElementById("historyRows");
const historyTotalKg = document.getElementById("historyTotalKg");
const historyTotalLitres = document.getElementById("historyTotalLitres");
const todayConsumed = document.getElementById("todayConsumed");
const allConsumed = document.getElementById("allConsumed");

const alertsContainer = document.querySelector(".alert-list");
const notificationButton = document.querySelector(".notification");

const nutritionButton = document.querySelector(".nutrition-button");
const vegetableInput = document.getElementById("vegetable");
const nutritionAnswer = document.getElementById("nutritionAnswer");

const addButton = document.querySelector(".inventory .primary-button");


// Data Variables
let groceries = [];
let history = [];
let notifications = [];


// API Request Function
async function apiRequest(path, options = {}) {

    const response = await fetch(API_URL + path, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}


// Date Format
function formatDate(date) {

    if (!date) {
        return "—";
    }

    return new Date(date).toLocaleDateString("en-IN");
}


// Quantity Format
function formatQuantity(quantity, unit) {

    const amount = Number(quantity) || 0;

    if (unit === "kg" && amount < 1 && amount > 0) {
        return (amount * 1000) + " g";
    }

    if (unit === "L" && amount < 1 && amount > 0) {
        return (amount * 1000) + " ml";
    }

    return amount + " " + unit;
}


// Check Grocery Status
function getStatus(item) {

    if (item.quantity <= 0) {
        return {
            label: "Out of Stock",
            css: "out"
        };
    }

    if (item.quantity <= (item.lowStockThreshold || 1)) {
        return {
            label: "Low Stock",
            css: "low"
        };
    }

    return {
        label: "Good",
        css: "good"
    };
}


// Display Inventory
function renderInventory(list = groceries) {

    if (list.length === 0) {

        inventoryBody.innerHTML =
            '<tr><td colspan="6">No grocery items found.</td></tr>';

        return;
    }

    inventoryBody.innerHTML = list.map(item => {

        const status = getStatus(item);

        return `
            <tr>

                <td>${item.emoji || "🛒"} ${item.name}</td>

                <td>${formatQuantity(item.quantity, item.unit)}</td>

                <td>${item.unit}</td>

                <td>${formatDate(item.purchaseDate)}</td>

                <td>
                    <span class="status ${status.css}">
                        ${status.label}
                    </span>
                </td>

                <td>

                    <button class="action edit"
                        data-action="edit"
                        data-id="${item._id}">
                        ✎
                    </button>

                    <button class="action delete"
                        data-action="delete"
                        data-id="${item._id}">
                        ▣
                    </button>

                </td>

            </tr>
        `;

    }).join("");
}


// Dashboard Cards
function renderDashboard() {

    const low = groceries.filter(
        item => getStatus(item).css === "low"
    ).length;

    const out = groceries.filter(
        item => getStatus(item).css === "out"
    ).length;

    const kg = groceries
        .filter(item => item.unit === "kg")
        .reduce((sum, item) => sum + Number(item.quantity), 0);

    const litres = groceries
        .filter(item => item.unit === "L")
        .reduce((sum, item) => sum + Number(item.quantity), 0);

    totalItems.textContent = groceries.length;

    totalStock.textContent =
        kg.toFixed(2) + " kg · " + litres.toFixed(2) + " L";

    lowStockCount.textContent = low;
    outStockCount.textContent = out;

    historyTotalKg.textContent = kg.toFixed(2) + " kg";
    historyTotalLitres.textContent = litres.toFixed(2) + " L available";
}


// Consumption Dropdown
function renderDropdown() {

    consumeItem.innerHTML = groceries.length

        ? groceries.map(item => `
            <option value="${item._id}">
                ${item.name} (${formatQuantity(item.quantity, item.unit)})
            </option>
        `).join("")

        : '<option value="">Add a grocery first</option>';
}


// Consumption History
function renderHistory() {

    if (history.length === 0) {

        historyRows.innerHTML =
            '<tr><td colspan="4">No consumption recorded yet.</td></tr>';

        todayConsumed.textContent = "0";
        allConsumed.textContent = "0";

        return;
    }

    historyRows.innerHTML = history.map(record => {

        const item = groceries.find(
            grocery => grocery._id === record.grocery
        );

        return `
            <tr>

                <td>${formatDate(record.date)}</td>

                <td>${record.groceryName}</td>

                <td>${formatQuantity(record.quantity, record.unit)}</td>

                <td>
                    ${item
                        ? formatQuantity(item.quantity, item.unit)
                        : "Item deleted"}
                </td>

            </tr>
        `;

    }).join("");

    const today = new Date().toDateString();

    const todayRecords = history.filter(record =>
        new Date(record.date).toDateString() === today
    );

    todayConsumed.textContent = todayRecords.length;
    allConsumed.textContent = history.length;
}


// Notifications
function renderAlerts() {

    if (notifications.length === 0) {

        alertsContainer.innerHTML =
            "<p>No alerts right now.</p>";

        return;
    }

    alertsContainer.innerHTML = notifications
        .slice(0, 6)
        .map(note => `
            <div class="alert-item">

                <strong>${note.message}</strong>

                <p>${formatDate(note.createdAt)}</p>

            </div>
        `).join("");
}


// Load All Data
async function loadData() {

    try {

        groceries = await apiRequest("/groceries");

        history = await apiRequest("/consumption");

        notifications = await apiRequest("/notifications");

        renderInventory();
        renderDashboard();
        renderDropdown();
        renderHistory();
        renderAlerts();

    } catch (error) {

        console.error("Backend Error:", error);

        alert("Backend connection error: " + error.message);
    }
}


// Add Grocery
addButton.addEventListener("click", async () => {

    const name = prompt("Enter grocery name:");

    if (!name || !name.trim()) {
        return;
    }

    const quantity = Number(prompt("Enter quantity:", "1"));

    if (!Number.isFinite(quantity) || quantity < 0) {

        alert("Enter valid quantity");

        return;
    }

    const unit = prompt(
        "Enter unit: kg, g, L, ml, piece",
        "kg"
    );

    if (!["kg", "g", "L", "ml", "piece"].includes(unit)) {

        alert("Invalid unit");

        return;
    }

    try {

        await apiRequest("/groceries", {

            method: "POST",

            body: JSON.stringify({
                name: name.trim(),
                quantity: quantity,
                unit: unit
            })

        });

        await loadData();

    } catch (error) {

        alert(error.message);
    }

});


// Edit and Delete Grocery
inventoryBody.addEventListener("click", async event => {

    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const item = groceries.find(
        grocery => grocery._id === button.dataset.id
    );

    if (!item) {
        return;
    }

    // Delete Grocery
    if (button.dataset.action === "delete") {

        if (!confirm("Delete " + item.name + "?")) {
            return;
        }

        try {

            await apiRequest("/groceries/" + item._id, {
                method: "DELETE"
            });

            await loadData();

        } catch (error) {

            alert(error.message);
        }
    }


    // Edit Grocery
    if (button.dataset.action === "edit") {

        const name = prompt(
            "Enter grocery name:",
            item.name
        );

        if (!name || !name.trim()) {
            return;
        }

        const quantity = Number(
            prompt("Enter quantity:", item.quantity)
        );

        if (!Number.isFinite(quantity) || quantity < 0) {

            alert("Invalid quantity");

            return;
        }

        try {

            await apiRequest("/groceries/" + item._id, {

                method: "PUT",

                body: JSON.stringify({
                    name: name.trim(),
                    quantity: quantity
                })

            });

            await loadData();

        } catch (error) {

            alert(error.message);
        }
    }

});


// Add Consumption
consumptionForm.addEventListener("submit", async event => {

    event.preventDefault();

    const groceryId = consumeItem.value;

    const quantity = Number(consumeQuantity.value);

    if (!groceryId || !Number.isFinite(quantity) || quantity <= 0) {

        alert("Please enter valid details");

        return;
    }

    const item = groceries.find(
        grocery => grocery._id === groceryId
    );

    if (!item) {

        alert("Grocery not found");

        return;
    }

    let converted = quantity;

    if (item.unit === "kg" && consumeUnit.value === "g") {

        converted = quantity / 1000;

    } else if (item.unit === "L" && consumeUnit.value === "ml") {

        converted = quantity / 1000;

    } else if (item.unit !== consumeUnit.value) {

        alert("Please select a compatible unit");

        return;
    }

    if (converted > item.quantity) {

        alert("Not enough stock available");

        return;
    }

    try {

        await apiRequest("/consumption", {

            method: "POST",

            body: JSON.stringify({
                groceryId: groceryId,
                quantity: converted,
                date: consumeDate.value
            })

        });

        consumptionForm.reset();

        consumeDate.value = new Date()
            .toISOString()
            .slice(0, 10);

        await loadData();

        alert("Consumption recorded successfully!");

    } catch (error) {

        alert(error.message);
    }

});


// Notification Button
notificationButton.addEventListener("click", async () => {

    try {

        const data = await apiRequest("/notifications");

        alert(
            data.length
                ? data.map(note => note.message).join("\n")
                : "No notifications right now."
        );

    } catch (error) {

        alert(error.message);
    }

});


// Gemini AI Nutrition Bot
async function getNutritionInfo() {

    const vegetable = vegetableInput.value.trim();

    if (!vegetable) {

        alert("Please enter a grocery item.");

        vegetableInput.focus();

        return;
    }

    nutritionButton.disabled = true;

    nutritionButton.textContent = "Thinking...";

    nutritionAnswer.textContent =
        "Getting nutrition information from Gemini AI...";

    try {

        const result = await apiRequest("/chatbot", {

            method: "POST",

            body: JSON.stringify({

                question: `
                    Give nutrition facts, health benefits and storage tips
                    for ${vegetable}.

                    Give 3-4 short bullet points.
                    Use simple language.
                    Mention approximate nutritional information where relevant.
                `

            })

        });

        nutritionAnswer.textContent = result.answer;

    } catch (error) {

        console.error("Chatbot Error:", error);

        nutritionAnswer.textContent =
            "Sorry, nutrition information could not be loaded.";

        alert("Chatbot Error: " + error.message);

    } finally {

        nutritionButton.disabled = false;

        nutritionButton.textContent = "✦ Get Nutrition Info";
    }
}


// Nutrition Button Click
nutritionButton.addEventListener("click", getNutritionInfo);


// Enter Key Support
vegetableInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {

        event.preventDefault();

        getNutritionInfo();
    }
});


// Set Today's Date
consumeDate.value = new Date()
    .toISOString()
    .slice(0, 10);


// Start Application
loadData();
