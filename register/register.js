// GET HTML ELEMENTS
const signupForm = document.getElementById("signupForm");
const formMessage = document.getElementById("formMessage");
const signupButton = document.querySelector(".signup-button");
const toggleButtons = document.querySelectorAll(".toggle-password");

toggleButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        // Get the target password field ID
        const targetId = button.getAttribute("data-target");

        // Get the actual password input
        const passwordInput = document.getElementById(targetId);


        // Check whether password is hidden or visible
        if (passwordInput.type === "password") {

            // Show password
            passwordInput.type = "text";

            button.textContent = "Hide";

            button.setAttribute("aria-label", "Hide password");

        }

        else {

            // Hide password
            passwordInput.type = "password";

            button.textContent = "Show";

            button.setAttribute("aria-label", "Show password");

        }

    });

});



signupForm.addEventListener("submit", async function(event) {

    // Prevent automatic page refresh
    event.preventDefault();


    // GET INPUT VALUES

    const fullName = document.getElementById("fullName").value.trim();

    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;

    const confirmPassword = document.getElementById("confirmPassword").value;


    // CLEAR PREVIOUS MESSAGES

    formMessage.textContent = "";

    formMessage.classList.remove("success");


    


    // Check full name

    if (fullName.length < 2) {

        formMessage.textContent = "Please enter a valid full name.";

        return;

    }


    // Check password length

    if (password.length < 8) {

        formMessage.textContent = "Password must contain at least 8 characters.";

        return;

    }


    // Check whether passwords match

    if (password !== confirmPassword) {

        formMessage.textContent = "Passwords do not match!";

        return;

    }


    

    const userData = {

        name: fullName,

        email: email.toLowerCase(),

        password: password

    };


    

    try {

        // Disable button while processing

        signupButton.disabled = true;

        signupButton.textContent = "Signing Up...";


        // Send POST request to backend

        const response = await fetch(
            "http://localhost:3000/api/auth/register",
            {

                method: "POST",

                headers: {

                    "Content-Type": "application/json"

                },

                credentials: "include",

                body: JSON.stringify(userData)

            }
        );


        // Get backend response

        const data = await response.json();


      

        if (response.ok) {

            // Display success message

            formMessage.textContent = "Registered successfully! Redirecting to login...";

            formMessage.classList.add("success");


            // Clear form fields

            signupForm.reset();


            // Reset password visibility buttons

            toggleButtons.forEach(function(button) {

                button.textContent = "Show";

            });



            setTimeout(function() {

                window.location.href = "login.html";

            }, 2000);

        }

        else {

            

            formMessage.textContent =
                data.message || data.error || "Registration failed. Please try again.";

        }

    }


   

    catch(error) {

        console.error("Registration error:", error);

        formMessage.textContent =
            "Unable to connect to server. Please try again.";

    }



    finally {

        signupButton.disabled = false;

        signupButton.textContent = "Sign Up";

    }

});