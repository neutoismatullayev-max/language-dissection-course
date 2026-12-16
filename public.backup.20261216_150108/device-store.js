(() => {
  const ACCOUNTS_KEY = "ldc_accounts_v1";
  const ACTIVE_EMAIL_KEY = "ldc_active_email_v1";

  const normEmail = (email) => String(email || "").trim().toLowerCase();
  const userDataKey = (email) => `ldc_user_data_v1:${normEmail(email)}`;

  function readJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function makeSalt() {
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  async function hashPassword(password, salt) {
    const enc = new TextEncoder();
    const buf = await window.crypto.subtle.digest(
      "SHA-256",
      enc.encode(`${salt}:${password}`)
    );
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  window.DeviceAuth = {
    getCurrentUser() {
      const email = normEmail(window.localStorage.getItem(ACTIVE_EMAIL_KEY));
      if (!email) return null;
      const accounts = readJson(ACCOUNTS_KEY, {});
      const acc = accounts[email];
      if (!acc) return null;
      return { email: acc.email, name: acc.name, createdAt: acc.createdAt };
    },

    async signUp({ name, email, password }) {
      const cleanEmail = normEmail(email);
      const cleanName = String(name || "").trim() || cleanEmail.split("@")[0];
      if (!cleanEmail || !password) throw new Error("Email and password are required.");

      const accounts = readJson(ACCOUNTS_KEY, {});
      if (accounts[cleanEmail]) throw new Error("Account already exists on this device.");

      const salt = makeSalt();
      const passwordHash = await hashPassword(password, salt);
      accounts[cleanEmail] = {
        email: cleanEmail,
        name: cleanName,
        salt,
        passwordHash,
        createdAt: new Date().toISOString(),
      };

      writeJson(ACCOUNTS_KEY, accounts);
      window.localStorage.setItem(ACTIVE_EMAIL_KEY, cleanEmail);
      if (!readJson(userDataKey(cleanEmail), null)) {
        writeJson(userDataKey(cleanEmail), { savedWords: [], settings: {} });
      }
      return this.getCurrentUser();
    },

    async signIn({ email, password }) {
      const cleanEmail = normEmail(email);
      const accounts = readJson(ACCOUNTS_KEY, {});
      const acc = accounts[cleanEmail];
      if (!acc) throw new Error("No account found for this email on this device.");

      const candidateHash = await hashPassword(password, acc.salt);
      if (candidateHash !== acc.passwordHash) throw new Error("Incorrect password.");

      window.localStorage.setItem(ACTIVE_EMAIL_KEY, cleanEmail);
      return this.getCurrentUser();
    },

    signOut() {
      window.localStorage.removeItem(ACTIVE_EMAIL_KEY);
    },

    getUserState(fallback = { savedWords: [], settings: {} }) {
      const user = this.getCurrentUser();
      if (!user) return fallback;
      return readJson(userDataKey(user.email), fallback);
    },

    setUserState(nextState) {
      const user = this.getCurrentUser();
      if (!user) return false;
      writeJson(userDataKey(user.email), nextState);
      return true;
    },
  };
})();
