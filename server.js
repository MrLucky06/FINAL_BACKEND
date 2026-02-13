import express from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static(path.join(__dirname, "public")));

const JWT_SECRET = "your_secret_key";

/* =========================
   DATABASE
========================= */
mongoose.connect("mongodb://127.0.0.1:27017/recipesDB", {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => console.log("MongoDB connected"))
  .catch(err => console.log("MongoDB error:", err));

/* =========================
   MODELS
========================= */
const userSchema = new mongoose.Schema({
  username: String,
  email: { type: String, unique: true },
  password: String
});

const recipeSchema = new mongoose.Schema({
  title: String,
  ingredients: [String],
  instructions: String,
  image: String,
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  savedBy: { type: [mongoose.Schema.Types.ObjectId], ref: "User", default: [] }
});

const User = mongoose.model("User", userSchema);
const Recipe = mongoose.model("Recipe", recipeSchema);

/* =========================
   AUTH MIDDLEWARE
========================= */
function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1]; // Bearer <token>
  if (!token) return res.status(401).json({ message: "No token" });

  try {
    req.user = jwt.verify(token, JWT_SECRET); // проверка токена
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
}

/* =========================
   AUTH ROUTES
========================= */
// Register
app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) return res.status(400).json({ message: "All fields required" });

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already used" });

    const hashed = await bcrypt.hash(password, 10); // хэширование пароля
    const user = new User({ username, email, password: hashed });
    await user.save();

    res.json({ message: "User registered" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "All fields required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const valid = await bcrypt.compare(password, user.password); // сравнение хэшей
    if (!valid) return res.status(400).json({ message: "Wrong password" });

    // В токен добавляем id, email и username
    const token = jwt.sign({ id: user._id, email: user.email, username: user.username }, JWT_SECRET, { expiresIn: "1h" });
    res.json({ token, userId: user._id, username: user.username, email: user.email });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* =========================
   PROFILE ROUTES
========================= */
// GET profile
app.get("/api/profile", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password"); // не отправляем пароль
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ username: user.username, email: user.email });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT profile (редактирование)
app.put("/api/profile", auth, async (req, res) => {
  try {
    const { username, email } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Проверка уникальности email
    if (email && email !== user.email) {
      const existing = await User.findOne({ email });
      if (existing) return res.status(400).json({ message: "Email already used" });
      user.email = email;
    }

    if (username) user.username = username;

    await user.save();

    res.json({ message: "Profile updated", username: user.username, email: user.email });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* =========================
   RECIPE CRUD
========================= */
// CREATE
app.post("/api/resource", auth, async (req, res) => {
  try {
    const { title, ingredients, instructions, image } = req.body;
    const recipe = new Recipe({
      title,
      ingredients: Array.isArray(ingredients) ? ingredients : [ingredients],
      instructions,
      image,
      author: req.user.id
    });
    await recipe.save();
    res.json(recipe);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET all
app.get("/api/resource", async (req, res) => {
  try {
    const search = req.query.search || "";
    const recipes = await Recipe.find({ title: { $regex: search, $options: "i" } })
      .populate("author", "username email");
    res.json(recipes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET by ID
app.get("/api/resource/:id", async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id).populate("author", "username email");
    if (!recipe) return res.status(404).json({ message: "Not found" });
    res.json(recipe);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// UPDATE
app.put("/api/resource/:id", auth, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Not found" });
    if (recipe.author.toString() !== req.user.id) return res.status(403).json({ message: "Not allowed" });

    Object.assign(recipe, req.body);
    await recipe.save();
    res.json(recipe);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE
app.delete("/api/resource/:id", auth, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Not found" });
    if (recipe.author.toString() !== req.user.id) return res.status(403).json({ message: "Not allowed" });

    await recipe.deleteOne();
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* =========================
   SAVE / UNSAVE
========================= */
app.post("/api/resource/:id/save", auth, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Not found" });

    if (!recipe.savedBy.includes(req.user.id)) recipe.savedBy.push(req.user.id);
    await recipe.save();
    res.json({ message: "Saved" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/resource/:id/unsave", auth, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: "Not found" });

    recipe.savedBy = recipe.savedBy.filter(u => u.toString() !== req.user.id);
    await recipe.save();
    res.json({ message: "Unsaved" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* =========================
   SERVE FRONTEND
========================= */
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

/* =========================
   START SERVER
========================= */
const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
