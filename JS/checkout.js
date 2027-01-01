let payments = document.querySelectorAll('[name="payment"]');
let cardDetails = document.getElementById("card-details");

payments.forEach(function(payment) {

    payment.onchange = function() {

        if (payment.value == "card") {
            cardDetails.style.display = "block";
        } else {
            cardDetails.style.display = "none";
        }

    };

});

// save in local storage
document.querySelector(".confirm-booking").onclick = function() {

    let customer = {
        fullName: document.getElementById("full-name").value,
        email: document.getElementById("email").value,
        phone: document.getElementById("phone").value,
        paymentMethod: document.querySelector('[name="payment"]:checked').value
    };

    localStorage.setItem("customer", JSON.stringify(customer));

};


let darkLight = document.querySelector(".dark-light");

if (localStorage.getItem("theme") === "dark") {
    document.body.classList.remove("light-mode");
} else {
    document.body.classList.add("light-mode");
}

darkLight.addEventListener("click", function() {

    document.body.classList.toggle("light-mode");

    if (document.body.classList.contains("light-mode")) {
        localStorage.setItem("theme", "light");
    } else {
        localStorage.setItem("theme", "dark");
    }

});