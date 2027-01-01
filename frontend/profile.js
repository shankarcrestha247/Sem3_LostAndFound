(async function () {
  const user = await window.LFSession.requireUser();
  if (!user) return;

  document.querySelector("[data-profile-initial]").textContent =
    user.name.trim().charAt(0).toUpperCase();
  document.querySelector("[data-profile-name]").textContent = user.name;
  document.querySelector("[data-profile-name-value]").textContent = user.name;
  document.querySelector("[data-profile-email]").textContent = user.email;
  document.querySelector("[data-profile-role]").textContent =
    user.role === "admin" ? "Administrator" : "Member";
})();
