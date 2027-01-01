// Get HTML elements
var registerForm = document.getElementById("registerForm");

var inputName = document.getElementById("name");
var inputEmail = document.getElementById("email");
var inputPassword = document.getElementById("password");

var toast = document.getElementById("toast");
var btn = document.getElementById("btn");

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


// Register Form
registerForm.addEventListener("submit", async function (e) {

    e.preventDefault();

    var name = inputName.value.trim();
    var email = inputEmail.value.trim();
    var password = inputPassword.value;

    // Check Full Name
    if (name.length < 3) {
        showToast("Please enter your full name (at least 3 characters).", "error");
        inputName.focus();
        return;
    }

    // Check Email
    var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (!emailPattern.test(email)) {
        showToast("Please enter a valid email address, for example: name@example.com.", "error");
        inputEmail.focus();
        return;
    }

    // Check Password
    if (password.length < 6) {
        showToast("Password must contain at least 6 characters.", "error");
        inputPassword.focus();
        return;
    }

    try {

        btn.disabled = true;
        btn.textContent = "Creating Account...";

        // Call register function from api.js
        await register(name, email, password);

        showToast("Your account has been created successfully! Please sign in.", "success");

        registerForm.reset();

        // Go to Login page after 3 seconds
        setTimeout(function () {

            const params = new URLSearchParams(window.location.search);

            const nextPage = params.get("next") || "index.html";


            window.location.href =
    `login.html?next=${encodeURIComponent(nextPage)}`;

            
        }, 3000);

    } catch (error) {

        if (error.message === "Email already exists") {
            showToast("This email is already registered. Please use another email or sign in.", "error");
        }
        else {
            showToast(error.message || "Something went wrong. Please try again.", "error");
        }

    } finally {

        btn.disabled = false;
        btn.textContent = "Create Account";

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
document.querySelector(".sign_in a").href = `login.html?next=${encodeURIComponent(next)}`;