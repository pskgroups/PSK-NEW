import { useUserContext } from "@/context/UserContext";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { APP_VERSION_NAME } from "@/constants/appInfo";
import { BUILD_INFO } from "@/constants/buildInfo";
import { initDB } from "@/services/sqlitedb/db";
import { LoginUser } from "@/types";
import * as Application from "expo-application";
import { CameraView } from "expo-camera";
import { useCameraPermissions } from "expo-image-picker";
import * as LocalAuthentication from "expo-local-authentication";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  AppState,
  Dimensions,
  Image,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Svg, { Circle, Defs, Mask, Rect } from "react-native-svg";
import ClipboardListIcon from "../../components/svg/ClipboardListIcon";
import EyeIcon from "../../components/svg/EyeIcon";
import EyeOffIcon from "../../components/svg/EyeOffIcon";
import FileTextIcon from "../../components/svg/FileTextIcon";
import FingerPrintIcon from "../../components/svg/FingerPrintIcon";
import LockIcon from "../../components/svg/LockIcon";
import MailIcon from "../../components/svg/MailIcon";
import PackageIcon from "../../components/svg/PackageIcon";
import ReceiptIcon from "../../components/svg/ReceiptIcon";
import UserIcon from "../../components/svg/UserIcon";
import UsersIcon from "../../components/svg/UsersIcon";
import WalletIcon from "../../components/svg/WalletIcon";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { ToastContainer, useToast } from "../../components/ui/toast";
import {
  convertLoginResponseToTokens,
  loginApi,
  userAccessApi,
  registerPushTokenAPI,
} from "../../services/api/postAPI";
import {
  clearTokens,
  getBiometricEligible,
  getTokens,
  isTokenExpired,
  saveTokens,
  saveUser,
  setBiometricEligible,
} from "../../utils/storage";
import { registerForPushNotificationsAsync } from "@/services/registerForPushNotifications";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { clearPushToken, getPushToken, getStoredPushUser, savePushToken } from "@/utils/pushtokenStorage";

type LoginMode = "erp" | "passkey" | "biometric" | "mfa";

interface LoginScreenProps {
  onLogin: () => void;
  hasActiveSession?: boolean;
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Icon mapping for modules
const moduleIconMap: Record<string, React.ComponentType<any>> = {
  "Bill Track": FileTextIcon,
  Inventory: PackageIcon,
  Workforce: UsersIcon,
  "Site Expenses": ReceiptIcon,
  Tender: ClipboardListIcon,
  Accounts: WalletIcon,
  "Employee Self Service": UserIcon,
};

// Color mapping for module badges - light white background for all, white icons
const moduleColorMap: Record<
  string,
  { bg: string; icon: string; text: string }
> = {
  "Bill Track": {
    bg: "rgba(255, 255, 255, 0.25)",
    icon: "#ffffff",
    text: "#ffffff",
  },
  Inventory: {
    bg: "rgba(255, 255, 255, 0.25)",
    icon: "#ffffff",
    text: "#ffffff",
  },
  Workforce: {
    bg: "rgba(255, 255, 255, 0.25)",
    icon: "#ffffff",
    text: "#ffffff",
  },
  "Site Expenses": {
    bg: "rgba(255, 255, 255, 0.25)",
    icon: "#ffffff",
    text: "#ffffff",
  },
  Tender: {
    bg: "rgba(255, 255, 255, 0.25)",
    icon: "#ffffff",
    text: "#ffffff",
  },
  Accounts: {
    bg: "rgba(255, 255, 255, 0.25)",
    icon: "#ffffff",
    text: "#ffffff",
  },
  "Employee Self Service": {
    bg: "rgba(255, 255, 255, 0.25)",
    icon: "#ffffff",
    text: "#ffffff",
  },
};

// Carousel slides featuring modules and relevant content
const carouselSlides = [
  {
    id: 1,
    module: "Bill Track",
    title: "Bill Track",
    description:
      "Track and manage all your bills efficiently with real-time status updates, approvals, and comprehensive reporting.",
    highlight: "real-time status updates",
  },
  {
    id: 2,
    module: "Inventory",
    title: "Inventory",
    description:
      "Streamline your inventory operations with GRN processing, material tracking, and automated workflows.",
    highlight: "automated workflows",
  },
  {
    id: 3,
    module: "Workforce",
    title: "Workforce",
    description:
      "Manage your workforce effectively with attendance tracking, task allocation, and performance monitoring.",
    highlight: "performance monitoring",
  },
  {
    id: 4,
    module: "Site Expenses",
    title: "Site Expenses",
    description:
      "Monitor and control site expenses with detailed categorization, budget tracking, and expense approvals.",
    highlight: "budget tracking",
  },
  {
    id: 5,
    module: "Tender",
    title: "Tender",
    description:
      "Manage tenders from creation to award with document tracking, vendor management, and evaluation tools.",
    highlight: "vendor management",
  },
  {
    id: 6,
    module: "Employee Self Service",
    title: "Employee Self Service",
    description:
      "Access your personal information, leave requests, payslips, and employee services with self-service portal.",
    highlight: "self-service portal",
  },
];

export default function LoginScreen({
  onLogin
}: LoginScreenProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );

