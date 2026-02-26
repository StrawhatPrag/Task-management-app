const { validationResult } = require("express-validator");
const Task = require("../models/Task");
const { encryptTaskFields, decryptTaskFields } = require("../middleware/encrypt");

// GET /api/tasks
const getTasks = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    // Build filter
    const filter = { owner: req.user._id };
    if (req.query.status && ["todo", "in-progress", "done"].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.search && req.query.search.trim()) {
      // Since titles are encrypted, we cannot use $text search — use regex on decrypted results
      // Note: For large datasets, a search service (e.g., Algolia) would be better
      // For this scale, we fetch owner's tasks and filter in-memory
      const allTasks = await Task.find({ owner: req.user._id, ...(filter.status && { status: filter.status }) })
        .sort({ createdAt: -1 })
        .lean();

      const searchTerm = req.query.search.trim().toLowerCase();
      const decrypted = allTasks.map((t) => {
        const obj = { ...t };
        const { decrypt } = require("../middleware/encrypt");
        obj.title = decrypt(obj.title);
        obj.description = decrypt(obj.description);
        return obj;
      });

      const filtered = decrypted.filter((t) => t.title.toLowerCase().includes(searchTerm));
      const total = filtered.length;
      const paginated = filtered.slice(skip, skip + limit);

      return res.status(200).json({
        success: true,
        data: paginated,
        pagination: { total, page, limit, pages: Math.ceil(total / limit) },
      });
    }

    const total = await Task.countDocuments(filter);
    const tasks = await Task.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);

    const decryptedTasks = tasks.map(decryptTaskFields);

    res.status(200).json({
      success: true,
      data: decryptedTasks,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/tasks
const createTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: "Validation failed", errors: errors.array() });
    }

    const { title, description, status } = req.body;
    const encrypted = encryptTaskFields({ title, description: description || "" });

    const task = await Task.create({ ...encrypted, status: status || "todo", owner: req.user._id });
    const decrypted = decryptTaskFields(task);

    res.status(201).json({ success: true, message: "Task created", data: decrypted });
  } catch (err) {
    next(err);
  }
};

// PUT /api/tasks/:id
const updateTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: "Validation failed", errors: errors.array() });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    if (task.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to update this task" });
    }

    const { title, description, status } = req.body;
    const updates = {};
    if (title !== undefined) updates.title = require("../middleware/encrypt").encrypt(title);
    if (description !== undefined) updates.description = require("../middleware/encrypt").encrypt(description);
    if (status !== undefined) updates.status = status;

    const updated = await Task.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    const decrypted = decryptTaskFields(updated);

    res.status(200).json({ success: true, message: "Task updated", data: decrypted });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/tasks/:id
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    if (task.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to delete this task" });
    }

    await task.deleteOne();
    res.status(200).json({ success: true, message: "Task deleted" });
  } catch (err) {
    next(err);
  }
};

// GET /api/tasks/:id
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    if (task.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to view this task" });
    }

    res.status(200).json({ success: true, data: decryptTaskFields(task) });
  } catch (err) {
    next(err);
  }
};

module.exports = { getTasks, createTask, updateTask, deleteTask, getTask };
