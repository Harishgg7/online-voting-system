import React, { useRef, useEffect, useState } from "react";
import Webcam from "react-webcam";
import * as faceLandmarksDetection from "@tensorflow-models/face-landmarks-detection";
import * as tf from '@tensorflow/tfjs';
import "@tensorflow/tfjs-backend-webgl";

// Eye/iris indices
const LEFT_EYE_INDICES = [33, 160, 158, 133, 153, 144];
const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380];
const LEFT_IRIS_INDICES = [468, 469, 470, 471, 472];
const RIGHT_IRIS_INDICES = [473, 474, 475, 476, 477];

const calculateEAR = (eye) => {
  const dist = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  const A = dist(eye[1], eye[5]); const B = dist(eye[2], eye[4]);
  const C = dist(eye[0], eye[3]);
  const ear = (A + B) / (2.0 * C);
  return ear;
};

const calculateIrisCenter = (irisIndices, keypoints, width, height) => {
  let sumX = 0, sumY = 0;
  irisIndices.forEach(index => {
    sumX += keypoints[index][0];
    sumY += keypoints[index][1];
  });
  return { x: sumX / irisIndices.length, y: sumY / irisIndices.length };
};

const VERIFICATION_STEPS = {
  FACE_POSITION: 'face_position', BLINK: 'blink',
  EYE_MOVEMENT: 'eye_movement', COMPLETED: 'completed'
};

