
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../services/api";

function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const email = searchParams.get("email") || "";

  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [cooldown, setCooldown] = useState(60);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setTimeout(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setMessage("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const data = await api.post("/auth/verify-email", {
        email,
        otp
      });

      setSuccess(true);
      setMessage(data.message || "Email verified successfully.");
    } catch (error) {
      setMessage(error.message || "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setMessage("");

    try {
      setResendLoading(true);

      const data = await api.post("/auth/resend-otp", {
        email
      });

      setOtp("");
      setCooldown(60);
      setMessage(data.message || "A new OTP has been sent.");
    } catch (error) {
      setMessage(error.message || "Failed to resend OTP.");
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#080D18] flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111827] p-8 text-center">

        <h1 className="text-2xl font-bold text-white">
          Verify Your Email
        </h1>

        <p className="mt-3 text-sm text-gray-400">
          Enter the 6-digit OTP sent to your email.
        </p>

        <p className="mt-2 text-sm text-[#B6F34A]">
          {email}
        </p>

        <form onSubmit={handleVerify} className="mt-6">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, ""))
            }
            placeholder="Enter 6-digit OTP"
            disabled={success}
            className="w-full rounded-xl border border-white/10 bg-[#080D18] px-4 py-4 text-center text-2xl tracking-[10px] text-white outline-none focus:border-[#B6F34A]"
          />

          {message && (
            <p className={`mt-4 text-sm ${
              success ? "text-green-400" : "text-red-400"
            }`}>
              {message}
            </p>
          )}

          {!success ? (
            <>
              <button
                type="submit"
                disabled={loading || otp.length !== 6 || !email}
                className="mt-6 w-full rounded-xl bg-[#B6F34A] py-3 font-bold text-[#080D18] disabled:opacity-50"
              >
                {loading ? "Verifying..." : "Verify Email"}
              </button>

              <div className="mt-6 text-sm text-gray-400">
                Didn't receive the OTP?

                <button
                  type="button"
                  onClick={handleResendOTP}
                  disabled={
                    cooldown > 0 ||
                    resendLoading ||
                    !email
                  }
                  className="ml-2 font-semibold text-[#B6F34A] disabled:text-gray-500 disabled:cursor-not-allowed"
                >
                  {resendLoading
                    ? "Sending..."
                    : cooldown > 0
                    ? `Resend in ${cooldown}s`
                    : "Resend OTP"}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="mt-6 w-full rounded-xl bg-[#B6F34A] py-3 font-bold text-[#080D18]"
            >
              Go to Login
            </button>
          )}
        </form>

        {!email && (
          <p className="mt-4 text-sm text-red-400">
            Email address is missing. Please sign up again.
          </p>
        )}

        <Link
          to="/login"
          className="mt-6 inline-block text-sm text-gray-400 hover:text-[#B6F34A]"
        >
          Back to Login
        </Link>

      </div>
    </main>
  );
}

export default VerifyEmail;
