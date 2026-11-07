import { useState } from "react"
import { Link, useParams } from "react-router"
import "../../auth/auth.form.scss"
import "../style/account.scss"
import { resetPassword, getErrorMessage } from "../services/account.api"

const ResetPassword = () => {
    const { token } = useParams()
    const [ password, setPassword ] = useState("")
    const [ confirm, setConfirm ] = useState("")
    const [ saving, setSaving ] = useState(false)
    const [ done, setDone ] = useState(false)
    const [ error, setError ] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")

        if (password.length < 8) {
            setError("Password must be at least 8 characters long.")
            return
        }
        if (password !== confirm) {
            setError("Passwords do not match.")
            return
        }

        setSaving(true)
        try {
            await resetPassword({ token, password })
            setDone(true)
        } catch (err) {
            setError(getErrorMessage(err))
        } finally {
            setSaving(false)
        }
    }

    return (
        <main>
            <div className="form-container">
                <h1>Set a new password</h1>

                {done ? (
                    <>
                        <p className="form-msg form-msg--success">Your password has been updated.</p>
                        <p><Link to="/login">Go to login</Link></p>
                    </>
                ) : (
                    <>
                        <form onSubmit={handleSubmit}>
                            <div className="input-group">
                                <label htmlFor="password">New password</label>
                                <input
                                    id="password"
                                    type="password"
                                    placeholder="At least 8 characters"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="input-group">
                                <label htmlFor="confirm">Confirm password</label>
                                <input
                                    id="confirm"
                                    type="password"
                                    placeholder="Type it again"
                                    value={confirm}
                                    onChange={(e) => setConfirm(e.target.value)}
                                    required
                                />
                            </div>
                            {error && <p className="form-msg form-msg--error">{error}</p>}
                            <button className="button primary-button" disabled={saving}>
                                {saving ? "Saving..." : "Update password"}
                            </button>
                        </form>
                        <p>Link expired? <Link to="/forgot-password">Request a new one</Link></p>
                    </>
                )}
            </div>
        </main>
    )
}

export default ResetPassword