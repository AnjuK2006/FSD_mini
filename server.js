const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const mongoose = require("mongoose");
const path = require("path");
const Message = require("./models/Message");

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: "*" } });

// Connect to MongoDB
mongoose.connect(
  "mongodb://127.0.0.1:27017/chatterbox"
)
.then(() => console.log("✅ Local MongoDB Connected"))
.catch(err => console.log("❌ DB Error:", err));

app.use(express.static(path.join(__dirname, "public")));

app.get("/messages", async (req, res) => {
  try {
    const messages = await Message.find().sort({ time: 1 }).limit(50);
    res.json(messages);
  } catch (err) {
    res.status(500).send("Error fetching messages");
  }
});

// Bot logic
function getBotReply(msg) {
  const text = msg.toLowerCase();
  if (text.includes("hello") || text.includes("hi")) return "Hello! How are you?";
  if (text.includes("how are you") || text.includes("how r u")) return "I am good! How about you?";
  if (text.includes("your name")) return "I am ChatterBot 🤖";
  if (text.includes("bye") || text.includes("goodbye")) return "Goodbye! See you later!";
  return "You said: " + msg + " 🤔";
}

// Socket.IO
io.on("connection", (socket) => {
  console.log("✅ User connected:", socket.id);

  // Load chat history
  Message.find().sort({ time: 1 }).limit(50).then(messages => {
    messages.forEach(m => {
      socket.emit("chat message", { sender: m.sender, text: m.text });
    });
  });

  // User sends message
  socket.on("chat message", async (msg) => {
    // Save and emit message as "You" ONLY to the sender
    const userMessage = new Message({ sender: "You", text: msg });
    await userMessage.save();
    socket.emit("chat message", { sender: "You", text: msg });

    // Bot reply
    const botReply = getBotReply(msg);
    const botMessage = new Message({ sender: "Bot", text: botReply });
    await botMessage.save();
    io.emit("chat message", { sender: "Bot", text: botReply });
  });

  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.id);
  });
});


server.listen(3000, () => console.log("🚀 Server running at http://localhost:3000"));
