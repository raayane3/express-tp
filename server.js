const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'products.json');

const DEFAULT_PRODUCTS = [
  { id: 1, name: 'Laptop Pro', price: 1200, description: 'A powerful laptop for professionals' },
  { id: 2, name: 'Wireless Mouse', price: 25, description: 'Ergonomic wireless mouse' },
  { id: 3, name: 'Mechanical Keyboard', price: 75, description: 'RGB mechanical keyboard' },
];

function loadProducts() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_PRODUCTS, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}

function saveProducts() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(products, null, 2));
}

let products = loadProducts();
let currentId = products.reduce((max, p) => Math.max(max, p.id), 0) + 1;

function logger(req, res, next) {
  const time = new Date().toLocaleTimeString('en-GB');
  console.log(`${req.method} ${req.originalUrl} ${time}`);
  next();
}

app.use(logger);
app.use(cors());
app.use(express.json());

function isValidPrice(price) {
  return typeof price === 'number' && Number.isFinite(price) && price > 0;
}

app.get('/api/products', (req, res) => {
  const search = req.query.search;
  if (search) {
    const term = String(search).toLowerCase();
    return res.json(products.filter((p) => p.name.toLowerCase().includes(term)));
  }
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const product = products.find((p) => p.id === parseInt(req.params.id));
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  res.json(product);
});

app.post('/api/products', (req, res) => {
  const { name, price, description } = req.body ?? {};
  if (!name || price === undefined) {
    return res.status(400).json({ message: 'Name and price are required' });
  }
  if (!isValidPrice(price)) {
    return res.status(400).json({ message: 'Price must be a number greater than 0' });
  }
  const newProduct = { id: currentId++, name, price, description: description || '' };
  products.push(newProduct);
  saveProducts();
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', (req, res) => {
  const product = products.find((p) => p.id === parseInt(req.params.id));
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  const { name, price, description } = req.body ?? {};
  if (price !== undefined && !isValidPrice(price)) {
    return res.status(400).json({ message: 'Price must be a number greater than 0' });
  }
  product.name = name ?? product.name;
  product.price = price ?? product.price;
  product.description = description ?? product.description;
  saveProducts();
  res.json(product);
});

app.delete('/api/products/:id', (req, res) => {
  const index = products.findIndex((p) => p.id === parseInt(req.params.id));
  if (index === -1) {
    return res.status(404).json({ message: 'Product not found' });
  }
  products.splice(index, 1);
  saveProducts();
  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
