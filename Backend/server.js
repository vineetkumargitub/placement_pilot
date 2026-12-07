require("dotenv").config();
const app = require("./src/app");
const connectToDB = require("./src/config/database");

// Optional: Root health-check route so visiting "/" doesn't show "Cannot GET /"
app.get("/", (req, res) => {
  res.status(200).json({ status: "OK", message: "Placement Pilot API is running" });
});

const PORT = process.env.PORT || 3000;

connectToDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Database connection failed:", err);
  });