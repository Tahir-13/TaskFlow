// =========================
// TASKFLOW AUTHENTICATION
// =========================

import {
    createUserWithEmailAndPassword,
    sendEmailVerification,
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    updateProfile,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

import { auth } from "./firebase.js";


// =========================
// MESSAGE FUNCTION
// =========================

function showMessage(message, type = "error") {

    const messageBox =
        document.getElementById("auth-message");

    if (!messageBox) return;

    messageBox.textContent = message;

    messageBox.className =
        `auth-message ${type}`;

}



// =========================
// REGISTER
// =========================

const registerForm =
    document.getElementById("registerForm");


if (registerForm) {

    registerForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();


            const name =
                document.getElementById("name").value.trim();

            const email =
                document.getElementById("registerEmail")
                    .value.trim();

            const password =
                document.getElementById("registerPassword")
                    .value;

            const confirmPassword =
                document.getElementById("confirmPassword")
                    .value;


            // Check passwords

            if (password !== confirmPassword) {

                showMessage(
                    "Passwords do not match.",
                    "error"
                );

                return;
            }


            try {

                showMessage(
                    "Creating your account...",
                    "success"
                );


                // Create Firebase account

                const userCredential =
                    await createUserWithEmailAndPassword(
                        auth,
                        email,
                        password
                    );


                const user =
                    userCredential.user;


                // Save user's name

                await updateProfile(user, {

                    displayName: name

                });


                // Send verification email

                await sendEmailVerification(user);


                showMessage(
                    "Account created! Check your email to verify your account.",
                    "success"
                );


                // Sign out until email is verified

                setTimeout(async () => {

                    await auth.signOut();

                    window.location.href =
                        "login.html";

                }, 3000);


            } catch (error) {

                console.error(error);


                let message =
                    "Something went wrong. Please try again.";


                if (error.code ===
                    "auth/email-already-in-use") {

                    message =
                        "An account with this email already exists.";

                }


                if (error.code ===
                    "auth/invalid-email") {

                    message =
                        "Please enter a valid email address.";

                }


                if (error.code ===
                    "auth/weak-password") {

                    message =
                        "Password must be at least 6 characters.";

                }


                showMessage(
                    message,
                    "error"
                );

            }

        }
    );

}



// =========================
// LOGIN
// =========================

const loginForm =
    document.getElementById("loginForm");


if (loginForm) {

    loginForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();


            const email =
                document.getElementById("email")
                    .value.trim();

            const password =
                document.getElementById("password")
                    .value;


            const rememberMe =
                document.getElementById("rememberMe");


            try {

                showMessage(
                    "Logging you in...",
                    "success"
                );


                // Remember me

                await setPersistence(
                    auth,
                    rememberMe && rememberMe.checked
                        ? browserLocalPersistence
                        : browserSessionPersistence
                );


                // Login

                const userCredential =
                    await signInWithEmailAndPassword(
                        auth,
                        email,
                        password
                    );


                const user =
                    userCredential.user;


                // Make sure Firebase has
                // the latest verification status

                await user.reload();

console.log("EMAIL VERIFIED:", user.emailVerified);

                // Block unverified users

                if (!user.emailVerified) {

                    showMessage(
                        "Please verify your email before logging in.",
                        "error"
                    );


                    await auth.signOut();

                    return;
                }


                // Successful login

                showMessage(
                    "Login successful! Redirecting...",
                    "success"
                );


                setTimeout(() => {

                    window.location.href =
                        "index.html";

                }, 1000);


            } catch (error) {

                console.error(error);


                let message =
                    "Incorrect email or password.";


                if (error.code ===
                    "auth/user-not-found") {

                    message =
                        "No account was found with this email.";

                }


                if (error.code ===
                    "auth/wrong-password") {

                    message =
                        "Incorrect password.";

                }


                if (error.code ===
                    "auth/invalid-credential") {

                    message =
                        "Incorrect email or password.";

                }


                if (error.code ===
                    "auth/invalid-email") {

                    message =
                        "Please enter a valid email address.";

                }


                showMessage(
                    message,
                    "error"
                );

            }

        }
    );

}



// =========================
// FORGOT PASSWORD
// =========================

const forgotPassword =
    document.getElementById("forgotPassword");


if (forgotPassword) {

    forgotPassword.addEventListener(
        "click",
        async function(event) {

            event.preventDefault();


            const email =
                document.getElementById("email")
                    .value.trim();


            if (!email) {

                showMessage(
                    "Enter your email address first.",
                    "error"
                );

                return;
            }


            try {

                await sendPasswordResetEmail(
                    auth,
                    email
                );


                showMessage(
                    "Password reset email sent. Check your inbox.",
                    "success"
                );


            } catch (error) {

                console.error(error);


                showMessage(
                    "Unable to send the password reset email.",
                    "error"
                );

            }

        }
    );

}