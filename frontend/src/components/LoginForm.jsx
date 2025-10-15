import { useState, useRef, useEffect } from "react";
import BlockchainCanvas from "./BlockchainCanvas";

export default function LoginForm({ onLoginSuccess }) {
  const [aadhar, setAadhar] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [otpValues, setOtpValues] = useState(Array(6).fill(""));
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);

  const otpRefs = useRef([]);
  const countdownTimer = useRef(null);

  useEffect(() => {
    if (countdown > 0) {
      countdownTimer.current = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(countdownTimer.current);
  }, [countdown]);
  
  useEffect(() => {
    if (isSuccess) {
      const transitionTimer = setTimeout(() => {
        onLoginSuccess();
      }, 2500);
      return () => clearTimeout(transitionTimer);
    }
  }, [isSuccess, onLoginSuccess]);

  // Aadhaar submit handler: fetch from backend
  const handleAadharSubmit = async (e) => {
    e.preventDefault();
    if (!/^\d{12}$/.test(aadhar)) {
      setError("Please enter a valid 12-digit Aadhaar number.");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aadhaar_number: aadhar })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to send OTP");
      setIsOtpSent(true);
      setCountdown(30);
      // For dev/testing, optionally show OTP: 
      // alert(`Dev OTP: ${data.dev_otp}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  };

  // OTP submit handler: verify OTP via backend
  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (otpValues.some((val) => val === "")) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aadhaar_number: aadhar,
          otp: otpValues.join("")
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "OTP verification failed");

      // -------- STORE AADHAAR IN LOCALSTORAGE HERE --------
      window.localStorage.setItem("aadhaar", aadhar);

      setIsSuccess(true);
    } catch (e) {
      setError(e.message);
      setOtpValues(Array(6).fill(""));
      otpRefs.current[0]?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  // OTP input logic
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otpValues];
    newOtp[index] = value;
    setOtpValues(newOtp);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };
  const handleBackspace = (index, e) => {
    if (e.key === "Backspace" && !otpValues[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  // Resend OTP handler
  const handleResendOtp = async () => {
    if (countdown > 0 || isLoading) return;
    setIsLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aadhaar_number: aadhar })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to resend OTP");
      setCountdown(30);
      setError(""); // Clear any past errors
    } catch (e) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="text-center">
        <div className="mx-auto h-24 w-24">
          <svg className="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
            <circle className="checkmark-circle" cx="26" cy="26" r="25"/>
            <path className="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-white mt-4">Verification Successful!</h2>
        <p className="text-gray-400 mt-2">Redirecting...</p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden">
      <BlockchainCanvas />
      <div className="absolute grid-overlay inset-0 pointer-events-none"></div>
      <div className="relative z-10">
        <h2 className="text-3xl font-bold text-center text-white mb-2" style={{fontWeight: 800}}>Secure E-Voting Portal</h2>
        <p className="text-center text-gray-400 mb-8">Verify your identity to proceed.</p>
        
        {!isOtpSent ? (
          <form onSubmit={handleAadharSubmit}>
            <div className="input-group">
              <input
                type="text"
                id="aadhar"
                maxLength="12"
                placeholder=" "
                autoComplete="off"
                inputMode="numeric"
                pattern="[0-9]*"
                required
                value={aadhar}
                onChange={(e) => setAadhar(e.target.value)}
              />
              <label htmlFor="aadhar">Aadhaar Number</label>
            </div>
            <p className="error">{error}</p>
            <button type="submit" disabled={isLoading}>
              {isLoading ? <div className="spinner" role="status"></div> : "Send OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit}>
            <p className="text-center text-gray-300 mb-4">Enter 6-digit OTP</p>
            <div className="otp-inputs">
              {otpValues.map((val, idx) => (
                <input
                  key={idx}
                  type="text"
                  maxLength="1"
                  inputMode="numeric"
                  value={val}
                  ref={(el) => (otpRefs.current[idx] = el)}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleBackspace(idx, e)}
                  onFocus={(e) => e.target.select()}
                  className="otp-input"
                />
              ))}
            </div>
            <p className="error">{error}</p>
            <button type="submit" disabled={isLoading}>
              {isLoading ? <div className="spinner" role="status"></div> : "Verify & Proceed"}
            </button>
            <div className="text-center mt-4">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={countdown > 0 || isLoading}
                className="text-sm bg-transparent w-auto p-0 shadow-none hover:shadow-none hover:bg-transparent text-blue-400 hover:underline disabled:text-gray-500 disabled:no-underline"
              >
                {countdown > 0 ? `Resend in ${countdown}s` : "Resend OTP"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
