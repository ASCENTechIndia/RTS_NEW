import { useState } from "react";
import { Formik, Form } from "formik";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserIcon } from "@/components/icons/user";
import { LockIcon } from "@/components/icons/lock";
import { RefreshCWIcon } from "@/components/icons/refresh-cw";
import { ShieldCheckIcon } from "@/components/icons/shield-check";
import { useAuth } from "@/context/AuthContext";
import {
    userIdLoginValidationSchema,
    zodToFormikValidate,
} from "@/validations/global.validation";
import {
    FieldError,
    FormValidationObserver,
} from "@/components/validation/FormValidationHelpers";

const Login = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { login } = useAuth();
    const applicationState = location.state || {};
    const ulbId = applicationState.ulbId || null;
    const deptId = applicationState.deptId || null;
    const serviceId = applicationState.serviceId || null;
    const serviceName = applicationState.serviceName || "";
    const serviceRate = applicationState.serviceRate ?? null;
    const serviceUrl = applicationState.serviceUrl || "";
    const [captchaValue, setCaptchaValue] = useState(generateCaptcha());
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    function generateCaptcha() {
        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
        let captcha = "";
        for (let i = 0; i < 5; i++) {
            captcha += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return captcha;
    }

    const refreshCaptcha = () => {
        setCaptchaValue(generateCaptcha());
    };

    const blockClipboard = (e) => {
        e.preventDefault();
    };

    const redirectAfterLogin = (user) => {
        const navigationState = {
            userId: user?.userId,
            ulbId: user?.ulbId || ulbId,
            deptId,
            serviceId,
            serviceName,
            serviceRate,
            user
        };

        if (serviceUrl) {
            navigate(serviceUrl, {
                state: navigationState
            });
            return;
        }

        navigate("/", {
            state: navigationState
        });
    };

    const handleLogin = async (values) => {
        setError("");

        const mobile = values.mobile.trim();
        const password = values.in_password.trim();

        if (!ulbId) {
            setError("ULB information not found");
            return;
        }

        setLoading(true);

        try {
            const response = await axios.post(`${import.meta.env.VITE_BASE_URL}/api/auth/login-proc`, { corpId: 10001, mobile, password, ulbId: Number(ulbId), logflag: "L" });

            const result = response.data;

            if (!result?.ok) {
                throw new Error( result?.message || result?.data?.errorMsg || "Login failed" );
            }

            const loginData = result?.data;

            if (Number(loginData?.errorCode) !== 9999) {
                throw new Error(loginData?.errorMsg || "Invalid login credentials");
            }

            const user = loginData?.user;
            const accessToken = loginData?.token;
            const newRefreshToken = loginData?.refreshToken;

            if (!user || !accessToken || !newRefreshToken) {
                throw new Error("User, access token or refresh token was not returned");
            }

            login(user, accessToken, newRefreshToken);
            redirectAfterLogin(user);
        } catch (err) {
            console.error("Login error:", err);
            setError( err?.response?.data?.message || err?.response?.data?.error || err?.message || "Login failed" );
            refreshCaptcha();
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="flex flex-col items-center px-4 py-6 sm:py-3">
            <motion.div initial={{ opacity: 0, y: 25, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45, ease: "easeOut" }} className="relative flex w-full max-w-3xl overflow-hidden rounded-3xl border border-gray-300 bg-white shadow-[0px_10px_30px_10px_rgba(0,0,0,0.15)]">
                <div className="relative hidden shrink-0 overflow-hidden bg-[#bad2fa] lg:block lg:w-[30%]">
                    <div className="absolute -right-130 top-1/2 h-160 w-160 -translate-y-1/2 rounded-full bg-white" />
                    <div className="absolute left-14 top-1/2 z-20 flex h-32.5 w-32.5 -translate-y-1/2 items-center justify-center rounded-full border-10 border-white bg-[#0E6E8C]">
                        <img src="/login-label.png" alt="Login" className="h-16 w-16 object-contain shadow" />
                    </div>
                </div>
                <div className="z-10 w-full p-5 lg:w-[70%] lg:px-1.5 lg:py-5">
                    <Formik
                        initialValues={{ mobile: "", in_password: "", captcha: "" }}
                        validate={zodToFormikValidate(() => userIdLoginValidationSchema(captchaValue))}
                        onSubmit={handleLogin}
                    >
                        {({ values, errors, touched, handleChange, handleBlur }) => (
                            <Form className="space-y-4">
                                <FormValidationObserver
                                    onValidationError={(validationErrors) => {
                                        if (validationErrors?.captcha) {
                                            refreshCaptcha();
                                        }
                                    }}
                                />
                                <motion.div initial={{ opacity: 0, x: 15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} data-field="mobile">
                                    <div className="sm:flex grid items-center gap-2">
                                        <div className="flex items-center gap-1">
                                            <UserIcon size={19} className="shrink-0 text-[#0E6E8C]" />
                                            <Label text="Mobile Number" required className="sm:w-36" />
                                            <span>:</span>
                                        </div>
                                        <Input id="mobile" name="mobile" type="tel" value={values.mobile} onChange={(e) => { const value = e.target.value.replace(/\D/g, ""); handleChange({ target: { name: "mobile", value } }); }} onBlur={handleBlur} placeholder="Enter mobile number" autoComplete="tel" maxLength={10} onCopy={blockClipboard} onPaste={blockClipboard} className={`h-11 rounded-xl border-gray-300 bg-gray-50 focus-visible:border-[#0E6E8C] focus-visible:ring-[#0E6E8C] ${touched.mobile && errors.mobile ? "border-red-500" : ""}`} />
                                    </div>
                                    <FieldError name="mobile" />
                                </motion.div>
                                <motion.div initial={{ opacity: 0, x: 15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }} data-field="in_password">
                                    <div className="sm:flex grid items-center gap-2">
                                        <div className="flex items-center gap-1">
                                            <LockIcon size={19} className="shrink-0 text-[#0E6E8C]" />
                                            <Label text="Password" required className="sm:w-36" />
                                            <span>:</span>
                                        </div>
                                        <Input id="in_password" name="in_password" type="password" value={values.in_password} onChange={handleChange} onBlur={handleBlur} placeholder="Enter password" autoComplete="current-password" onCopy={blockClipboard} onPaste={blockClipboard} className={`h-11 rounded-xl border-gray-300 bg-gray-50 focus-visible:border-[#0E6E8C] focus-visible:ring-[#0E6E8C] ${touched.in_password && errors.in_password ? "border-red-500" : ""}`} />
                                    </div>
                                    <FieldError name="in_password" />
                                </motion.div>
                                <motion.div initial={{ opacity: 0, x: 15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} data-field="captcha">
                                    <div className="sm:flex grid items-center gap-2">
                                        <div className="flex items-center gap-1">
                                            <ShieldCheckIcon size={19} className="shrink-0 text-[#0E6E8C]" />
                                            <Label text="CAPTCHA" required className="sm:w-36" />
                                            <span>:</span>
                                        </div>
                                        {/* <div className="flex flex-1 gap-2"> */}
                                        {/* <div className="flex h-11 flex-1 select-none items-center justify-center overflow-hidden rounded-xl border border-gray-300 bg-gray-100 font-mono text-lg font-bold tracking-[5px] text-[#0E6E8C]">{captchaValue}</div> */}
                                        <Input value={captchaValue} readOnly className="w-full  cursor-none bg-[#d7e2f8] border-0" />
                                        <Button type="button" variant="outline" onClick={refreshCaptcha} title="Refresh CAPTCHA"><RefreshCWIcon size={17} /></Button>
                                        {/* </div> */}
                                    </div>
                                    <Input id="captcha" name="captcha" value={values.captcha} onChange={handleChange} onBlur={handleBlur} placeholder="Enter CAPTCHA" autoComplete="off" onCopy={blockClipboard} onPaste={blockClipboard} className={`mt-2 h-11 rounded-xl border-gray-300 bg-gray-50 focus-visible:border-[#0E6E8C] focus-visible:ring-[#0E6E8C] ${touched.captcha && errors.captcha ? "border-red-500" : ""}`} />
                                    <FieldError name="captcha" />
                                </motion.div>
                                <Button type="submit" disabled={loading} className="h-11 w-full rounded-xl bg-[#0E6E8C] text-sm font-semibold text-white shadow-md hover:bg-blue-900">
                                    {loading ? <span className="flex items-center gap-2"><RefreshCWIcon size={16} />Logging in...</span> : "Login"}
                                </Button>
                                {error && <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-center text-sm font-medium text-red-600 underline">{error}</motion.div>}
                                <div className="flex flex-col items-center gap-3 text-xs sm:flex-row sm:justify-between">
                                    <Button
                                        type="button"
                                        variant="link"
                                        onClick={() =>
                                            navigate("/forgot-password", {
                                                state: applicationState
                                            })
                                        }
                                    >
                                        Forgot Password?
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="link"
                                        onClick={() =>
                                            navigate("/registration", {
                                                state: { ulbId, deptId, serviceId, serviceName, serviceRate, serviceUrl, userId: applicationState.userId }
                                            })
                                        }
                                    >
                                        New User Registration
                                    </Button>
                                </div>
                                <div className="flex items-center justify-center">
                                    <Button type="button" variant="outline" onClick={() => navigate("/otp-login", { state: { ulbId, deptId, serviceId, serviceName, serviceRate, serviceUrl, userId: applicationState.userId || sessionStorage.getItem("userId") || "SMCTT" } })} className="h-9 rounded-lg border-[#0E6E8C] px-3 text-[#0E6E8C] hover:bg-[#0E6E8C] hover:text-white">Login With OTP</Button>
                                </div>
                            </Form>
                        )}
                    </Formik>
                </div>
            </motion.div>
        </main>
    );
};

export default Login;