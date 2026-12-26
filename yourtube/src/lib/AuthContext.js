import { toast } from "sonner";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { useState } from "react";
import { createContext } from "react";
import { provider, auth } from "./firebase";
import axiosInstance from "./axiosinstance";
import { useEffect, useContext } from "react";

const UserContext = createContext();
let signupname = "";

const getdeviceid = () => {
  let id = localStorage.getItem("deviceid");
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(36)).join("");
    localStorage.setItem("deviceid", id);
  }
  return id;
};
const getlocation = async () => {
  try {
    const res = await fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en");
    const data = await res.json();
    return [data.city, data.principalSubdivision].filter(Boolean).join(", ");
  } catch (error) {
    console.log(error);
    return "";
  }
};

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [pending, setpending] = useState(null);
  const [otp, setotp] = useState("");
  const [guesttheme, setguesttheme] = useState("dark");
  const theme = user?.theme || guesttheme;

  useEffect(() => {
    const hour = new Date(Date.now() + 5.5 * 3600000).getUTCHours();
    setguesttheme(hour >= 10 && hour < 12 ? "light" : "dark");
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const login = (userdata) => {
    setUser(userdata);
    localStorage.setItem("user", JSON.stringify(userdata));
  };
  const logout = async () => {
    setUser(null);
    setpending(null);
    localStorage.removeItem("user");
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error during sign out:", error);
    }
  };
  const toggletheme = async () => {
    const next = theme === "dark" ? "light" : "dark";
    if (!user) return setguesttheme(next);
    login({ ...user, theme: next });
    try {
      await axiosInstance.patch(`/user/theme/${user._id}`, { theme: next });
    } catch (error) {
      console.error(error);
    }
  };
  const sync = async (firebaseuser, code) => {
    try {
      const response = await axiosInstance.post("/user/login", {
        idToken: await firebaseuser.getIdToken(),
        name: firebaseuser.displayName || signupname || firebaseuser.email.split("@")[0],
        image: firebaseuser.photoURL || "https://github.com/shadcn.png",
        deviceId: getdeviceid(),
        location: await getlocation(),
        otp: code,
      });
      setotp("");
      if (response.data.otpRequired) return setpending(firebaseuser);
      setpending(null);
      login(response.data.result);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not sign in");
      if (error.response?.status !== 400) logout();
    }
  };
  const handlegooglesignin = async () => {
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error(error);
    }
  };
  const emailsignin = (email, password) => {
    signupname = "";
    return signInWithEmailAndPassword(auth, email, password);
  };
  const emailsignup = async (name, email, password) => {
    signupname = name;
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName: name });
  };
  const resetpassword = (email) => sendPasswordResetEmail(auth, email);
  useEffect(() => {
    const unsubcribe = onAuthStateChanged(auth, (firebaseuser) => {
      if (firebaseuser) sync(firebaseuser);
    });
    return () => unsubcribe();
  }, []);

  return (
    <UserContext.Provider value={{ user, login, logout, handlegooglesignin, emailsignin, emailsignup, resetpassword, theme, toggletheme }}>
      {children}
      {pending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            className="bg-white rounded-lg p-6 w-full max-w-sm space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              sync(pending, otp);
            }}
          >
            <h2 className="text-lg font-semibold">Verify it's you</h2>
            <p className="text-sm text-gray-600">Enter the code sent to {pending.email}</p>
            <input
              className="w-full border rounded px-3 py-2"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setotp(e.target.value)}
              required
            />
            <div className="flex justify-between">
              <button type="button" className="text-sm underline" onClick={() => sync(pending)}>Resend code</button>
              <button type="button" className="text-sm underline" onClick={logout}>Cancel</button>
              <button type="submit" className="bg-blue-600 text-white rounded px-4 py-2 text-sm">Verify</button>
            </div>
          </form>
        </div>
      )}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
