(() => {
  "use strict";

  const ACCOUNTS_KEY = "tablemates.demoAccounts.v1";
  const SESSION_KEY = "tablemates.demoSession.v1";
  const ITERATIONS = 210000;
  const encoder = new TextEncoder();

  const getMessage = () => document.getElementById("authMessage");

  function showMessage(text, kind) {
    const message = getMessage();
    if (!message) return;
    message.textContent = text;
    message.classList.toggle("is-error", kind === "error");
    message.classList.toggle("is-success", kind === "success");
  }

  function readAccounts() {
    const stored = localStorage.getItem(ACCOUNTS_KEY);
    if (!stored) return [];
    const accounts = JSON.parse(stored);
    if (!Array.isArray(accounts)) {
      throw new Error("Demo account data is not in the expected format.");
    }
    return accounts;
  }

  function toBase64(bytes) {
    return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
  }

  function fromBase64(value) {
    return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
  }

  async function hashPassword(password, salt) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("Password hashing is unavailable in this browser. Try a recent browser over localhost or HTTPS.");
    }
    const key = await window.crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const bits = await window.crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS },
      key,
      256
    );
    return new Uint8Array(bits);
  }

  async function makePasswordHash(password) {
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const hash = await hashPassword(password, salt);
    return { salt: toBase64(salt), passwordHash: toBase64(hash) };
  }

  function currentAccount() {
    const email = localStorage.getItem(SESSION_KEY);
    if (!email) return null;
    const account = readAccounts().find((item) => item.email === email);
    if (!account) localStorage.removeItem(SESSION_KEY);
    return account || null;
  }

  function handleAuthenticationError(error) {
    console.error("Demo authentication failed:", error);
    const message = error instanceof Error
      && error.message.startsWith("Password hashing is unavailable in this browser.")
      ? error.message
      : "We couldn't complete this demo step. Check that browser storage is enabled, then try again.";
    showMessage(message, "error");
  }

  function initializeSignup() {
    const form = document.getElementById("signupForm");
    const password = document.getElementById("signupPassword");
    const confirmPassword = document.getElementById("signupConfirmPassword");
    const validatePasswordMatch = () => {
      confirmPassword.setCustomValidity(
        confirmPassword.value && confirmPassword.value !== password.value
          ? "Passwords do not match."
          : ""
      );
    };
    password.addEventListener("input", validatePasswordMatch);
    confirmPassword.addEventListener("input", validatePasswordMatch);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      validatePasswordMatch();
      if (!form.reportValidity()) return;

      const name = document.getElementById("signupName").value.trim();
      const email = document.getElementById("signupEmail").value.trim().toLowerCase();
      if (!name) {
        showMessage("Please enter your full name.", "error");
        return;
      }

      try {
        const accounts = readAccounts();
        if (accounts.some((account) => account.email === email)) {
          showMessage("An account with this email already exists in this browser. Try logging in instead.", "error");
          return;
        }
        const credentials = await makePasswordHash(password.value);
        accounts.push({ name, email, ...credentials });
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
        form.reset();
        window.location.assign(`login.html?registered=${encodeURIComponent(email)}`);
      } catch (error) {
        handleAuthenticationError(error);
      }
    });
  }

  function initializeLogin() {
    const params = new URLSearchParams(window.location.search);
    const registeredEmail = params.get("registered");
    if (registeredEmail) {
      document.getElementById("loginEmail").value = registeredEmail;
      showMessage("Your demo account was created. Log in with your email and password.", "success");
    } else if (params.get("loggedOut") === "1") {
      showMessage("You have been logged out of your demo account.", "success");
    }

    document.getElementById("loginForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      if (!form.reportValidity()) return;

      const email = document.getElementById("loginEmail").value.trim().toLowerCase();
      const password = document.getElementById("loginPassword").value;
      try {
        const account = readAccounts().find((item) => item.email === email);
        if (!account) {
          showMessage("We could not find a demo account with that email. Check it or create an account.", "error");
          return;
        }
        const candidate = await hashPassword(password, fromBase64(account.salt));
        if (toBase64(candidate) !== account.passwordHash) {
          showMessage("That password does not match this demo account. Please try again.", "error");
          return;
        }
        localStorage.setItem(SESSION_KEY, account.email);
        form.reset();
        window.location.assign("account.html");
      } catch (error) {
        handleAuthenticationError(error);
      }
    });
  }

  function initializeAccount() {
    try {
      const account = currentAccount();
      if (!account) {
        window.location.replace("login.html");
        return;
      }
      document.getElementById("accountName").textContent = account.name;
      document.getElementById("profileName").textContent = account.name;
      document.getElementById("profileEmail").textContent = account.email;
      const logout = () => {
        try {
          localStorage.removeItem(SESSION_KEY);
          window.location.assign("login.html?loggedOut=1");
        } catch (error) {
          handleAuthenticationError(error);
        }
      };
      document.getElementById("accountLogoutButton").addEventListener("click", logout);
    } catch (error) {
      handleAuthenticationError(error);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.querySelector(".nav-links");
    if (menuToggle && navLinks) {
      menuToggle.addEventListener("click", () => {
        const open = navLinks.classList.toggle("open");
        menuToggle.setAttribute("aria-expanded", String(open));
        menuToggle.textContent = open ? "×" : "☰";
      });
      navLinks.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          navLinks.classList.remove("open");
          menuToggle.setAttribute("aria-expanded", "false");
          menuToggle.textContent = "☰";
        });
      });
    }

    const page = document.body.dataset.authPage;
    if (page === "signup") initializeSignup();
    if (page === "login") initializeLogin();
    if (page === "account") initializeAccount();
  });
})();
