/* =========================
   TASKFLOW AUTH GUARD
========================= */

/*
    This file will protect pages that require
    the user to be logged in.

    Firebase Authentication will be connected here
    once the Firebase project is ready.
*/


/* =========================
   CHECK AUTHENTICATION
========================= */

function protectPage() {

    /*
        Firebase authentication check
        will go here.

        Example later:

        onAuthStateChanged(auth, (user) => {

            if (!user) {
                window.location.href = "login.html";
            }

        });
    */

}


/* =========================
   RUN GUARD
========================= */

protectPage();