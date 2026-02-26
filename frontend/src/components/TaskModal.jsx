import { useState, useEffect } from "react";
import { X, Save } from "lucide-react";

const STATUSES = [
  { value: "todo", label: "To Do" },
  { value: "in-progress", label: "In Progress" },
  { value: "done", label: "Done" },
];

const TaskModal = ({ task, onSave, onClose }) => {
  const isEdit = !!task;
  const [form, setForm] = useState({
    title: task?.title || "",
    description: task?.description || "",
    status: task?.status || "todo",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = "Title is required";
    else if (form.title.length > 200) errs.title = "Max 200 characters";
    if (form.description.length > 2000) errs.description = "Max 2000 characters";
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setLoading(true);
    await onSave({ title: form.title.trim(), description: form.description.trim(), status: form.status });
    setLoading(false);
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label="Task modal">
        <div className="modal-header">
          <h2>{isEdit ? "Edit Task" : "New Task"}</h2>
          <button className="icon-btn" onClick={onClose} id="close-modal-btn"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form" noValidate>
          <div className="form-group">
            <label htmlFor="task-title">Title *</label>
            <input
              id="task-title"
              type="text"
              placeholder="Enter task title..."
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={errors.title ? "input-error" : ""}
              autoFocus
              maxLength={200}
            />
            <div className="field-meta">
              {errors.title && <span className="error-msg">{errors.title}</span>}
              <span className="char-count">{form.title.length}/200</span>
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="task-desc">Description</label>
            <textarea
              id="task-desc"
              placeholder="Describe the task (optional)..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={errors.description ? "input-error" : ""}
              rows={4}
              maxLength={2000}
            />
            <div className="field-meta">
              {errors.description && <span className="error-msg">{errors.description}</span>}
              <span className="char-count">{form.description.length}/2000</span>
            </div>
          </div>
          <div className="form-group">
            <label>Status</label>
            <div className="status-toggle">
              {STATUSES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  className={`status-option ${form.status === s.value ? "active" : ""} status-${s.value}`}
                  onClick={() => setForm({ ...form, status: s.value })}
                  id={`status-${s.value}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose} id="cancel-modal-btn">Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading} id="save-task-btn">
              {loading ? <span className="btn-spinner" /> : <><Save size={15} /> {isEdit ? "Update" : "Create"}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskModal;
