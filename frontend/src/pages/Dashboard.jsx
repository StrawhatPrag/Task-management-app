import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../contexts/AuthContext";
import api from "../services/api";
import TaskModal from "../components/TaskModal";
import toast from "react-hot-toast";
import { Plus, LogOut, Search, ChevronLeft, ChevronRight, Edit2, Trash2, CheckCircle, Clock, Circle, User } from "lucide-react";

const STATUS_LABELS = { todo: "To Do", "in-progress": "In Progress", done: "Done" };
const STATUS_ICONS = {
  todo: <Circle size={14} />,
  "in-progress": <Clock size={14} />,
  done: <CheckCircle size={14} />,
};

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 8, total: 0, pages: 1 });
  const [filters, setFilters] = useState({ status: "", search: "" });
  const [searchInput, setSearchInput] = useState("");
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchTasks = useCallback(async (page = 1) => {
    setLoadingTasks(true);
    try {
      const params = { page, limit: pagination.limit };
      if (filters.status) params.status = filters.status;
      if (filters.search.trim()) params.search = filters.search.trim();
      const { data } = await api.get("/tasks", { params });
      setTasks(data.data);
      setPagination((p) => ({ ...p, ...data.pagination }));
    } catch {
      toast.error("Failed to load tasks");
    } finally {
      setLoadingTasks(false);
    }
  }, [filters, pagination.limit]);

  useEffect(() => { fetchTasks(1); }, [filters]);

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters((f) => ({ ...f, search: searchInput }));
  };

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out");
  };

  const openCreate = () => { setEditingTask(null); setModalOpen(true); };
  const openEdit = (task) => { setEditingTask(task); setModalOpen(true); };

  const handleSave = async (formData) => {
    try {
      if (editingTask) {
        const { data } = await api.put(`/tasks/${editingTask._id}`, formData);
        setTasks((t) => t.map((task) => (task._id === editingTask._id ? data.data : task)));
        toast.success("Task updated!");
      } else {
        await api.post("/tasks", formData);
        toast.success("Task created!");
        fetchTasks(1);
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save task");
    }
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await api.delete(`/tasks/${id}`);
      toast.success("Task deleted");
      setTasks((t) => t.filter((task) => task._id !== id));
      if (tasks.length === 1 && pagination.page > 1) fetchTasks(pagination.page - 1);
    } catch {
      toast.error("Failed to delete task");
    } finally {
      setDeletingId(null);
    }
  };

  const totalPages = pagination.pages || 1;

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-brand">
          <div className="logo-icon small">✓</div>
          <span className="brand-name">TaskFlow</span>
        </div>
        <div className="header-user">
          <div className="user-chip">
            <User size={14} />
            <span>{user?.name}</span>
          </div>
          <button className="btn btn-ghost" onClick={handleLogout} id="logout-btn">
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      {/* Toolbar */}
      <div className="toolbar">
        <div className="toolbar-left">
          <h2 className="page-title">My Tasks</h2>
          <span className="task-count">{pagination.total} task{pagination.total !== 1 ? "s" : ""}</span>
        </div>
        <div className="toolbar-right">
          <form onSubmit={handleSearch} className="search-form">
            <div className="search-input-wrap">
              <Search size={15} className="search-icon" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="search-input"
                id="search-input"
              />
              {searchInput && (
                <button type="button" className="clear-search" onClick={() => { setSearchInput(""); setFilters(f => ({ ...f, search: "" })); }}>×</button>
              )}
            </div>
            <button type="submit" className="btn btn-secondary btn-sm" id="search-btn">Search</button>
          </form>

          <select
            className="filter-select"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            id="status-filter"
          >
            <option value="">All Status</option>
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
          </select>

          <button className="btn btn-primary" onClick={openCreate} id="new-task-btn">
            <Plus size={16} /> New Task
          </button>
        </div>
      </div>

      {/* Task Grid */}
      <div className="tasks-container">
        {loadingTasks ? (
          <div className="tasks-loading">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="task-skeleton" />)}
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No tasks found</h3>
            <p>{filters.search || filters.status ? "Try adjusting your filters" : "Create your first task!"}</p>
            {!filters.search && !filters.status && (
              <button className="btn btn-primary" onClick={openCreate}>
                <Plus size={16} /> Create Task
              </button>
            )}
          </div>
        ) : (
          <div className="tasks-grid">
            {tasks.map((task) => (
              <div key={task._id} className={`task-card status-${task.status}`}>
                <div className="task-card-header">
                  <span className={`status-badge status-${task.status}`}>
                    {STATUS_ICONS[task.status]} {STATUS_LABELS[task.status]}
                  </span>
                  <div className="task-actions">
                    <button className="icon-btn" onClick={() => openEdit(task)} title="Edit" id={`edit-${task._id}`}>
                      <Edit2 size={14} />
                    </button>
                    <button
                      className="icon-btn icon-btn-danger"
                      onClick={() => handleDelete(task._id)}
                      disabled={deletingId === task._id}
                      title="Delete"
                      id={`delete-${task._id}`}
                    >
                      {deletingId === task._id ? <span className="btn-spinner small" /> : <Trash2 size={14} />}
                    </button>
                  </div>
                </div>
                <h3 className="task-title">{task.title}</h3>
                {task.description && <p className="task-desc">{task.description}</p>}
                <div className="task-footer">
                  <span className="task-date">
                    {new Date(task.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => fetchTasks(pagination.page - 1)}
            disabled={pagination.page <= 1}
            id="prev-page-btn"
          >
            <ChevronLeft size={16} /> Prev
          </button>
          <div className="page-numbers">
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - pagination.page) <= 1)
              .reduce((acc, p, idx, arr) => {
                if (idx > 0 && p - arr[idx - 1] > 1) acc.push("...");
                acc.push(p);
                return acc;
              }, [])
              .map((p, i) =>
                p === "..." ? (
                  <span key={`ellipsis-${i}`} className="page-ellipsis">…</span>
                ) : (
                  <button
                    key={p}
                    className={`page-btn ${p === pagination.page ? "active" : ""}`}
                    onClick={() => fetchTasks(p)}
                    id={`page-${p}-btn`}
                  >
                    {p}
                  </button>
                )
              )}
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => fetchTasks(pagination.page + 1)}
            disabled={pagination.page >= totalPages}
            id="next-page-btn"
          >
            Next <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Task Modal */}
      {modalOpen && (
        <TaskModal
          task={editingTask}
          onSave={handleSave}
          onClose={() => setModalOpen(false)}
        />
      )}
    </div>
  );
};

export default Dashboard;
