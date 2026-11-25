const express =require("express")
const cookieParser=require("cookie-parser")
const cors=require("cors")
const { authLimiter, forgotPasswordLimiter, accountLimiter, aiLimiter } = require("./middlewares/limiters")

const app=express()

app.use(cookieParser())
app.use(express.json())
// app.use(cors({
//     origin:"http://localhost:5173",
//     credentials:true
// }))


const allowedOrigins = [
    "http://localhost:5173",
    "https://placement-pilot-blush.vercel.app"
];

app.use(cors({
    origin: function (origin, callback) {
        // Allow requests without an origin (e.g. Postman)
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error("Not allowed by CORS"));
        }
    },
    credentials: true
}));
//require all routes here
const authRouter=require("./routes/auth.routes")
const interviewRouter=require("./routes/interview.routes")
const mockRouter = require("./routes/mock.routes")
const atsRouter = require("./routes/ats.routes")
const progressRouter = require("./routes/progress.routes")
const jobRouter = require("./routes/job.routes")
const accountRouter = require("./routes/account.routes")

//rate limiters (ye routes se PEHLE hi lagte hain, aur specific path pehle)
app.use(["/api/auth/login", "/api/auth/register"], authLimiter)
app.use("/api/account/forgot-password", forgotPasswordLimiter)
app.use("/api/account", accountLimiter)
app.use(["/api/interview", "/api/mock", "/api/ats"], aiLimiter)

//using all routes here
app.use("/api/auth",authRouter)
app.use("/api/interview",interviewRouter)
app.use("/api/mock", mockRouter)
app.use("/api/ats", atsRouter)
app.use("/api/progress", progressRouter)
app.use("/api/jobs", jobRouter)
app.use("/api/account", accountRouter)

module.exports=app