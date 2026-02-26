const express = require("express");
const router = express.Router();
const { body } = require("express-validator");
const { getTasks, createTask, updateTask, deleteTask, getTask } = require("../controllers/taskController");
const { protect } = require("../middleware/auth");

const taskValidation = [
  body("title").trim().notEmpty().withMessage("Title is required").isLength({ max: 200 }).withMessage("Title too long"),
  body("description").optional().trim().isLength({ max: 2000 }).withMessage("Description too long"),
  body("status").optional().isIn(["todo", "in-progress", "done"]).withMessage("Invalid status"),
];

const updateValidation = [
  body("title").optional().trim().notEmpty().withMessage("Title cannot be empty").isLength({ max: 200 }),
  body("description").optional().trim().isLength({ max: 2000 }),
  body("status").optional().isIn(["todo", "in-progress", "done"]).withMessage("Invalid status"),
];

// All task routes are protected
router.use(protect);

router.route("/").get(getTasks).post(taskValidation, createTask);
router.route("/:id").get(getTask).put(updateValidation, updateTask).delete(deleteTask);

module.exports = router;
