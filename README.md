# TP Express – Part 2 exercises

Express REST API for products (port 3000) with the 3 exercises of page 12:
logger middleware, search & validation, and persistence to a file.

## How to run

```bash
npm install   # only the first time
npm start     # nodemon server.js -> http://localhost:3000
```

Port 3000 already taken? In PowerShell: `$env:PORT=3001; npm start`

## Files

| File           | Role |
|----------------|------|
| `server.js`    | the whole API (middleware + 5 CRUD routes + the 3 exercises) |
| `products.json`| the data, loaded at startup and rewritten after each change |
| `nodemon.json` | tells nodemon to **ignore** `products.json` (see exercise 3) |

## Routes

| Request                              | Result |
|--------------------------------------|--------|
| `GET /api/products`                  | 200 + all products |
| `GET /api/products?search=mouse`     | 200 + products whose name contains "mouse" |
| `GET /api/products/:id`              | 200 + the product, or 404 |
| `POST /api/products`                 | 201 + new product, or 400 |
| `PUT /api/products/:id`              | 200 + updated product, 400 or 404 |
| `DELETE /api/products/:id`           | 204, or 404 |

---

## Exercise 1 – Logger middleware (Basic)

> Write a middleware that logs the method, URL and time of every request,
> e.g. "GET /api/products 10:42:05". Register it first.

### What was done

```js
function logger(req, res, next) {
  const time = new Date().toLocaleTimeString('en-GB'); // 10:42:05
  console.log(`${req.method} ${req.originalUrl} ${time}`);
  next(); // without next() the request would hang forever
}

app.use(logger);          // FIRST
app.use(cors());
app.use(express.json());
```

- `req.originalUrl` is used (not `req.path`) so the query string is logged too
  (`/api/products?search=mouse`).
- It is registered **first** so that every request is logged, even one that
  fails later (bad JSON, 404...).

### Expected result

Every request prints one line in the terminal where `npm start` runs:

```
Server is running on http://localhost:3000
GET /api/products 14:48:08
GET /api/products?search=MOUSE 14:48:09
POST /api/products 14:48:09
PUT /api/products/1 14:48:10
DELETE /api/products/3 14:48:10
```

---

## Exercise 2 – Search & validation (Intermediate)

> Support `GET /api/products?search=mouse` (case-insensitive on name).
> Reject a price ≤ 0 or a non-number with 400.

### What was done

- **Search**: `req.query.search` is read; both the search text and the name are
  put in lower case, then `includes()` keeps the matching products.
  Without `?search=`, all products are returned as before.
- **Validation**: `isValidPrice(price)` = a real number (`typeof price === 'number'`)
  that is greater than 0. Used in:
  - `POST`: the price is required and must be valid,
  - `PUT`: the price is optional, but if it is sent it must be valid.

### Expected result

| Request | Status | Response |
|---|---|---|
| `GET /api/products?search=mouse` | 200 | `[ Wireless Mouse ]` |
| `GET /api/products?search=MOUSE` | 200 | `[ Wireless Mouse ]` (case-insensitive) |
| `GET /api/products?search=key` | 200 | `[ Mechanical Keyboard ]` |
| `GET /api/products?search=zzz` | 200 | `[]` (nothing found is not an error) |
| `POST {"name":"Hub","price":39.9}` | 201 | the new product |
| `POST {"name":"Bad","price":0}` | **400** | `Price must be a number greater than 0` |
| `POST {"name":"Bad","price":-5}` | **400** | same message |
| `POST {"name":"Bad","price":"abc"}` | **400** | same message |
| `POST {"name":"Bad","price":"25"}` | **400** | same message (`"25"` is a string, not a number) |
| `POST {"price":10}` (no name) | **400** | `Name and price are required` |
| `PUT /api/products/1 {"price":-1}` | **400** | `Price must be a number greater than 0` |

---

## Exercise 3 – Persist to a file (Challenge)

> Load products from `products.json` at startup and rewrite the file after each
> POST/PUT/DELETE with fs. Data now survives restarts.

### What was done

- `loadProducts()`: at startup, reads `products.json` with `fs.readFileSync`
  and `JSON.parse`. If the file does not exist, it is created with the 3
  default products.
- `saveProducts()`: `fs.writeFileSync` + `JSON.stringify(products, null, 2)`,
  called after each successful POST, PUT and DELETE (not after a 400/404).
- `currentId` = biggest id in the file + 1, so an id is never reused after a
  restart.
- `nodemon.json` ignores `products.json`. Without it, nodemon would see the
  file change after every POST/PUT/DELETE and **restart the server each time**.

### Expected result

1. Add a product with POST → it appears in `products.json` straight away.
2. Stop the server (Ctrl+C) and run `npm start` again.
3. `GET /api/products` still returns the new product: **data survives restarts**.
4. Adding another product continues the ids (e.g. 5 after 4), no duplicate id.

Before, with the in-memory array, every restart went back to the 3 default products.

To reset the data, replace `products.json` with the 3 default products
(or delete it: it is recreated at the next start).

---

## How to test (PowerShell)

Run these in a **second** terminal while `npm start` is running.
Watch the first terminal: the logger prints a line for each request.

```powershell
$u = "http://localhost:3000/api/products"

# list / search / one product
Invoke-RestMethod $u
Invoke-RestMethod "$u`?search=MOUSE"
Invoke-RestMethod "$u/99"                       # 404

# create (201)
Invoke-RestMethod $u -Method Post -ContentType "application/json" -Body '{"name":"USB-C Hub","price":39.9}'

# invalid prices (400)
Invoke-RestMethod $u -Method Post -ContentType "application/json" -Body '{"name":"Bad","price":0}'
Invoke-RestMethod $u -Method Post -ContentType "application/json" -Body '{"name":"Bad","price":"abc"}'

# update (200) and delete (204)
Invoke-RestMethod "$u/1" -Method Put -ContentType "application/json" -Body '{"price":999}'
Invoke-RestMethod "$u/3" -Method Delete
```

Errors (400, 404) appear in red in PowerShell: that is normal, the message from
the API is shown in the error text. You can also test with Postman or the
browser (for the GET routes).
