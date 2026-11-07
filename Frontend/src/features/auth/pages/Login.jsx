import React from "react"
import "../auth.form.scss"
import { Link } from "react-router"
import { useAuth } from "../hooks/useAuth"
import { useState } from "react"
import { useNavigate } from "react-router"
import Loader from "../components/Loader"

const Login = () => {

    const {loading,handleLogin}=useAuth()
    const navigate=useNavigate()

    const [email,setEmail]=useState("")
    const [password,setPassword]=useState("")

    const handleSubmit = async (e) => {
        e.preventDefault();
       await handleLogin({email,password})
       navigate("/")
    }
   if(loading){
    return <Loader text="Signing you in..." />
   }

  return (
    <main>
        <div className="form-container">
            <h1>Login</h1>


            <form onSubmit={handleSubmit} >
            <div className="input-group">
                <label htmlFor="email">Email</label>
                <input onChange={(e)=>{setEmail(e.target.value)}}
                 type="email" id="email" name="email" placeholder="Enter your email" />
            </div>
            <div className="input-group">
                <label htmlFor="password">Password</label>
                <input onChange={(e)=>{setPassword(e.target.value)}}
                 type="password" id="password" name="password" placeholder="Enter your password" />
            </div>
            <button className="button primary-button">Login</button>

            </form>
                        <p><Link to="/forgot-password">Forgot password?</Link></p>
            <p>Don't have an account? <Link to="/register">Register here</Link></p>
  
        </div>
    </main>
  )    
}

export default Login