  const [bordercolor, setBordercolor] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toasts, showToast, removeToast } = useToast();
  const { refreshUser } = useUserContext();
  const { isConnected } = useNetworkStatus();
  const [currentSlide, setCurrentSlide] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const paginationAnimations = useRef(
    carouselSlides.map((_, index) => new Animated.Value(index === 0 ? 1 : 0)),
  ).current;
  const [loginMode, setLoginMode] = useState<LoginMode | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [isFirstLogin, setIsFirstLogin] = useState<boolean>(true);
  // console.log(isFirstLogin);

  // Simple PSK logo intro animation shown once while the login screen mounts.
  const [introDone, setIntroDone] = useState(false);
  const introOpacity = useRef(new Animated.Value(1)).current;
  const introLogoOpacity = useRef(new Animated.Value(0)).current;
  const introLogoScale = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(introLogoOpacity, { toValue: 1, duration: 550, useNativeDriver: true }),
        Animated.spring(introLogoScale, { toValue: 1, friction: 5, tension: 40, useNativeDriver: true }),
      ]),
      Animated.delay(450),
      Animated.timing(introOpacity, { toValue: 0, duration: 450, useNativeDriver: true }),
    ]).start(() => setIntroDone(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  console.log(isConnected)

  const [isCameraLoading, setIsCameraLoading] = useState(false);
  const [showWelcomeMessage, setShowWelcomeMessage] = useState(false);
  const [welcomeFirstName, setWelcomeFirstName] = useState("");
  const [isBiometricProcessing, setIsBiometricProcessing] = useState(false);

  // CAMERA
  const [showCamera, setShowCamera] = useState(false);
  const cameraRef = useRef<any>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [zoom] = useState(0.2); // 👈 zoom out
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const screenWidth = Dimensions.get("window").width;
  const screenHeight = Dimensions.get("window").height;
  const circleRadius = 135;
  const circleCenterX = screenWidth / 2;
  const circleCenterY = screenHeight / 2 - 80;
  const [cameraKey, setCameraKey] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const isAuthInProgress = isLoading || isBiometricProcessing;
  const emailRef = useRef(email);
  const passwordRef = useRef(password);
  useEffect(() => {
    emailRef.current = email;
  }, [email]);

  useEffect(() => {
    passwordRef.current = password;
  }, [password]);
  // =================================================
  // CHECK IF FIRST LOGIN & SET LOGIN MODE
  // =================================================
  const checkIfFirstLogin = async () => {
    try {
      const existingTokens = await getTokens();
      const biometricEligible = await getBiometricEligible();
      const tokensValid = existingTokens && !isTokenExpired(existingTokens.expiresAt);
      // Show biometric only if we have valid tokens AND user has completed ERP login at least once.
      // Otherwise (first install, or app data kept from previous install with stale tokens) show login screen.
      if (existingTokens) {
        setEmail(existingTokens.userInfo?.mailid ?? '');
      }
      if (tokensValid && biometricEligible) {
        setIsFirstLogin(false);
      } else {
        setIsFirstLogin(true);
        setLoginMode("erp");
      }
    } catch (error) {
      console.error("Error checking first login", error);
      setIsFirstLogin(true);
      setLoginMode("erp");
    }
  };

  // Determine available login options based on session and connectivity
  // useEffect(() => {
  //   checkIfFirstLogin();
  //   // console.log(isFirstLogin);
  // }, [checkIfFirstLogin]);

  const handleAppStateChange = useCallback((state: any) => {
    if (state === "active") {
      checkIfFirstLogin();
    }
  }, []);

  useEffect(() => {
    initDB();
    checkIfFirstLogin();
  }, []);

  // Clear errors when typing
  useEffect(() => {
    if (email.trim() && errors.email) {
      setErrors((prev) => ({ ...prev, email: undefined }));
    }
  }, [email]);

  useEffect(() => {
    if (password.trim() && errors.password) {
      setErrors((prev) => ({ ...prev, password: undefined }));
    }
  }, [password]);

  // Check login status when app comes to foreground
  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );
    return () => {
      subscription.remove();
    };
  }, [handleAppStateChange]);

  // Initialize pagination animations
  useEffect(() => {
    paginationAnimations.forEach((anim, index) => {
      anim.setValue(index === 0 ? 1 : 0);
    });
  }, []);

  // Auto-scroll carousel
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => {
        const next = (prev + 1) % carouselSlides.length;
        scrollViewRef.current?.scrollTo({
          x: next * SCREEN_WIDTH,
          animated: true,
        });
        // Animate pagination indicators smoothly
        paginationAnimations.forEach((anim, index) => {
          Animated.spring(anim, {
            toValue: index === next ? 1 : 0,
            tension: 50,
            friction: 7,
            useNativeDriver: false,
          }).start();
        });
        return next;
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [paginationAnimations]);

  const handleScroll = (event: any) => {
    const slideIndex = Math.round(
      event.nativeEvent.contentOffset.x / SCREEN_WIDTH,
    );
    if (
      slideIndex !== currentSlide &&
      slideIndex >= 0 &&
      slideIndex < carouselSlides.length
    ) {
      setCurrentSlide(slideIndex);
      // Animate pagination indicators smoothly
      paginationAnimations.forEach((anim, index) => {
        Animated.spring(anim, {
          toValue: index === slideIndex ? 1 : 0,
          tension: 50,
          friction: 7,
          useNativeDriver: false,
        }).start();
      });
    }
  };

  // ================= CAMERA SCREEN =================

  // =================================================
  // BIOMETRIC LOGIN
  // =================================================
  const handleBiometricLogin = async () => {
    setIsBiometricProcessing(true);
    setReadOnly(true);
    let keepUiLockedUntilNavigation = false;
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) {
        showToast("Biometric not supported", "error");
        return;
      }

      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!enrolled) {
        // showToast("No biometric enrolled", "error");
        // return;
        keepUiLockedUntilNavigation = true;
        onLogin(); // TESTING
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Authenticate to continue",
        fallbackLabel: "Use device passcode",
        disableDeviceFallback: false, // IMPORTANT
      });

      if (result.success) {
        keepUiLockedUntilNavigation = true;
        showToast("Biometric login success", "success");
        const savedRoute = await AsyncStorage.getItem("NOTIFICATION_ROUTE");

        if (savedRoute) {
          const route = JSON.parse(savedRoute);
          await AsyncStorage.removeItem("NOTIFICATION_ROUTE");
          router.replace(route);
        } else {
          onLogin();
        }
        try {
          const tokens = await getTokens();
          if (tokens?.userInfo?.firstname) {
            setWelcomeFirstName(tokens.userInfo.firstname);
            setShowWelcomeMessage(true);
            setTimeout(() => {
              onLogin();
            }, 2500);
          } else {
            onLogin();
          }
        } catch {
          onLogin();
        }
      } else {
        showToast("Biometric authentication failed", "error");
      }
    } catch (error) {
      console.error("Biometric login error:", error);
      showToast("An error occurred during biometric login. Please try again.", "error");
    } finally {
      if (!keepUiLockedUntilNavigation) {
        setIsBiometricProcessing(false);
        setReadOnly(false);
      }
    }
  };
  // const handleBiometricLogin = async () => {
  //   onLogin();
  // }

  // =================================================
  // CAMERA SCREEN
  // =================================================
  if (showCamera) {
    const screenWidth = Dimensions.get("window").width;
    const screenHeight = Dimensions.get("window").height;
    const CIRCLE_RADIUS = circleRadius;
    const circleCenterX = screenWidth / 2;
    const circleCenterY = screenHeight / 2 - 80;

    // Show captured image or error screen
    if (capturedImage || cameraError) {
      return (
        <View style={{ flex: 1, backgroundColor: "#fff" }}>
          <View
            style={{
              backgroundColor: "#004080",
              paddingVertical: 20,
              paddingHorizontal: 16,
              zIndex: 10,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontSize: 20,
                fontWeight: "600",
                textAlign: "center",
              }}
            >
              Face Login
            </Text>
          </View>

          {isCameraLoading && (
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
                backgroundColor: "rgba(255,255,255,0.95)",
              }}
            >
              <ActivityIndicator size={80} color="#004080" />
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: "#004080",
                  marginTop: 20,
                  textAlign: "center",
                }}
              >
                Please wait for face Authentication process
              </Text>
            </View>
          )}

          {!isCameraLoading && (
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              {capturedImage && (
                <View
                  style={{
                    width: CIRCLE_RADIUS * 2,
                    height: CIRCLE_RADIUS * 2,
                    borderRadius: CIRCLE_RADIUS,
                    overflow: "hidden",
                    borderWidth: 3,
                    borderColor: bordercolor === "green" ? "#00ff00" : "#000",
                  }}
                >
                  <Image
                    source={{ uri: capturedImage }}
                    style={{
                      flex: 1,
                      resizeMode: "cover",
                      transform: [{ scaleX: -1 }],
                    }}
                  />
                </View>
              )}

              {cameraError && (
                <View style={{ alignItems: "center", paddingHorizontal: 20 }}>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "600",
                      color: "#d32f2f",
                      marginBottom: 12,
                      textAlign: "center",
                    }}
                  >
                    {cameraError}
                  </Text>
                </View>
              )}
            </View>
          )}

          <View style={styles.cameraButtonContainer}>
            {cameraError && (
              <>
                <Button
                  style={{
                    width: 200,
                    height: 50,
                    borderRadius: 25,
                    backgroundColor: "#004080",
                  }}
                  onPress={() => {
                    setCapturedImage(null);
                    setCameraError(null);
                    setBordercolor("");
                    setCameraReady(false);
                    setCameraKey(prev => prev + 1);
                  }}
                >
                  Try again
                </Button>

                <TouchableOpacity
                  onPress={() => {
                    setShowCamera(false);
                    setCapturedImage(null);
                    setCameraError(null);
                    setBordercolor("");
                  }}
                  style={{ marginTop: 12 }}
                >
                  <Text style={{ color: "#000000" }}>Back</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      );
    }

    // Camera capture screen
    return (
      <View style={{ flex: 1, backgroundColor: "#fff" }}>
        <View
          style={{
            backgroundColor: "#004080",
            paddingVertical: 20,
            paddingHorizontal: 16,
            zIndex: 10,
          }}
        >
          <Text
            style={{
              color: "#fff",
              fontSize: 20,
              fontWeight: "600",
              textAlign: "center",
            }}
          >
            Face Login
          </Text>
        </View>
        <CameraView
          key={cameraKey}
          ref={cameraRef}
          style={{ flex: 1 }}
          facing="front"
          zoom={0}
          onCameraReady={() => setCameraReady(true)}
        />

        {/* White overlay with circular cutout */}
        {cameraReady && (
          <Svg
            width={screenWidth}
            height={screenHeight}
            style={StyleSheet.absoluteFill}
          >
            <Defs>
              <Mask id="mask">
                <Rect width="100%" height="100%" fill="white" />
                <Circle
                  cx={circleCenterX}
                  cy={circleCenterY}
                  r={CIRCLE_RADIUS}
                  fill="black"
                />
              </Mask>
            </Defs>
            <Rect width="100%" height="100%" fill="white" mask="url(#mask)" />
          </Svg>
        )}

        {!cameraReady && (
          <View style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: "#fff",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 20
          }}>
            <ActivityIndicator size="large" color="#004080" />
            <Text style={{ marginTop: 10 }}>Initializing camera…</Text>
          </View>
        )}

        {/* Circle border */}
        <View
          style={{
            position: "absolute",
            top: circleCenterY - CIRCLE_RADIUS,
            left: circleCenterX - CIRCLE_RADIUS,
            width: CIRCLE_RADIUS * 2,
            height: CIRCLE_RADIUS * 2,
            borderRadius: CIRCLE_RADIUS,
            borderWidth: 3,
            borderColor: bordercolor === "green" ? "#00ff00" : "#000",
          }}
        />

        {/* Circle Border & Buttons */}
        {/* <View style={styles.cameraOverlay}> */}
        {/* <View style={styles.faceCircleContainer}>
          </View> */}

        <View style={styles.cameraButtonContainer}>
          <Button
            style={{
              width: 200,
              height: 50,
              borderRadius: 25,
              backgroundColor: "#004080",
            }}
            disabled={isCameraLoading}
            onPress={async () => {
              setIsCameraLoading(true);
              const photo = await cameraRef.current.takePictureAsync({
                quality: 0.8,
                // skipProcessing: true,
              });
              setBordercolor("green");
              // const croppedphoto = await cropCircleArea(photo);
              setCapturedImage(photo.uri);

              const formData = new FormData();
              formData.append("photo", {
                uri: photo.uri,
                name: "face.jpg",
                type: "image/jpeg",
              } as any);
              formData.append("username", email);

              try {
                const response = await fetch(
                  "https://mobdev.techsigaram.com/api/dev/face/upload",
                  {
                    method: "POST",
                    body: formData,
                    headers: {
                      Accept: "application/json",
                    },
                  },
                );
                const result = await response.json();
                if (result.status === "success") {
                  showToast(
                    result.message || "Face uploaded successfully",
                    "success",
                  );
                  try {
                    const tokens = await getTokens();
                    if (tokens?.userInfo?.firstname) {
                      setWelcomeFirstName(tokens.userInfo.firstname);
                      setShowWelcomeMessage(true);
                      const savedRoute = await AsyncStorage.getItem("NOTIFICATION_ROUTE");

                      if (savedRoute) {
                        const route = JSON.parse(savedRoute);
                        await AsyncStorage.removeItem("NOTIFICATION_ROUTE");
                        router.replace(route);
                      } else {
                        onLogin();
                      }
                    } else {
                      onLogin();
                    }
                  } catch {
                    onLogin();
                  }
                } else {
                  setCameraError(result.message || "Upload failed");
                }
                setBordercolor("");
              } catch (error) {
                setCameraError("Face upload failed. Please try again.");
              } finally {
                setIsCameraLoading(false);
              }
            }}
          >
            {isCameraLoading ? "Loading..." : "Login"}
          </Button>

          <TouchableOpacity
            onPress={() => {
              setShowCamera(false);
              setCapturedImage(null);
              setCameraError(null);
              setBordercolor("");
            }}
            style={{ marginTop: 12 }}
          >
            <Text style={{ color: "#000000" }}>Back</Text>
          </TouchableOpacity>
        </View>
        {/* </View> */}
      </View>
    );
  }

  const validateForm = () => {
    const newErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!password || password.trim() === "") {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // const handleLogin = async () => {
  //   if (!validateForm()) {
  //     return;
  //   }

  //   setIsLoading(true);

  //   try {
  //     // Call login API (using email as username)
  //     const loginResponse = await loginApi(email, password);

  //     // console.log('loginResponse', loginResponse);

  //     if (
  //       !loginResponse ||
  //       loginResponse.access_token === "" ||
  //       loginResponse.access_token === null
  //     ) {
  //       showToast("Login failed. Please check your credentials.", "error");
  //       setIsLoading(false);
  //       return;
  //     }

  //     // Convert response to tokens format
  //     const tokens = convertLoginResponseToTokens(loginResponse);

  //     // Save tokens to storage
  //     await saveTokens(tokens);
  //     await setBiometricEligible();
  //     // Call user access API before proceeding
  //     const userAccessResponse = await userAccessApi(email);

  //     console.log("userAccessApi response:", userAccessResponse);

  //     // Check if userAccessResponse is valid and LOGINFLAG is not "false"
  //     // if (!userAccessResponse || !userAccessResponse.data || !Array.isArray(userAccessResponse.data) || userAccessResponse.data.length === 0) {
  //     //   // Clear tokens and user data if access check fails
  //     //   await clearTokens();
  //     //   showToast('User access not found. Please contact administrator.', 'error');
  //     //   setIsLoading(false);
  //     //   return;
  //     // }

  //     // Check LOGINFLAG from the first element of data array
  //     const userAccessData = userAccessResponse.data[0];
  //     if (!userAccessData || userAccessData.LOGINFLAG === "false") {
  //       // Clear tokens and user data if LOGINFLAG is false
  //       await clearTokens();
  //       showToast(
  //         "User access not found. Please contact administrator.",
  //         "error",
  //       );
  //       setIsLoading(false);
  //       return;
  //     }

  //     // Create user object and save
  //     const user: LoginUser = {
  //       id: loginResponse.userid,
  //       mailid: loginResponse.mailid,
  //       firstname: loginResponse.firstname,
  //       lastname: loginResponse.lastname,
  //       rolename: userAccessData.MOBUSERROLE,
  //       mobilenumber: loginResponse.mobilenumber,
  //       enabled: loginResponse.enabled,
  //       erprole: loginResponse.rolename,
  //       module: userAccessData.MODULENAMES,
  //     };
  //     await saveUser(user);

  //     // Refresh UserContext to update user data (only after access check passes)
  //     await refreshUser();

  //     // console.log('userAccessData', userAccessData.MOBUSERROLE);
  //     console.log('user data:', user);
  //     // console.log('tokens', tokens);

  //     // Show success message
  //     showToast("Login successful!", "success");

  //       // 🔔 REGISTER PUSH TOKEN
  //   try {
  //     const pushToken = await registerForPushNotificationsAsync();
  //     console.log("Push token result:", pushToken);

  //     if (pushToken) {
  //       await registerPushTokenAPI(user.id, pushToken, { token: pushToken });
  //       console.log("✅ Push token registered to backend");
  //     }
  //   } catch (pushError) {
  //     console.log("Push registration error:", pushError);
  //   }
  //     // Small delay to show success toast
  //     setTimeout(() => {
  //       onLogin();
  //       setIsLoading(false);
  //     }, 500);
  //   } catch (error) {
  //     console.error("Login error:", error);
  //     showToast("An error occurred during login. Please try again.", "error");
  //     setIsLoading(false);
  //   }
  // };


  const handleLogin = async () => {
    if (isLoading || isBiometricProcessing) return;

    // 🧠 Force latest input commit
    await new Promise(resolve => setTimeout(resolve, 0));

    const trimmedEmail = emailRef.current?.trim() || "";
    const trimmedPassword = passwordRef.current?.trim() || "";
    console.log(trimmedEmail, trimmedPassword)

    // 🔹 Validation
    const newErrors: { email?: string; password?: string } = {};

    if (!trimmedEmail) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!trimmedPassword) {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    // if (!isConnected) {
    //   showToast("No internet connection", "error");
    //   return;
    // }

    // 🔥 STEP 1: Force loader render FIRST
    setIsLoading(true);
    setReadOnly(true);

    // 🔥 CRITICAL: give React time to render loader
    await new Promise(resolve => setTimeout(resolve, 150));

    try {
      const platform = Platform.OS;

      // 🔹 CLEAR OLD TOKENS (before login)
      // 🔹 CLEAR OLD TOKENS + OLD PUSH TOKEN
      // await clearTokens();
      // await clearPushToken();
      // const pushToken = await registerForPushNotificationsAsync();

      // console.log("📲 Push Token being sent:", pushToken);
      // if (pushToken) {
      //   await savePushToken(pushToken);
      // }
      // 🔹 Check previous logged-in push user
      const oldPushUser = await getStoredPushUser();

      console.log("👤 Previous Push User:", oldPushUser);
      console.log("👤 Current Login User:", trimmedEmail);

      // 🔹 If different user, clear old token locally
      if (oldPushUser && oldPushUser !== trimmedEmail) {
        console.log("🗑 Different user detected. Clearing old push token.");

        await clearPushToken();
      }

      // 🔹 Try existing token first
      let pushToken = await getPushToken();

      // 🔹 Generate new token if none exists
      if (!pushToken) {
        pushToken = await registerForPushNotificationsAsync() || null;
      }

      console.log("📲 Push Token being sent:", pushToken);

      // 🔹 Save latest user-token mapping locally
      if (pushToken) {
        await savePushToken(pushToken, trimmedEmail);
      }

      const loginResponse = await loginApi(trimmedEmail, trimmedPassword, {
        platform,
        pushToken: pushToken || undefined,
      });
      console.log("LOGIN RESPONSE 👉", loginResponse);

      const isValidLogin =
        loginResponse &&
        typeof loginResponse.access_token === "string" &&
        loginResponse.access_token.length > 10 &&
        loginResponse.userid;

      if (!isValidLogin) {
        showToast("Invalid username or password", "error");

        // 👇 allow UI to render toast
        await new Promise(resolve => setTimeout(resolve, 300));

        return;
      }

      const tokens = convertLoginResponseToTokens(loginResponse);
      await saveTokens(tokens);
      await setBiometricEligible();

      const userAccessResponse = await userAccessApi(trimmedEmail);
      const userAccessData = userAccessResponse?.data?.[0];

      if (!userAccessData || userAccessData.LOGINFLAG === "false") {
        await clearTokens();
        showToast("User access not found. Contact admin.", "error");

        await new Promise(resolve => setTimeout(resolve, 300));

        return;
      }

      const user: LoginUser = {
        id: loginResponse.userid,
        mailid: loginResponse.mailid,
        firstname: loginResponse.firstname,
        lastname: loginResponse.lastname,
        rolename: userAccessData.MOBUSERROLE,
        mobilenumber: loginResponse.mobilenumber,
        enabled: loginResponse.enabled,
        erprole: loginResponse.rolename,
        module: userAccessData.MODULENAMES,
      };

      await saveUser(user);
      await refreshUser();

      // 🔥 STEP 2: Ensure toast renders
      showToast("Login successful!", "success");

      // 🔥 Give toast time to appear
      await new Promise(resolve => setTimeout(resolve, 500));

      const savedRoute = await AsyncStorage.getItem("NOTIFICATION_ROUTE");

      if (savedRoute) {
        const route = JSON.parse(savedRoute);
        await AsyncStorage.removeItem("NOTIFICATION_ROUTE");
        router.replace(route);
      } else {
        onLogin();
      }

    } catch (error: any) {
      console.error("Login error:", error);

      if (error?.response?.status === 401) {
        showToast("Invalid username or password", "error");
      } else if (error?.message?.includes("Network")) {
        showToast("Network error. Please check connection.", "error");
      } else {
        showToast("Something went wrong. Try again.", "error");
      }
    } finally {
      // 🔥 ALWAYS RESET UI
      setIsLoading(false);
      setReadOnly(false);
    }
  };
  return (
    <View style={styles.container}>
      <KeyboardAwareScrollView
        pointerEvents={isAuthInProgress ? "none" : "auto"}
        bottomOffset={62}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Feature carousel removed — the landing page shows only the login form. */}

        {/* Bottom Form Section */}
        <View style={styles.formSection}>
          <View style={styles.formContent}>
            <Image
              source={require("../../assets/images/psklogo_icon.jpg")}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.welcomeTitle}>Sign In</Text>
            <Text style={styles.welcomeSubtitle}>
              {isFirstLogin && showOptions
                ? "Use biometric authentication to sign in"
                : "Enter your credentials to access your account and manage your projects efficiently."}
            </Text>

            {/* Email & Password Fields - Only show when NO active session */}
            {isFirstLogin && (
              <>
                <View style={styles.inputGroup}>
                  <View
                    style={[
                      styles.inputWrapper,
                      errors.email && styles.inputError,
                    ]}
                  >
                    <View style={styles.inputIcon}>
                      <MailIcon
                        width={18}
                        height={18}
                        color={errors.email ? "#dc2626" : "#9ca3af"}
                      />
                    </View>
                    <Input
                      style={styles.inputWithIcon}
                      placeholder="Your email"
                      readOnly={readOnly}
                      value={email}
                      onChangeText={(text) => {
                        setEmail(text);
                        emailRef.current = text;
                      }}
                      onEndEditing={(e) => setEmail(e.nativeEvent.text)}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </View>
                  {errors.email && (
                    <Text style={styles.errorText}>{errors.email}</Text>
                  )}
                </View>

                {/* Password Field */}
                <View style={styles.inputGroup}>
                  <View
                    style={[
                      styles.inputWrapper,
                      errors.password && styles.inputError,
                    ]}
                  >
                    <View style={styles.inputIcon}>
                      <LockIcon
                        width={18}
                        height={18}
                        color={errors.password ? "#dc2626" : "#9ca3af"}
                      />
                    </View>
                    <Input
                      style={styles.inputWithIconAndToggle}
                      secureTextEntry={!showPassword}
                      placeholder="Your password"
                      value={password}
                      readOnly={readOnly}
                      onChangeText={(text) => {
                        setPassword(text);
                        passwordRef.current = text;
                      }}

                      onEndEditing={(e) => setPassword(e.nativeEvent.text)}
                    />
                    <TouchableOpacity
                      style={styles.passwordToggle}
                      disabled={isAuthInProgress}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOffIcon width={20} height={20} color="#6b7280" />
                      ) : (
                        <EyeIcon width={20} height={20} color="#6b7280" />
                      )}
                    </TouchableOpacity>
                  </View>
                  {errors.password && (
                    <Text style={styles.errorText}>{errors.password}</Text>
                  )}
                </View>
              </>
            )}

            {/* Login Options for Active Session - Face GIF centered (first row) and Biometric below */}
            {!isFirstLogin && (
              <View style={styles.loginOptionsContainer}>
                <View style={styles.faceRow}>
                  <TouchableOpacity
                    onPress={async () => {
                      if (!permission?.granted) {
                        const res = await requestPermission();
                        if (!res.granted) {
                          showToast("Camera permission required", "error");
                          return;
                        }
                      }
                      setShowCamera(true);
                    }}
                    // disabled={!isConnected || isAuthInProgress}
                    disabled={isAuthInProgress}
                    style={[
                      styles.faceButton,
                      // (!isConnected || isAuthInProgress) && styles.disabledButton,
                    ]}
                  >
                    <Image
                      source={require("../../assets/images/face_lock.gif")}
                      style={styles.faceGif}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.biometricRow}>
                  <TouchableOpacity
                    onPress={handleBiometricLogin}
                    // disabled={!isConnected || isAuthInProgress}
                    disabled={isAuthInProgress}
                    style={[
                      styles.loginOptionBadge,
                      // (!isConnected || isAuthInProgress) && styles.disabledButton,
                    ]}
                  >
                    {isBiometricProcessing ? (
                      <View style={styles.loginOptionIconLeft}>
                        <ActivityIndicator size="small" color="#004080" />
                      </View>
                    ) : (
                      <View style={styles.loginOptionIconLeft}>
                        <FingerPrintIcon width={24} height={24} color="#004080" />
                      </View>
                    )}
                    <Text style={styles.loginOptionLabel}>
                      {isBiometricProcessing ? "Processing..." : "Biometric"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Sign In Button - Only show when NO active session */}
            {isFirstLogin && (
              <Button
                onPress={handleLogin}
                style={styles.signInButton}
                disabled={isAuthInProgress}
                loading={isLoading}   // ✅ ADD THIS
              >
                Sign In

              </Button>
            )}

            {/* Branding */}
            <View style={styles.branding}>
              <Text style={styles.brandingText}>🔗 Powered by</Text>
              <TouchableOpacity
                disabled={isAuthInProgress}
                onPress={() => Linking.openURL("https://pskgroup.com/")}
              >
                <Text style={styles.copyright}>
                  © {new Date().getFullYear()} PSK Engineering Construction and
                  Co.,
                </Text>
              </TouchableOpacity>
              <Text style={styles.appVersion}>
                {/* Version {Application.nativeApplicationVersion ?? "0.0"} */}
                Version 1.0.87
              </Text>
              <Text style={styles.appBuildTime}>Built {BUILD_INFO.builtAt}</Text>
            </View>
          </View>
        </View>
      </KeyboardAwareScrollView>
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Logo intro animation — plays once while the screen loads, then fades out */}
      {!introDone && (
        <Animated.View style={[styles.introOverlay, { opacity: introOpacity }]} pointerEvents="none">
          <Animated.Image
            source={require("../../assets/images/psk_logo.png")}
            style={[
              styles.introLogo,
              { opacity: introLogoOpacity, transform: [{ scale: introLogoScale }] },
            ]}
            resizeMode="contain"
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#004080",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  carouselSection: {
    flex: 1,
    backgroundColor: "#004080",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: "hidden",
    minHeight: 280,
  },
  carousel: {
    flex: 1,
  },
  carouselSlide: {
    width: SCREEN_WIDTH,
    flex: 1,
    justifyContent: "flex-end",
    paddingBottom: 40,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === "ios" ? 50 : 40,
  },
  carouselContent: {
    zIndex: 1,
  },
  moduleBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    gap: 8,
  },
  moduleBadgeText: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  carouselTitle: {
    fontSize: 32,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 16,
    lineHeight: 40,
  },
  carouselDescription: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.9)",
    lineHeight: 24,
  },
  carouselHighlight: {
    fontWeight: "700",
    color: "#ffffff",
  },
  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 24,
    gap: 8,
  },
  paginationDot: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "#ffffff",
  },
  formSection: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 20,
    minHeight: 400,
  },
  formContent: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    paddingTop: 20,
  },
  logo: {
    width: 120,
    height: 60,
    alignSelf: "center",
    marginBottom: 24,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: "#6b7280",
    lineHeight: 20,
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 8,
  },
  inputWrapper: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    backgroundColor: "#f9fafb",
    height: 52,
    overflow: "hidden",
  },
  inputError: {
    borderColor: "#dc2626",
    borderWidth: 1,
    backgroundColor: "#fef2f2",
  },
  inputIcon: {
    width: 50,
    height: 52,
    justifyContent: "center",
    alignItems: "center",
  },
  inputWithIcon: {
    flex: 1,
    height: 52,
    borderWidth: 0,
    fontSize: 16,
    color: "#111827",
    paddingLeft: 0,
    paddingRight: 16,
    paddingTop: 0,
    paddingBottom: 0,
    margin: 0,
    backgroundColor: "transparent",
    ...(Platform.OS === "android" && {
      textAlignVertical: "center",
      includeFontPadding: false,
    }),
  },
  inputWithIconAndToggle: {
    flex: 1,
    height: 52,
    borderWidth: 0,
    fontSize: 16,
    color: "#111827",
    paddingLeft: 0,
    paddingRight: 52,
    paddingTop: 0,
    paddingBottom: 0,
    margin: 0,
    backgroundColor: "transparent",
    ...(Platform.OS === "android" && {
      textAlignVertical: "center",
      includeFontPadding: false,
    }),
  },
  passwordToggle: {
    position: "absolute",
    right: 16,
    height: "100%",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  errorText: {
    fontSize: 12,
    color: "#dc2626",
    marginTop: 6,
    marginLeft: 4,
  },
  signInButton: {
    height: 52,
    backgroundColor: "#004080",
    borderRadius: 12,
  },
  loginOptionsContainer: {
    marginTop: 8,
    marginBottom: 16,
    gap: 12,
    width: "100%",
    alignItems: "center",
  },
  faceRow: {
    width: "100%",
    alignItems: "center",
    marginBottom: 12,
  },
  faceButton: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#DBEAFE",
  },
  faceGif: {
    width: 60,
    height: 60,
    resizeMode: "contain",
  },
  biometricRow: {
    width: "100%",
    alignItems: "center",
  },
  loginOptionBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: "#DBEAFE",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    alignSelf: "stretch",
    width: "100%",
    justifyContent: "center",
  },
  disabledButton: {
    opacity: 0.8,
    backgroundColor: "#F3F4F6",
    borderColor: "#E5E7EB",
  },
  loginOptionIconLeft: {
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  loginOptionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#004080",
  },
  faceLockIcon: {
    width: 24,
    height: 24,
  },
  switchToERPButton: {
    marginTop: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  switchToERPText: {
    fontSize: 14,
    color: "#004080",
    fontWeight: "500",
  },
  branding: {
    alignItems: "center",
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  brandingText: {
    fontSize: 12,
    color: "#9ca3af",
    marginBottom: 4,
  },
  copyright: {
    fontSize: 12,
    color: "#004080",
    fontWeight: "600",
  },
  appVersion: {
    fontSize: 11,
    color: "#6b7280",
    marginTop: 6,
  },
  appBuildTime: {
    fontSize: 10,
    color: "#9ca3af",
    marginTop: 2,
  },
  introOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
    elevation: 1000,
  },
  introLogo: {
    width: 240,
    height: 130,
  },
  optionsText: { color: "#003366", fontWeight: "600" },

  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 12,
  },
  optionCard: {
    width: "48%",
    borderWidth: 1,
    borderColor: "#003366",
    borderRadius: 10,
    paddingVertical: 16,
    marginBottom: 12,
    alignItems: "center",
    backgroundColor: "#f8fafc",
  },
  optionCardText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#003366",
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    position: "absolute",
    width: "100%",
    height: "100%",
    pointerEvents: "box-none",
  },
  cameraButtonContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  faceCircleContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
  },
  faceLock: {
    width: 60,
    height: 60,
    alignSelf: "center",
    marginVertical: 12,
  },
});
