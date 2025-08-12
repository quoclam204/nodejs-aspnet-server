import express from "express";
import cors from "cors";
import morgan from "morgan";
import { Sequelize } from "sequelize";
import { initTodoModel } from "./models/Todo.js";

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: "todos.db",
  logging: false
});
const Todo = initTodoModel(sequelize);

await sequelize.sync();
if (await Todo.count() === 0) {
  await Todo.bulkCreate([
    { title: "Học HTTP cơ bản" },
    { title: "Viết API To-Do bằng Express", completed: true }
  ]);
}

app.get("/api/todos", async (req, res, next) => {
  try { res.json(await Todo.findAll({ order: [["id", "ASC"]] })); }
  catch (e) { next(e); }
});

app.get("/api/todos/:id", async (req, res, next) => {
  try {
    const item = await Todo.findByPk(req.params.id);
    if (!item) return res.status(404).json({ message: "Not found" });
    res.json(item);
  } catch (e) { next(e); }
});

app.post("/api/todos", async (req, res, next) => {
  try {
    const { title } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ message: "Title is required" });
    const created = await Todo.create({ title: title.trim() });
    res.status(201).json(created);
  } catch (e) { next(e); }
});

app.put("/api/todos/:id", async (req, res, next) => {
  try {
    const { title, completed } = req.body;
    const item = await Todo.findByPk(req.params.id);
    if (!item) return res.status(404).json({ message: "Not found" });
    if (title !== undefined) item.title = title;
    if (completed !== undefined) item.completed = !!completed;
    await item.save();
    res.json(item);
  } catch (e) { next(e); }
});

app.delete("/api/todos/:id", async (req, res, next) => {
  try {
    const item = await Todo.findByPk(req.params.id);
    if (!item) return res.status(404).json({ message: "Not found" });
    await item.destroy();
    res.status(204).end();
  } catch (e) { next(e); }
});

app.post("/api/todos/:id/toggle", async (req, res, next) => {
  try {
    const item = await Todo.findByPk(req.params.id);
    if (!item) return res.status(404).json({ message: "Not found" });
    item.completed = !item.completed;
    await item.save();
    res.json(item);
  } catch (e) { next(e); }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Internal Server Error" });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Express API running at http://localhost:${PORT}`));