const IrisMovementVerifier = ({ onVerified }) => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const isDetectorRef = useRef(false);  // Track which API we're using
  const [model, setModel] = useState(null);
  const [verified, setVerified] = useState(false);
  const [currentStep, setCurrentStep] = useState(VERIFICATION_STEPS.FACE_POSITION);
  const [faceDetected, setFaceDetected] = useState(false);
  const [eyeMovementData, setEyeMovementData] = useState({ left: [], right: [] });

  const transitionTimeout = useRef(null);
  const BLINK_THRESHOLD = 0.3; const REQUIRED_BLINKS = 1;
  const blinkCount = useRef(0); const blinked = useRef(false);
  const movementStartTime = useRef(null);
  const movementDuration = 3000;
  const requiredMovements = ['left', 'right'];
  const completedMovements = useRef(new Set());
  const targetFaceRect = useRef({ x: 0.35, y: 0.25, width: 0.3, height: 0.4 });

  // Draw face guide rect
  const drawFaceGuide = (ctx, width, height) => {
    const rect = targetFaceRect.current;
    const x = rect.x * width, y = rect.y * height;
    const w = rect.width * width, h = rect.height * height;
    ctx.strokeStyle = faceDetected ? "#10B981" : "#EF4444";
    ctx.lineWidth = 4; ctx.setLineDash([15, 10]); ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
    ctx.fillStyle = faceDetected ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)";
    ctx.fillRect(x, y, w, h);
    // corners + crosshair
    const cornerSize = 25; ctx.lineWidth = 5;
    ctx.strokeStyle = faceDetected ? "#10B981" : "#EF4444";
    // Top-left
    ctx.beginPath(); ctx.moveTo(x, y + cornerSize); ctx.lineTo(x, y); ctx.lineTo(x + cornerSize, y); ctx.stroke();
    // Top-right
    ctx.beginPath(); ctx.moveTo(x + w - cornerSize, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + cornerSize); ctx.stroke();
    // Bottom-left
    ctx.beginPath(); ctx.moveTo(x, y + h - cornerSize); ctx.lineTo(x, y + h); ctx.lineTo(x + cornerSize, y + h); ctx.stroke();
    // Bottom-right
    ctx.beginPath(); ctx.moveTo(x + w - cornerSize, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - cornerSize); ctx.stroke();
    ctx.strokeStyle = faceDetected ? "#10B981" : "#EF4444"; ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    const centerX = x + w / 2, centerY = y + h / 2;
    ctx.beginPath(); ctx.moveTo(centerX - 20, centerY); ctx.lineTo(centerX + 20, centerY);
    ctx.moveTo(centerX, centerY - 20); ctx.lineTo(centerX, centerY + 20); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = faceDetected ? "#10B981" : "#EF4444";
    ctx.font = "16px Arial"; ctx.textAlign = "center";
    const statusText = faceDetected ? "✓ Face Detected" : "Position Your Face";
    ctx.fillText(statusText, centerX, y - 10);
  };

  const drawEyeTracking = (predictions, ctx, width, height) => {
    if (predictions.length > 0) {
      // Handle different API formats
      let keypoints;
      if (predictions[0].scaledMesh) {
        // Legacy API format
        keypoints = predictions[0].scaledMesh;
      } else if (predictions[0].keypoints) {
        // Modern API format
        keypoints = predictions[0].keypoints.map(kp => [kp.x, kp.y, kp.z]);
      } else {
        console.warn('[IrisVerifier] Unexpected prediction format:', predictions[0]);
        return;
      }
      
      const leftIris = calculateIrisCenter(LEFT_IRIS_INDICES, keypoints, width, height);
      const rightIris = calculateIrisCenter(RIGHT_IRIS_INDICES, keypoints, width, height);
      ctx.strokeStyle = "#3B82F6"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(leftIris.x, leftIris.y, 8, 0, 2 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(rightIris.x, rightIris.y, 8, 0, 2 * Math.PI); ctx.stroke();
      // Eye bounding boxes
      const leftEye = LEFT_EYE_INDICES.map(index => ({ x: keypoints[index][0], y: keypoints[index][1] }));
      const rightEye = RIGHT_EYE_INDICES.map(index => ({ x: keypoints[index][0], y: keypoints[index][1] }));
      ctx.strokeStyle = "#8B5CF6"; ctx.lineWidth = 2;
      const leftEyeBox = getBoundingBox(leftEye); ctx.strokeRect(leftEyeBox.x, leftEyeBox.y, leftEyeBox.width, leftEyeBox.height);
      const rightEyeBox = getBoundingBox(rightEye); ctx.strokeRect(rightEyeBox.x, rightEyeBox.y, rightEyeBox.width, rightEyeBox.height);
    }
  };

  const getBoundingBox = (points) => {
    let minX = Math.min(...points.map(p => p.x));
    let maxX = Math.max(...points.map(p => p.x));
    let minY = Math.min(...points.map(p => p.y));
    let maxY = Math.max(...points.map(p => p.y));
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  };

  const isFaceInPosition = (predictions, width, height) => {
    if (predictions.length === 0) return false;
    
    // Handle different API formats
    let keypoints;
    if (predictions[0].scaledMesh) {
      // Legacy API format
      keypoints = predictions[0].scaledMesh;
    } else if (predictions[0].keypoints) {
      // Modern API format
      keypoints = predictions[0].keypoints.map(kp => [kp.x, kp.y, kp.z]);
    } else {
      console.warn('[IrisVerifier] Unexpected prediction format:', predictions[0]);
      return false;
    }
    
    const faceBox = getBoundingBox(keypoints.map(point => ({ x: point[0], y: point[1] })));
    const targetRect = targetFaceRect.current;
    const targetX = targetRect.x * width;
    const targetY = targetRect.y * height;
    const targetW = targetRect.width * width;
    const targetH = targetRect.height * height;
    const tolerance = 0.3;
    const bufferX = targetW * tolerance; const bufferY = targetH * tolerance;
    const faceCenterX = faceBox.x + faceBox.width / 2;
    const faceCenterY = faceBox.y + faceBox.height / 2;
    const faceSize = Math.max(faceBox.width, faceBox.height);
    const minFaceSize = Math.min(targetW, targetH) * 0.4;
    const maxFaceSize = Math.min(targetW, targetH) * 2.0;
    const inPosition = faceCenterX >= (targetX - bufferX) &&
      faceCenterX <= (targetX + targetW + bufferX) &&
      faceCenterY >= (targetY - bufferY) &&
      faceCenterY <= (targetY + targetH + bufferY);
    const goodSize = faceSize >= minFaceSize && faceSize <= maxFaceSize;
    return inPosition && goodSize;
  };

  const drawResults = (predictions, ctx, width, height) => {
    ctx.clearRect(0, 0, width, height);
    drawFaceGuide(ctx, width, height);
    if (predictions.length > 0) {
      drawEyeTracking(predictions, ctx, width, height);
    }
  };

  useEffect(() => {
    const loadModel = async () => {
      console.debug('[IrisVerifier] Initializing TensorFlow backend...');
      try {
        await tf.setBackend('webgl');
        await tf.ready();
        console.debug('[IrisVerifier] TensorFlow ready with backend:', tf.getBackend());
      } catch (backendErr) {
        console.error('[IrisVerifier] Error initializing TF backend:', backendErr);
        return;
      }

      // Try modern createDetector() API first (preferred)
      if (typeof faceLandmarksDetection.createDetector === 'function') {
        try {
          console.debug('[IrisVerifier] Using modern createDetector API');
          const modelName = faceLandmarksDetection.SupportedModels?.MediaPipeFaceMesh;
          if (!modelName) {
            throw new Error('MediaPipeFaceMesh model not found in SupportedModels');
          }
          const detectorConfig = {
            runtime: 'tfjs',
            maxFaces: 1,
            refineLandmarks: true, // Enable iris landmarks
          };
          const detector = await faceLandmarksDetection.createDetector(modelName, detectorConfig);
          console.debug('[IrisVerifier] Detector created successfully');
          setModel(detector);
          isDetectorRef.current = true;
          return;
        } catch (err) {
          console.warn('[IrisVerifier] Error with createDetector:', err);
        }
      }

      // Fall back to legacy load() API
      if (typeof faceLandmarksDetection.load === 'function') {
        try {
          console.debug('[IrisVerifier] Falling back to legacy load API');
          const packageName = faceLandmarksDetection.SupportedPackages?.mediapipeFacemesh;
          if (!packageName) {
            throw new Error('mediapipeFacemesh package not found in SupportedPackages');
          }
          const loadedModel = await faceLandmarksDetection.load(packageName, {
            maxFaces: 1,
            shouldLoadIrisModel: true
          });
          console.debug('[IrisVerifier] Model loaded successfully with legacy API');
          setModel(loadedModel);
          isDetectorRef.current = false;
          return;
        } catch (err) {
          console.error('[IrisVerifier] Error with legacy load:', err);
        }
      }

      console.error('[IrisVerifier] Failed to load model with any available API');
    };
    loadModel();

    const setupInitialCanvas = () => {
      if (webcamRef.current && webcamRef.current.video && canvasRef.current) {
        const video = webcamRef.current.video;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (video.videoWidth && video.videoHeight) {
          canvas.width = video.videoWidth; canvas.height = video.videoHeight;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          drawFaceGuide(ctx, canvas.width, canvas.height);
        }
      }
    };
    const timer = setTimeout(setupInitialCanvas, 1000);
    return () => clearTimeout(timer);
  }, []);

  // Eye movement detection logic
  const detectEyeMovement = (leftIris, rightIris, timestamp) => {
    setEyeMovementData(prev => {
      const newData = {
        left: [...prev.left.slice(-10), leftIris],
        right: [...prev.right.slice(-10), rightIris]
      };
      if (newData.left.length >= 3) {
        const leftMovement = analyzeMovement(newData.left);
        const rightMovement = analyzeMovement(newData.right);
        if (leftMovement && requiredMovements.includes(leftMovement)) {
          completedMovements.current.add(leftMovement);
        } else if (rightMovement && requiredMovements.includes(rightMovement)) {
          completedMovements.current.add(rightMovement);
        }
      }
      return newData;
    });
  };

  const analyzeMovement = (positions) => {
    if (positions.length < 3) return null;
    const recent = positions.slice(-3);
    const start = recent[0]; const end = recent[recent.length - 1];
    const deltaX = end.x - start.x; const deltaY = end.y - start.y;
    const threshold = 0.015;
    if (Math.abs(deltaX) > threshold || Math.abs(deltaY) > threshold) {
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        return deltaX > 0 ? 'right' : 'left';
      } else { return deltaY > 0 ? 'down' : 'up'; }
    }
    return null;
  };

  // Verification timeout (30 seconds)
  const VERIFICATION_TIMEOUT_MS = 30000;
  const startTime = useRef(Date.now());
  const [timeoutOccurred, setTimeoutOccurred] = useState(false);
  const faceStableCount = useRef(0);
  const REQUIRED_STABLE_FRAMES = 15; // Number of consecutive frames face must be stable

  // Main detect loop: with video and element validity checks!
  useEffect(() => {
    let animationFrameId;
    let isActive = true;  // Track if the effect is still active
    startTime.current = Date.now(); // Reset timer when effect starts
    
    const detect = async () => {
      // Don't continue if the effect has been cleaned up
      if (!isActive) return;
      
      // More lenient timeout for face positioning stage
      const currentTimeout = currentStep === VERIFICATION_STEPS.FACE_POSITION 
        ? VERIFICATION_TIMEOUT_MS * 1.5  // 50% more time for face positioning
        : VERIFICATION_TIMEOUT_MS;
      
      // Check for timeout
      if (!verified && !timeoutOccurred && Date.now() - startTime.current > currentTimeout) {
        console.debug('[IrisVerifier] Verification timeout occurred during step:', currentStep);
        setTimeoutOccurred(true);
        return;
      }

      if (
        !model ||
        !webcamRef.current ||
        !webcamRef.current.video ||
        !canvasRef.current ||
        !(webcamRef.current.video instanceof HTMLVideoElement) ||
        webcamRef.current.video.readyState !== 4 ||
        verified ||
        timeoutOccurred
      ) {
        // Only continue animation if we haven't verified or timed out
        if (!verified && !timeoutOccurred) {
          animationFrameId = requestAnimationFrame(detect);
        }
        return;
      }

      const video = webcamRef.current.video;
      const canvas = canvasRef.current;
      
      // Additional safety check for canvas
      if (!canvas) {
        if (!verified && !timeoutOccurred) {
          animationFrameId = requestAnimationFrame(detect);
        }
        return;
      }

      const width = video.videoWidth;
      const height = video.videoHeight;
      webcamRef.current.video.width = width;
      webcamRef.current.video.height = height;
      canvas.width = width;
      canvas.height = height;

      let predictions = [];
      try {
        // Use explicit type checking for better API detection
        if (typeof model.estimateFaces === 'function') {
          if (isDetectorRef.current) {
            // Modern API
            predictions = await model.estimateFaces(video, {
              flipHorizontal: false
            });
            console.debug('[IrisVerifier] Detection success:', predictions.length, 'faces');
          } else {
            // Legacy API
            predictions = await model.estimateFaces({
              input: video,
              returnTensors: false,
              flipHorizontal: false,
              predictIrises: true
            });
            console.debug('[IrisVerifier] Legacy detection success:', predictions.length, 'faces');
          }
        } else {
          console.warn('[IrisVerifier] Invalid model API shape');
        }
      } catch (err) {
        console.error('[IrisVerifier] Error in face detection:', err);
      }

      const faceInPosition = isFaceInPosition(predictions, width, height);
      setFaceDetected(faceInPosition);

      if (predictions.length > 0) {
        // Get keypoints based on API format
        let keypoints;
        if (predictions[0].scaledMesh) {
          keypoints = predictions[0].scaledMesh;
        } else if (predictions[0].keypoints) {
          keypoints = predictions[0].keypoints.map(kp => [kp.x, kp.y, kp.z]);
        }

        if (currentStep === VERIFICATION_STEPS.FACE_POSITION) {
          if (faceInPosition) {
            faceStableCount.current += 1;
            console.debug('[IrisVerifier] Face stable frames:', faceStableCount.current);
            
            if (faceStableCount.current >= REQUIRED_STABLE_FRAMES) {
              if (transitionTimeout.current) { clearTimeout(transitionTimeout.current); }
              console.debug('[IrisVerifier] Face position stable, moving to blink step');
              setCurrentStep(VERIFICATION_STEPS.BLINK);
              transitionTimeout.current = null;
              // Reset the timeout when moving to next step
              startTime.current = Date.now();
            }
          } else {
            // Reset stable counter if face moves out of position
            faceStableCount.current = 0;
            if (transitionTimeout.current) {
              clearTimeout(transitionTimeout.current);
              transitionTimeout.current = null;
            }
          }
        }
        else if (currentStep === VERIFICATION_STEPS.BLINK) {
          const leftEye = LEFT_EYE_INDICES.map((index) => ({ x: keypoints[index][0] / width, y: keypoints[index][1] / height }));
          const rightEye = RIGHT_EYE_INDICES.map((index) => ({ x: keypoints[index][0] / width, y: keypoints[index][1] / height }));
          const leftEAR = calculateEAR(leftEye); const rightEAR = calculateEAR(rightEye);
          const avgEAR = (leftEAR + rightEAR) / 2.0;
          if (avgEAR < BLINK_THRESHOLD) {
            if (!blinked.current) { blinked.current = true; blinkCount.current += 1; }
          } else { blinked.current = false; }
          if (blinkCount.current >= REQUIRED_BLINKS) {
            setCurrentStep(VERIFICATION_STEPS.EYE_MOVEMENT); movementStartTime.current = null;
          }
        }
        else if (currentStep === VERIFICATION_STEPS.EYE_MOVEMENT) {
          const leftIris = calculateIrisCenter(LEFT_IRIS_INDICES, keypoints, width, height);
          const rightIris = calculateIrisCenter(RIGHT_IRIS_INDICES, keypoints, width, height);
          detectEyeMovement(leftIris, rightIris, Date.now());
          if (completedMovements.current.size >= requiredMovements.length) {
            setCurrentStep(VERIFICATION_STEPS.COMPLETED);
            setVerified(true); onVerified(true);
          }
        }
        const ctx = canvasRef.current.getContext("2d");
        drawResults(predictions, ctx, width, height);
      } else {
        const ctx = canvasRef.current.getContext("2d");
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        drawFaceGuide(ctx, width, height);
      }
      animationFrameId = requestAnimationFrame(detect);
    };
    detect();
    
    // Cleanup function
    return () => {
      isActive = false;  // Mark the effect as cleaned up
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
      if (transitionTimeout.current) {
        clearTimeout(transitionTimeout.current);
      }
    };
  }, [model, verified, onVerified, currentStep, faceDetected, timeoutOccurred]);

  const getInstructionText = () => {
    switch (currentStep) {
      case VERIFICATION_STEPS.FACE_POSITION:
        return faceDetected ? "Perfect! Hold your position..." : "Please position your face within the green rectangle";
      case VERIFICATION_STEPS.BLINK:
        return `Blink ${REQUIRED_BLINKS} time${REQUIRED_BLINKS > 1 ? 's' : ''} (${blinkCount.current}/${REQUIRED_BLINKS})`;
      case VERIFICATION_STEPS.EYE_MOVEMENT:
        const completed = Array.from(completedMovements.current);
        const remaining = requiredMovements.filter(m => !completed.includes(m));
        return `Look ${remaining.join(' then ')} (${completed.length}/${requiredMovements.length} completed)`;
      case VERIFICATION_STEPS.COMPLETED:
        return "Verification completed!";
      default: return "Initializing camera...";
    }
  };
  const getProgress = () => {
    switch (currentStep) {
      case VERIFICATION_STEPS.FACE_POSITION: return faceDetected ? 25 : 0;
      case VERIFICATION_STEPS.BLINK: return 25 + (blinkCount.current / REQUIRED_BLINKS) * 25;
      case VERIFICATION_STEPS.EYE_MOVEMENT: return 50 + (completedMovements.current.size / requiredMovements.length) * 25;
      case VERIFICATION_STEPS.COMPLETED: return 100;
      default: return 0;
    }
  };

  // Reset verification state
  const handleRetry = () => {
    setTimeoutOccurred(false);
    setVerified(false);
    setCurrentStep(VERIFICATION_STEPS.FACE_POSITION);
    setFaceDetected(false);
    setEyeMovementData({ left: [], right: [] });
    blinkCount.current = 0;
    blinked.current = false;
    completedMovements.current = new Set();
    faceStableCount.current = 0;
    startTime.current = Date.now();
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      <div style={{ position: "relative", display: "inline-block" }}>
        {verified ? (
          <div className="text-green-500 font-bold text-center text-xl">
            Liveness verified ✔️
          </div>
        ) : timeoutOccurred ? (
          <div className="text-center">
            <div className="text-yellow-500 font-bold text-xl mb-4">
              Verification timed out
            </div>
            <button
              onClick={handleRetry}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            <Webcam
              ref={webcamRef}
              audio={false}
              width={640}
              height={480}
              screenshotFormat="image/jpeg"
              videoConstraints={{ facingMode: "user" }}
              className="rounded-lg shadow-lg"
              onLoadedMetadata={() => {
                setTimeout(() => {
                  if (webcamRef.current && webcamRef.current.video && canvasRef.current) {
                    const video = webcamRef.current.video;
                    const canvas = canvasRef.current;
                    const ctx = canvas.getContext("2d");
                    if (video.videoWidth && video.videoHeight) {
                      canvas.width = video.videoWidth;
                      canvas.height = video.videoHeight;
                      ctx.clearRect(0, 0, canvas.width, canvas.height);
                      drawFaceGuide(ctx, canvas.width, canvas.height);
                    }
                  }
                }, 100);
              }}
            />
            <canvas
              ref={canvasRef}
              style={{ position: "absolute", top: 0, left: 0, zIndex: 1,
                pointerEvents: "none", backgroundColor: "transparent" }}
              className="rounded-lg"
            />
          </>
        )}
      </div>
      <div className="w-full max-w-md">
        <div className="bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-500"
            style={{ width: `${getProgress()}%` }}
          ></div>
        </div>
      </div>
      <div className="text-center max-w-md">
        <div className="flex flex-col items-center">
          <div className={`text-lg font-medium mb-2 ${
            currentStep === VERIFICATION_STEPS.COMPLETED ? 'text-green-500' :
            currentStep === VERIFICATION_STEPS.FACE_POSITION && faceDetected ? 'text-green-500' :
            'text-white'
          }`}>
            {getInstructionText()}
          </div>
          {!verified && !timeoutOccurred && (
            <div className="text-sm text-gray-400">
              Time remaining: {Math.max(0, Math.ceil((VERIFICATION_TIMEOUT_MS - (Date.now() - startTime.current)) / 1000))}s
            </div>
          )}
        </div>
        <div className="flex justify-center space-x-2 mt-3">
          {Object.values(VERIFICATION_STEPS).map((step, index) => (
            <div
              key={step}
              className={`w-3 h-3 rounded-full ${
                currentStep === step ? 'bg-blue-500' :
                Object.values(VERIFICATION_STEPS).indexOf(currentStep) > index ? 'bg-green-500' :
                'bg-gray-400'
              }`}
            />
          ))}
        </div>
        {currentStep === VERIFICATION_STEPS.FACE_POSITION && (
          <div className="text-sm text-gray-300 mt-2">
            Position your face in the center of the rectangle. Make sure you're well-lit.
          </div>
        )}
        {currentStep === VERIFICATION_STEPS.EYE_MOVEMENT && (
          <div className="text-sm text-gray-300 mt-2">
            Look left, then right. Natural eye movements work best.
          </div>
        )}
      </div>
    </div>
  );
};

export default IrisMovementVerifier;
