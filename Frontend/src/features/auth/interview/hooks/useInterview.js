import { getAllInterviewReports, generateInterviewReport, getInterviewReportById, generateResumePdf } from "../services/interview.api"
import { useContext, useEffect } from "react"
import { InterviewContext } from "../interview.context"
import { useParams } from "react-router"


export const useInterview = () => {

    const context = useContext(InterviewContext)
    const { interviewId } = useParams()

    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider")
    }

    const { loading, setLoading, report, setReport, reports, setReports } = context

   
const generateReport = async ({ jobDescription, selfDescription, resumeFile }) => {
    setLoading(true);

    try {
        const response = await generateInterviewReport({
            jobDescription,
            selfDescription,
            resumeFile
        });

        if (!response?.interviewReport) {
            throw new Error("The server did not return an interview report.");
        }

        setReport(response.interviewReport);
        return response.interviewReport;
    } catch (error) {
        console.error(
            "Generate report failed:",
            error.response?.data || error.message
        );
        throw new Error(error.response?.data?.message || "Could not generate the interview strategy. Please try again.");
    } finally {
        setLoading(false);
    }
};

const getReportById = async (interviewId) => {
    setLoading(true);

    try {
        const response = await getInterviewReportById(interviewId);

        if (!response?.interviewReport) {
            throw new Error("The server did not return this interview report.");
        }

        setReport(response.interviewReport);
        return response.interviewReport;
    } catch (error) {
        console.error(
            "Get report failed:",
            error.response?.data || error.message
        );
        return null;
    } finally {
        setLoading(false);
    }
};

const getReports = async () => {
    setLoading(true);

    try {
        const response = await getAllInterviewReports();
        const interviewReports = response?.interviewReports ?? [];

        setReports(interviewReports);
        return interviewReports;
    } catch (error) {
        console.error(
            "Get reports failed:",
            error.response?.data || error.message
        );
        return null;
    } finally {
        setLoading(false);
    }
};


    const getResumePdf = async (interviewReportId) => {
        setLoading(true)
        let response = null
        try {
            response = await generateResumePdf({ interviewReportId })
            const url = window.URL.createObjectURL(new Blob([ response ], { type: "application/pdf" }))
            const link = document.createElement("a")
            link.href = url
            link.setAttribute("download", `resume_${interviewReportId}.pdf`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.setTimeout(() => window.URL.revokeObjectURL(url), 1000)
        }
        catch (error) {
            console.error("Resume PDF download failed:", error.response?.data || error.message)
            throw new Error(error.response?.data?.message || "Could not generate the resume PDF. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        } else {
            getReports()
        }
    }, [ interviewId ])

    return { loading, report, reports, generateReport, getReportById, getReports, getResumePdf }

}
