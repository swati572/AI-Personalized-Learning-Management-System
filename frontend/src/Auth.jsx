
import "./Auth.css";
import { useState } from "react";
import API from "./services/api";

function Auth({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setMessageType("");
    setLoading(true);

    try {
      if (isRegister) {
        const response = await API.post("/auth/register", {
          name,
          email,
          password,
        });

        setMessage(response.data.message || "Registration successful!");
        setMessageType("success");

        setIsRegister(false);
        setName("");
        setPassword("");
      } else {
        const response = await API.post("/auth/login", {
          email,
          password,
        });

        localStorage.setItem(
          "user",
          JSON.stringify(response.data.user)
        );

        setMessage("You logged in successfully!");
        setMessageType("success");

        onLogin(response.data.user);
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Something went wrong"
      );
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">

        <h1>✦ SmartLearn</h1>

        <h2>
          {isRegister ? "Create Your Account" : "Welcome Back!"}
        </h2>

        <p>
          {isRegister
            ? "Start your personalized learning journey."
            : "Login to continue your learning journey."}
        </p>

        <form onSubmit={handleSubmit}>

          {isRegister && (
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />

          {message && (
            <p className={`auth-message ${messageType}`}>
              {message}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : isRegister
              ? "Register"
              : "Login"}
          </button>

        </form>

        <div className="auth-switch">
          {isRegister
            ? "Already have an account?"
            : "Don't have an account?"}

          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setMessage("");
              setMessageType("");
            }}
          >
            {isRegister ? "Login" : "Register"}
          </button>
        </div>

      </div>
    </div>
  );
}

export default Auth;
