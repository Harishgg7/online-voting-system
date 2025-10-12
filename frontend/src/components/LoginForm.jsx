import { useState, useRef, useEffect } from "react";

export default function LoginForm({ onLoginSuccess }) {
  const [aadhar, setAadhar] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [otpValues, setOtpValues] = useState(Array(6).fill(""));
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);

  const aadharRef = useRef(null);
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

  const handleAadharSubmit = async (e) => {
    e.preventDefault();
    if (!/^\d{12}$/.test(aadhar)) {
      setError("Please enter a valid 12-digit Aadhaar number.");
      return;
    }
    setError("");
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setIsLoading(false);
    setIsOtpSent(true);
    setCountdown(30);
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (otpValues.some((val) => val === "")) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }
    setError("");
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setIsLoading(false);
    if (otpValues.join("") === "123456") {
      setIsSuccess(true);
    } else {
      setError("Invalid OTP. Please try again.");
      setOtpValues(Array(6).fill(""));
      otpRefs.current[0]?.focus();
    }
  };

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

  const handleResendOtp = async () => {
    if (countdown > 0 || isLoading) return;
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setCountdown(30);
    setIsLoading(false);
    setError("");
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

  const handleSubmit = isOtpSent ? handleOtpSubmit : handleAadharSubmit;

  return (
    <div className="animate-fadeIn">
      <h2 className="text-3xl font-bold text-center text-white mb-2">Secure E-Voting Portal</h2>
      <p className="text-center text-gray-400 mb-8">Verify your identity to proceed.</p>
      <form onSubmit={handleSubmit}>
        {!isOtpSent ? (
          <div className="mb-6 floating-label-group">
            <input type="text" id="aadhar" className="floating-input" placeholder=" " maxLength="12" value={aadhar} onChange={(e) => setAadhar(e.target.value)} ref={aadharRef} autoComplete="off"/>
            <label htmlFor="aadhar" className="floating-label">Aadhaar Number</label>
          </div>
        ) : (
          <div>
            <label className="block text-center text-gray-300 font-medium mb-3">Enter 6-Digit OTP</label>
            <div className="flex justify-center space-x-2">
              {otpValues.map((val, idx) => (
                <input key={idx} type="text" maxLength="1" className="otp-input" value={val} ref={(el) => (otpRefs.current[idx] = el)} onChange={(e) => handleOtpChange(idx, e.target.value)} onKeyDown={(e) => handleBackspace(idx, e)} onFocus={(e) => e.target.select()} />
              ))}
            </div>
            <div className="text-right mt-3">
              <button type="button" onClick={handleResendOtp} disabled={countdown > 0 || isLoading} className="text-sm text-blue-400 hover:underline disabled:text-gray-500 disabled:no-underline">
                {countdown > 0 ? `Resend in ${countdown}s` : "Resend OTP"}
              </button>
            </div>
          </div>
        )}
        <div className="text-red-400 text-sm my-4 h-5 text-center">{error}</div>
        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-300 flex items-center justify-center text-lg font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-1">
          <span id="button-text">{isOtpSent ? 'Verify & Proceed' : 'Send OTP'}</span>
        </button>
      </form>
    </div>
  );
}

