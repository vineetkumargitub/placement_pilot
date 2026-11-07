import { useState, useContext } from "react"
import { Link, useNavigate } from "react-router"
import "../style/account.scss"
import { AuthContext } from "../../auth/auth.context"
import { logout } from "../../auth/services/auth.api"
import { changePassword, deleteAccount, getErrorMessage } from "../services/account.api"

const Account = () => {
    const navigate = useNavigate()
    // useAuth ka handleLogout fail hone par setUser(null) skip kar deta hai, isliye context seedha use kiya
    const { user, setUser } = useContext(AuthContext)

    // ── logout ──
    const [ loggingOut, setLoggingOut ] = useState(false)
    const [ logoutError, setLogoutError ] = useState("")

    const handleLogout = async () => {
        setLoggingOut(true)
        setLogoutError("")
        try {
            await logout()
            setUser(null)
            navigate("/login")
        } catch {
            setLogoutError("Could not log out. Please try again.")
        } finally {
            setLoggingOut(false)
        }
    }

    // ── change password ──
    const [ current, setCurrent ] = useState("")
    const [ newPw, setNewPw ] = useState("")
    const [ confirm, setConfirm ] = useState("")
    const [ pwSaving, setPwSaving ] = useState(false)
    const [ pwError, setPwError ] = useState("")
    const [ pwSuccess, setPwSuccess ] = useState("")

    const handleChangePassword = async (e) => {
        e.preventDefault()
        setPwError("")
        setPwSuccess("")

        if (newPw.length < 8) return setPwError("New password must be at least 8 characters long.")
        if (newPw !== confirm) return setPwError("New passwords do not match.")

        setPwSaving(true)
        try {
            const data = await changePassword({ currentPassword: current, newPassword: newPw })
            setPwSuccess(data.message)
            setCurrent("")
            setNewPw("")
            setConfirm("")
        } catch (err) {
            setPwError(getErrorMessage(err))
        } finally {
            setPwSaving(false)
        }
    }

    // ── delete account ──
    const [ delPassword, setDelPassword ] = useState("")
    const [ delConfirm, setDelConfirm ] = useState("")
    const [ deleting, setDeleting ] = useState(false)
    const [ delError, setDelError ] = useState("")

    const handleDelete = async (e) => {
        e.preventDefault()
        setDelError("")
        setDeleting(true)
        try {
            await deleteAccount(delPassword)
            setUser(null)
            navigate("/login")
        } catch (err) {
            setDelError(getErrorMessage(err))
            setDeleting(false)
        }
    }

    return (
        <div className="account-page">
            <div className="account-wrap">
                <Link to="/" className="account-link">← Home</Link>
                <h1 className="account-title">Account</h1>

                {/* ── Profile ── */}
                <section className="account-card">
                    <h2>Profile</h2>
                    <div className="account-row"><span>Username</span><strong>{user?.username || "-"}</strong></div>
                    <div className="account-row"><span>Email</span><strong>{user?.email || "-"}</strong></div>
                    {logoutError && <p className="form-msg form-msg--error">{logoutError}</p>}
                    <button className="button secondary-button" onClick={handleLogout} disabled={loggingOut}>
                        {loggingOut ? "Logging out..." : "Log out"}
                    </button>
                </section>

                {/* ── Change password ── */}
                <section className="account-card">
                    <h2>Change password</h2>
                    <p className="account-hint">You'll stay logged in here. Other devices will be logged out.</p>
                    <form className="account-form" onSubmit={handleChangePassword}>
                        <label>Current password
                            <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
                        </label>
                        <label>New password
                            <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="At least 8 characters" required />
                        </label>
                        <label>Confirm new password
                            <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
                        </label>
                        {pwError && <p className="form-msg form-msg--error">{pwError}</p>}
                        {pwSuccess && <p className="form-msg form-msg--success">{pwSuccess}</p>}
                        <button className="button primary-button" disabled={pwSaving}>
                            {pwSaving ? "Saving..." : "Change password"}
                        </button>
                    </form>
                </section>

                {/* ── Danger zone ── */}
                <section className="account-card account-card--danger">
                    <h2>Delete account</h2>
                    <p className="account-hint">
                        This permanently deletes your account and everything in it: interview plans, mock interviews,
                        ATS checks, roadmap progress and tracked applications. This cannot be undone.
                    </p>
                    <form className="account-form" onSubmit={handleDelete}>
                        <label>Your password
                            <input type="password" value={delPassword} onChange={(e) => setDelPassword(e.target.value)} required />
                        </label>
                        <label>Type DELETE to confirm
                            <input value={delConfirm} onChange={(e) => setDelConfirm(e.target.value)} placeholder="DELETE" />
                        </label>
                        {delError && <p className="form-msg form-msg--error">{delError}</p>}
                        <button
                            className="button danger-button"
                            disabled={deleting || delConfirm !== "DELETE" || !delPassword}
                        >
                            {deleting ? "Deleting..." : "Delete my account"}
                        </button>
                    </form>
                </section>
            </div>
        </div>
    )
}

export default Account