import { useState, useEffect } from "react";
import axios from "axios";

const API = axios.create({
  baseURL: "https://lost-found-mern-w9f7.onrender.com/api"
});

// Attach JWT
API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

export default function App() {
  const [page, setPage] = useState("login");
  const [form, setForm] = useState({});
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState("");

  /* ===== AUTH ===== */
  const login = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post("/login", form);
      localStorage.setItem("token", res.data.token);
      setError("");
      setPage("dashboard");
      fetchItems();
    } catch (err) {
      setError(err.response?.data?.msg || "Login failed");
    }
  };

  const register = async (e) => {
    e.preventDefault();
    try {
      await API.post("/register", form);
      setError("");
      alert("Registered successfully");
      setForm({});
      setPage("login");
    } catch (err) {
      setError(err.response?.data?.msg || "Registration failed");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setPage("login");
  };

  /* ===== ITEMS ===== */
  const fetchItems = async () => {
  try {
    const res = await API.get("/items");
    setItems(res.data);
  } catch (err) {
    console.log("FETCH ERROR:", err.response?.data);

    // ❌ DO NOT logout immediately
    setError("Session expired. Please login again.");
  }
};

  const addOrUpdateItem = async (e) => {
    e.preventDefault();

    try {
      if (editId) {
        await API.put(`/items/${editId}`, form);
        setEditId(null);
      } else {
        await API.post("/items", form);
      }

      setForm({});
      setEditId(null);
      fetchItems();
    } catch (err) {
      alert(err.response?.data?.msg || "Error saving item");
    }
  };

  const deleteItem = async (id) => {
    await API.delete(`/items/${id}`);
    fetchItems();
  };

  const editItem = (item) => {
    setForm({
      itemName: item.itemName,
      description: item.description,
      type: item.type,
      location: item.location,
      contactInfo: item.contactInfo
    });
    setEditId(item._id);
  };

  const searchItem = async () => {
    const res = await API.get(`/items/search?name=${search}`);
    setItems(res.data);
  };

  /* ===== AUTO LOGIN ===== */
  useEffect(() => {
    if (localStorage.getItem("token")) {
      setPage("dashboard");
      fetchItems();
    }
  }, []);

  /* ===== UI ===== */

  /* LOGIN */
  if (page === "login") {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <h2>Welcome Back</h2>
          <form onSubmit={login}>
            <input placeholder="Email" required value={form.email || ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input type="password" placeholder="Password" required value={form.password || ""}
              onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="submit">Login</button>
          </form>

          <p className="error">{error}</p>

          <p onClick={() => setPage("register")} style={{ cursor: "pointer" }}>
            Don't have an account? Register
          </p>
        </div>
      </div>
    );
  }

  /* REGISTER */
  if (page === "register") {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <h2>Create Account</h2>
          <form onSubmit={register}>
            <input placeholder="Name" required value={form.name || ""}
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input placeholder="Email" required value={form.email || ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input type="password" placeholder="Password" required value={form.password || ""}
              onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="submit">Register</button>
          </form>

          <p className="error">{error}</p>
          <p
  onClick={() => setPage("login")}
  style={{ cursor: "pointer", marginTop: "10px", color: "#667eea" }}
>
  Already have an account? Login
</p>
        </div>
      </div>
    );
  }

  /* DASHBOARD */
  return (
    <div className="dashboard">

      <div className="header">
        <h2>Lost & Found Dashboard</h2>
        <button className="logout" onClick={logout}>Logout</button>
      </div>

      <p style={{ color: "#666", marginTop: "5px" }}>
        Report and manage lost or found items easily
      </p>

      <div className="grid">

        {/* ADD / UPDATE */}
        <div className="card-box">
          <h3>{editId ? "Update Item" : "Add Item"}</h3>

          <form onSubmit={addOrUpdateItem}>
            <input placeholder="Item Name" required
              value={form.itemName || ""}
              onChange={(e) => setForm({ ...form, itemName: e.target.value })} />

            <input placeholder="Description"
              value={form.description || ""}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />

            <input placeholder="Type (Lost/Found)" required
              value={form.type || ""}
              onChange={(e) => setForm({ ...form, type: e.target.value })} />

            <input placeholder="Location"
              value={form.location || ""}
              onChange={(e) => setForm({ ...form, location: e.target.value })} />

            <input placeholder="Contact Info"
              value={form.contactInfo || ""}
              onChange={(e) => setForm({ ...form, contactInfo: e.target.value })} />

            <button type="submit">
              {editId ? "Update Item" : "Add Item"}
            </button>
          </form>
        </div>

        {/* SEARCH */}
        <div className="card-box">
          <h3>Search Items</h3>

          <div className="search-row">
            <input
              placeholder="Search..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (e.target.value === "") fetchItems();
              }}
            />
            <button onClick={searchItem}>Search</button>
          </div>
        </div>

      </div>

      {/* ITEMS */}
      <div className="items">
        {items.length === 0 ? (
          <p style={{ textAlign: "center", color: "#777" }}>
            No items found
          </p>
        ) : items.map((i) => (
          <div className="item-card" key={i._id}>
            <h4>{i.itemName}</h4>
            <p>{i.description}</p>
            <p><b>{i.type}</b> • {i.location}</p>

            <button className="edit-btn" onClick={() => editItem(i)}>Edit</button>
            <button className="delete-btn" onClick={() => deleteItem(i._id)}>Delete</button>
          </div>
        ))}
      </div>

    </div>
  );
}