import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./auth-config.js";

const statusBox = document.querySelector("#authStatus");
const form = document.querySelector("#authForm");
const title = document.querySelector("#authTitle");
const help = document.querySelector("#authHelp");
const submit = document.querySelector("#authSubmit");
const nameField = document.querySelector("#authName");
const passwordField = document.querySelector("#authPassword");
const showLogin = document.querySelector("#showLogin");
const showSignup = document.querySelector("#showSignup");
const forgot = document.querySelector("#forgotPassword");
const signedInPanel = document.querySelector("#signedInPanel");
const accountState = document.querySelector("#accountState");
const memberEmail = document.querySelector("#memberEmail");

const configured = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("YOUR_PROJECT") &&
  SUPABASE_PUBLISHABLE_KEY.length > 20 &&
  !SUPABASE_PUBLISHABLE_KEY.includes("YOUR_SUPABASE");

let supabase = null;
let mode = "signup";

function message(text, isError = false) {
  statusBox.textContent = text;
  statusBox.style.display = "block";
  statusBox.style.borderLeftColor = isError ? "#b42318" : "var(--gold)";
}
function clearMessage() {
  statusBox.textContent = "";
  statusBox.style.display = "none";
}
function setMode(next) {
  mode = next;
  clearMessage();
  if (mode === "recovery") { form.hidden = false; signedInPanel.hidden = true; }
  const signup = mode === "signup";
  const recovery = mode === "recovery";
  title.textContent = signup ? "Create your free account" : recovery ? "Set a new password" : "Sign in";
  help.textContent = signup ? "Register with your email address. Verify your email before signing in." :
    recovery ? "Choose a new password for your account." : "Sign in with your verified email address.";
  nameField.closest("label")?.remove();
  nameField.style.display = signup ? "block" : "none";
  nameField.previousElementSibling.style.display = signup ? "block" : "none";
  passwordField.autocomplete = signup ? "new-password" : "current-password";
  passwordField.required = !recovery;
  passwordField.style.display = recovery ? "none" : "block";
  passwordField.previousElementSibling.style.display = recovery ? "none" : "block";
  submit.textContent = signup ? "Create free account" : recovery ? "Update password" : "Sign in";
  showLogin.style.display = signup ? "inline-flex" : "none";
  showSignup.style.display = signup ? "none" : "inline-flex";
  forgot.style.display = mode === "login" ? "inline-flex" : "none";
}
function renderSession(session) {
  const user = session?.user;
  signedInPanel.hidden = !user;
  accountState.textContent = user ? "You are signed in to your free Advocate Guide account." :
    "You are browsing as a guest. Sign in to access your account.";
  memberEmail.textContent = user?.email || "";
  if (user) {
    form.hidden = true;
    document.querySelector("#authTitle").textContent = "Welcome to Advocate Guide";
    document.querySelector("#authHelp").textContent = "Your free account is active.";
  } else {
    form.hidden = false;
  }
}

if (!configured) {
  message("Authentication is not connected yet. Add your Supabase Project URL and publishable key in auth-config.js after creating the project.", true);
  submit.disabled = true;
} else {
  supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      flowType: "pkce",
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  });

  supabase.auth.onAuthStateChange((event, session) => {
    renderSession(session);
    if (event === "PASSWORD_RECOVERY") setMode("recovery");
  });

  const { data: { session } } = await supabase.auth.getSession();
  renderSession(session);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearMessage();
    submit.disabled = true;
    try {
      const email = document.querySelector("#authEmail").value.trim().toLowerCase();
      const password = passwordField.value;
      if (mode === "signup") {
        if (password.length < 10) throw new Error("Use a password with at least 10 characters.");
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: {
            data: { full_name: nameField.value.trim().slice(0, 80) },
            emailRedirectTo: window.location.origin + window.location.pathname
          }
        });
        if (error) throw error;
        if (data.session) message("Account created. You are signed in.");
        else message("Registration received. Check your email and click the verification link before signing in.");
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        message("Signed in successfully.");
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        message("Password updated successfully.");
        setMode("login");
      }
    } catch (error) {
      message(error.message || "Authentication failed. Please try again.", true);
    } finally {
      submit.disabled = false;
    }
  });

  showLogin.addEventListener("click", () => setMode("login"));
  showSignup.addEventListener("click", () => setMode("signup"));
  forgot.addEventListener("click", async () => {
    const email = document.querySelector("#authEmail").value.trim().toLowerCase();
    if (!email) return message("Enter your email address first.", true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname
    });
    if (error) return message(error.message, true);
    message("If an account exists for this address, a password reset email has been sent.");
  });
  document.querySelector("#signOut").addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();
    if (error) return message(error.message, true);
    setMode("login");
    message("You have signed out.");
  });
}
