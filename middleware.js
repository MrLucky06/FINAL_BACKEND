const jwt = require("jsonwebtoken")

const auth = (req, res, next) => {
  const header = req.headers.authorization
  if (!header) return res.status(401).json({ message: "No token" })
  try {
    const token = header.split(" ")[1]
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ message: "Invalid token" })
  }
}

const errorHandler = (err, req, res, next) => {
  res.status(500).json({ message: err.message })
}

module.exports = { auth, errorHandler }
