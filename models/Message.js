const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  sender: { type: String, default: "Anonymous" },
  text: String,
  time: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Message", messageSchema);
