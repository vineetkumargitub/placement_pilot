const express =require("express")
const cookieParser=require("cookie-parser")
const cors=require("cors")

const app=express()

app.use(cookieParser())
app.use(express.json())
app.use(cors({
    origin:"http://localhost:5173",
    credentials:true
}))
//require all routes here
const authRouter=require("./routes/auth.routes")
const interviewRouter=require("./routes/interview.routes")
const mockRouter = require("./routes/mock.routes")
const atsRouter = require("./routes/ats.routes")
const progressRouter = require("./routes/progress.routes")
const jobRouter = require("./routes/job.routes")

//using all routes here
app.use("/api/auth",authRouter)
app.use("/api/interview",interviewRouter)
app.use("/api/mock", mockRouter)
app.use("/api/ats", atsRouter)
app.use("/api/progress", progressRouter)
app.use("/api/jobs", jobRouter)

module.exports=app