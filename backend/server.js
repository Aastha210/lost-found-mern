require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());

/* ========= DB ========= */
mongoose.connect(process.env.MONGO_URI)
.then(()=>console.log("MongoDB Connected"))
.catch(err=>console.log(err));

/* ========= MODELS ========= */
const User = mongoose.model("User", new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String
}));

const Item = mongoose.model("Item", new mongoose.Schema({
  itemName: String,
  description: String,
  type: String,
  location: String,
  date: { type: Date, default: Date.now },
  contactInfo: String,
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}));

/* ========= AUTH MIDDLEWARE ========= */
const auth = (req,res,next)=>{
  const authHeader = req.header("Authorization");

  if(!authHeader)
    return res.status(401).json({msg:"No token"});

  try{
    const token = authHeader.split(" ")[1]; // 🔥 remove "Bearer"

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.id;

    next();
  }catch{
    res.status(401).json({msg:"Invalid token"});
  }
};

/* ========= AUTH ROUTES ========= */
app.post("/api/register", async(req,res)=>{
  const {name,email,password} = req.body;

  if(!name || !email || !password)
    return res.status(400).json({msg:"All fields required"});

  let user = await User.findOne({email});
  if(user) return res.status(400).json({msg:"Email already exists"});

  const hashed = await bcrypt.hash(password,10);
  user = new User({name,email,password:hashed});
  await user.save();

  res.json({msg:"Registered successfully"});
});

app.post("/api/login", async(req,res)=>{
  const {email,password} = req.body;

  const user = await User.findOne({email});
  if(!user) return res.status(400).json({msg:"Invalid credentials"});

  const match = await bcrypt.compare(password,user.password);
  if(!match) return res.status(400).json({msg:"Invalid credentials"});

  const token = jwt.sign({id:user._id}, process.env.JWT_SECRET);

  res.json({token});
});

/* ========= ITEM ROUTES ========= */
app.post("/api/items", auth, async(req,res)=>{
  const item = new Item({...req.body, user:req.user});
  await item.save();
  res.json(item);
});

app.get("/api/items", auth, async(req,res)=>{
  const items = await Item.find();
  res.json(items);
});

app.get("/api/items/search", auth, async(req,res)=>{
  const {name} = req.query;

  const items = await Item.find({
    itemName: {$regex:name, $options:"i"}
  });

  res.json(items);
});

app.get("/api/items/:id", auth, async(req,res)=>{
  const item = await Item.findById(req.params.id);
  res.json(item);
});

app.put("/api/items/:id", auth, async(req,res)=>{
  const item = await Item.findById(req.params.id);

  if(item.user.toString() !== req.user)
    return res.status(401).json({msg:"Unauthorized"});

  const updated = await Item.findByIdAndUpdate(req.params.id, req.body, {new:true});
  res.json(updated);
});

app.delete("/api/items/:id", auth, async(req,res)=>{
  const item = await Item.findById(req.params.id);

  if(item.user.toString() !== req.user)
    return res.status(401).json({msg:"Unauthorized"});

  await item.deleteOne();
  res.json({msg:"Deleted"});
});


/* ========= SERVER ========= */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on ${PORT}`));