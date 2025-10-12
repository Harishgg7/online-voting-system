import { useState, useRef, useEffect } from "react";

// The component now accepts 'onLoginSuccess' as a prop
export default function LoginForm({ onLoginSuccess }) {

  // State management
  const [aadhar, setAadhar] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [otpValues, setOtpValues] = useState(Array(6).fill(""));
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);

  // Refs for input focus
  const aadharRef = useRef(null);
  const otpRefs = useRef([]);
  const countdownTimer = useRef(null);

  // Countdown timer effect
  useEffect(() => {
    if (countdown > 0) {
      countdownTimer.current = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(countdownTimer.current);
  }, [countdown]);

  // When 'isSuccess' becomes true, we now call the onLoginSuccess function after a delay
  useEffect(() => {
    if (isSuccess) {
      const transitionTimer = setTimeout(() => {
        onLoginSuccess(); // Call the function passed from App.jsx
      }, 2500);
      return () => clearTimeout(transitionTimer);
    }
  }, [isSuccess, onLoginSuccess]);

  const handleAadharSubmit = async () => {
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

  const handleOtpSubmit = async () => {
    if (otpValues.some((val) => val === "")) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }
    setError("");
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setIsLoading(false);
    if (otpValues.join("") === "123456") { // Test OTP
      setIsSuccess(true);
    } else {
      setError("Invalid OTP. Please try again.");
      setOtpValues(Array(6).fill(""));
      otpRefs.current[0]?.focus();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isLoading) return;
    isOtpSent ? handleOtpSubmit() : handleAadharSubmit();
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return; // Allow only digits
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
        <p className="text-gray-400 mt-2">Transitioning to home page...</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-3xl font-bold text-center text-white mb-2">Secure E-Voting Portal</h2>
      <p className="text-center text-gray-400 mb-8">Verify your identity to proceed.</p>

      <form onSubmit={handleSubmit}>
        {!isOtpSent ? (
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
              ref={aadharRef}
            />
            <label htmlFor="aadhar">Aadhaar Number</label>
          </div>
        ) : (
          <div>
            <p className="text-center text-gray-300 mb-4">Enter 6-digit OTP sent to your registered mobile number.</p>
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
            <div className="text-right mb-4">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={countdown > 0 || isLoading}
                className="text-sm text-blue-400 hover:underline disabled:text-gray-500 disabled:no-underline"
              >
                {countdown > 0 ? `Resend in ${countdown}s` : "Resend OTP"}
              </button>
            </div>
          </div>
        )}

        {error && <p className="error">{error}</p>}

        <button type="submit" disabled={isLoading}>
          {isLoading ? (
            <div className="spinner active" role="status" aria-label="Loading"></div>
          ) : (
            isOtpSent ? "Verify & Proceed" : "Send OTP"
          )}
        </button>
      </form>
    </div>
  );
}

