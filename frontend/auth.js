(function () {
  const TOKEN_KEY = "lf_auth_token";
  const USER_KEY = "lf_user";

  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);

  async function currentUser() {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    try {
      const response = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Session expired");
      const data = await response.json();
      sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));
      return data.user;
    } catch {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
      return null;
    }
  }

  function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    window.location.assign("/login/login.html");
  }

  document.querySelectorAll("[data-logout]").forEach((el) => { el.onclick = logout; });

  async function requireUser() {
    const user = await currentUser();
    if (!user) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.replace(`/login/login.html?next=${next}`);
      return null;
    }
    document.querySelectorAll("[data-user-name]").forEach((el) => { el.textContent = user.name; });
    document.querySelectorAll("[data-logout]").forEach((el) => { el.onclick = logout; });
    return user;
  }

  window.LFSession = {
    currentUser,
    requireUser,
    logout,
    authHeaders() {
      const token = sessionStorage.getItem(TOKEN_KEY);
      return token ? { Authorization: `Bearer ${token}` } : {};
    },
  };

  let toastTimer;
  let toastElement;
  window.LFToast = {
    show(message) {
      if (!toastElement) {
        toastElement = document.createElement("div");
        toastElement.className = "lf-toast";
        toastElement.setAttribute("role", "status");
        toastElement.setAttribute("aria-live", "polite");
        toastElement.hidden = true;
        document.body.append(toastElement);
      }
      toastElement.textContent = message;
      toastElement.hidden = false;
      toastElement.classList.add("visible");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toastElement.classList.remove("visible");
        toastElement.hidden = true;
      }, 3200);
    },
  };
})();
