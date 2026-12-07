import { createHashRouter } from "react-router";
import Login from "./features/auth/pages/Login";
import Register from "./features/auth/pages/Register";
import Protected from "./features/auth/components/protected";
import Home from "./features/auth/interview/pages/Home";
import Interview from "./features/auth/interview/pages/interview";
import MockInterview from "./features/mock/pages/MockInterview";
import AtsAnalyzer from "./features/ats/pages/AtsAnalyzer";
import Dashboard from "./features/progress/pages/Dashboard";
import JobTracker from "./features/jobs/pages/JobTracker";
import Account from "./features/account/pages/Account";
import ForgotPassword from "./features/account/pages/ForgotPassword";
import ResetPassword from "./features/account/pages/ResetPassword";

// Hash-based paths work on static hosts without a server-side SPA rewrite.
export const router = createHashRouter([
    {
        path: "/login",
        element: <Login />
    },
    {
        path: "/register",
        element: <Register />
    },
    {
        path: "/",
        element: <Protected><Home /></Protected>
    },
    {
        path:"/interview/:interviewId",
        element: <Protected><Interview /></Protected>
    },
     {
        path: "/mock/:sessionId",
        element: <Protected><MockInterview /></Protected>
    },
        {
        path: "/ats/:interviewId",
        element: <Protected><AtsAnalyzer /></Protected>
    },
        {
        path: "/dashboard",
        element: <Protected><Dashboard /></Protected>
    },
        {
        path: "/jobs",
        element: <Protected><JobTracker /></Protected>
    },
     {
        path: "/account",
        element: <Protected><Account /></Protected>
    },
    {
        path: "/forgot-password",
        element: <ForgotPassword />
    },
    {
        path: "/reset-password/:token",
        element: <ResetPassword />
    }

])
