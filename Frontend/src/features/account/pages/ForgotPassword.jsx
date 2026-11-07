import { useState } from "react"
import { Link } from "react-router"
import "../../auth/auth.form.scss"
import "../style/account.scss"
import { forgotPassword, getErrorMessage } from "../services/account.api"

const ForgotPassword = () => {
    const [ email, setEmail ] = useState("")
    const [ sending, setSending ] = useState(false)
    const [ done, setDone ] = useState(false)
    const [ error, setError ] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")
        setSending(true)
        try {
            await forgotPassword(email)
            setDone(true)
        } catch (err) {
            setError(getErrorMessage(err))
        } finally {
            setSending(false)
        }
    }

    return (
        <main>
            <div className="form-container">
                <h1>Forgot password</h1>

                {done ? (
                    <>
                        <p className="form-msg form-msg--success">
                            If an account exists for that email, we've sent a reset link. It works for 15 minutes.
                            Check your spam folder too.
                        </p>
                        <p><Link to="/login">Back to login</Link></p>
                    </>
                ) : (
                    <>
                        <p className="form-hint">Enter your email and we'll send you a link to set a new password.</p>
                        <form onSubmit={handleSubmit}>
                            <div className="input-group">
                                <label htmlFor="email">Email</label>
                                <input
                                    id="email"
                                    type="email"
                                    placeholder="Enter your email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                            {error && <p className="form-msg form-msg--error">{error}</p>}
                            <button className="button primary-button" disabled={sending}>
                                {sending ? "Sending..." : "Send reset link"}
                            </button>
                        </form>
                        <p><Link to="/login">Back to login</Link></p>
                    </>
                )}
            </div>
        </main>
    )
}

export default ForgotPassword