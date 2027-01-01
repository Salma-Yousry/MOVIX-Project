// Get HTML elements
var loginForm = document.getElementById("loginForm");

var inputEmail = document.getElementById("email");
var inputPassword = document.getElementById("password");

var btn = document.getElementById("btn");
var toast = document.getElementById("toast");

var toastTimer;


// Show Toast Notification
function showToast(message, type = "success") {

    clearTimeout(toastTimer);

    toast.textContent = message;
    toast.className = `toast show ${type}`;

    toastTimer = setTimeout(function () {
        toast.className = "toast";
    }, 3000);
}


// Login Form
loginForm.addEventListener("submit", async function(e) {

    e.preventDefault();

    var email = inputEmail.value.trim();
    var password = inputPassword.value;

    // Validate Email
    var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (!emailPattern.test(email)) {
        showToast(
            "Please enter a valid email address.",
            "error"
        );

        inputEmail.focus();
        return;
    }

    // Validate Password
    if (password.length < 6) {
        showToast(
            "Password must contain at least 6 characters.",
            "error"
        );

        inputPassword.focus();
        return;
    }

    try {

        btn.disabled = true;
        btn.textContent = "Signing in...";

        // Call login function from API.js
        var user = await login(email, password);

        showToast(
            `Welcome back, ${user.fullName}!`,
            "success"
        );

        loginForm.reset();

        // Navigate after 3 seconds
        setTimeout(function() {
           const params = new URLSearchParams(window.location.search);
const nextPage = params.get("next") || "index.html";

window.location.href = nextPage;
        }, 3000);

    } catch(error) {

        showToast(
            error.message || "Something went wrong. Please try again.",
            "error"
        );

    } finally {

        btn.disabled = false;
        btn.textContent = "Sign In";

    }

});

const themeBtn = document.querySelector(".mood");

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark", isDark);
  themeBtn.innerHTML = `<i class="fa-solid fa-${isDark ? "sun" : "moon"}"></i>`;
}

applyTheme(localStorage.getItem("movixTheme") || "light");

themeBtn.addEventListener("click", function () {
  const theme = document.body.classList.contains("dark") ? "light" : "dark";
  localStorage.setItem("movixTheme", theme);
  applyTheme(theme);
});

const next = new URLSearchParams(location.search).get("next") || "index.html";
document.querySelector(".index-page a").href = `register.html?next=${encodeURIComponent(next)}`;