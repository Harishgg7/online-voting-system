import { useState, useRef, useEffect } from "react";

export default function LoginForm() {
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [otpValues, setOtpValues] = useState(Array(6).fill(""));
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const aadharRef = useRef(null);
  const otpRefs = useRef([]);

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleAadharSubmit = async () => {
    const value = aadharRef.current.value;
    if (!/^\d{12}$/.test(value)) {
      setError("Please enter a valid 12-digit Aadhaar number.");
      return;
    }
    setError("");
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setIsOtpSent(true);
    setIsLoading(false);
    setCountdown(30);
    otpRefs.current[0]?.focus();
  };

  const handleOtpSubmit = async () => {
    if (otpValues.some((val) => val === "")) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }
    setError("");
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    if (otpValues.join("") === "123456") {
      // OTP success
      setIsLoading(false);
      alert("Verification Successful!"); // Replace with success UI
    } else {
      setError("Invalid OTP. Please try again.");
      setOtpValues(Array(6).fill(""));
      otpRefs.current[0]?.focus();
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    isOtpSent ? handleOtpSubmit() : handleAadharSubmit();
  };

  const handleOtpChange = (index, value) => {
    if (/^\d?$/.test(value)) {
      const newOtp = [...otpValues];
      newOtp[index] = value;
      setOtpValues(newOtp);
      if (value && index < 5) otpRefs.current[index + 1]?.focus();
    }
  };

  const handleBackspace = (index, e) => {
    if (e.key === "Backspace" && !otpValues[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const resendOtp = async () => {
    if (countdown > 0) return;
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setCountdown(30);
    setIsLoading(false);
  };

  return (
    <div>
      <h2 className="text-3xl font-bold text-center mb-2">Secure E-Voting Portal</h2>
      <p className="text-center text-gray-400 mb-8">Verify your identity to proceed.</p>

      <form onSubmit={handleSubmit}>
        {!isOtpSent && (
          <div className="mb-6">
            <input
              type="text"
              placeholder="Aadhaar Number"
              maxLength={12}
              ref={aadharRef}
              className="w-full p-3 rounded-lg bg-gray-700 border border-gray-400 text-white focus:border-blue-500 outline-none"
            />
          </div>
        )}

        {isOtpSent && (
          <div className="mb-4">
            <p className="text-center text-gray-300 mb-3">Enter 6-Digit OTP</p>
            <div className="flex justify-center space-x-2 mb-2">
              {otpValues.map((val, idx) => (
                <input
                  key={idx}
                  type="text"
                  maxLength={1}
                  value={val}
                  ref={(el) => (otpRefs.current[idx] = el)}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleBackspace(idx, e)}
                  className="w-12 h-12 text-center text-white bg-gray-700 border border-gray-400 rounded-md focus:border-blue-500 outline-none"
                />
              ))}
            </div>
            <div className="text-right mb-2">
              <button
                type="button"
                onClick={resendOtp}
                disabled={countdown > 0}
                className="text-sm text-blue-400 hover:underline disabled:text-gray-500 disabled:no-underline"
              >
                {countdown > 0 ? `Resend in ${countdown}s` : "Resend OTP"}
              </button>
            </div>
          </div>
        )}

        {error && <p className="text-red-400 text-sm mb-4 text-center">{error}</p>}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-blue-600 py-3 rounded-lg text-lg font-semibold hover:bg-blue-700 transition-all"
        >
          {isOtpSent ? "Verify & Proceed" : "Send OTP"}
        </button>
      </form>
    </div>
  );
}
