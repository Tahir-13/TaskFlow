
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

import {
    doc,
    getDoc,
    setDoc
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


// =========================
// PROFILE ELEMENTS
// =========================

const profileAvatar = document.getElementById("profileAvatar");
const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");
const profileStatus = document.getElementById("profileStatus");

const profileFullName = document.getElementById("profileFullName");
const profileEmailInfo = document.getElementById("profileEmailInfo");
const profileAccountStatus = document.getElementById("profileAccountStatus");

const profileNameInput = document.getElementById("profileNameInput");
const profileSave = document.getElementById("profileSave");

let currentUser = null;


// =========================
// GENERATE INITIALS
// =========================

function generateInitials(name) {

    if (!name) return "U";

    const words = name.trim().split(/\s+/);

    if (words.length === 1) {
        return words[0].substring(0, 2).toUpperCase();
    }

    return (
        words[0][0] + words[words.length - 1][0]
    ).toUpperCase();

}


// =========================
// DISPLAY PROFILE
// =========================

function displayProfile(user, displayName) {

    const name = displayName || user.email?.split("@")[0] || "User";

    const initials = generateInitials(name);

    profileAvatar.textContent = initials;

    profileName.textContent = name;
    profileFullName.textContent = name;

    profileEmail.textContent = user.email || "Not available";
    profileEmailInfo.textContent = user.email || "Not available";

    const status = user.emailVerified ? "Verified" : "Not verified";

    profileStatus.textContent = status;
    profileAccountStatus.textContent = status;

    profileNameInput.value = name;

}


// =========================
// LOAD PROFILE
// =========================

onAuthStateChanged(auth, async function(user) {

    if (!user) return;

    currentUser = user;

    try {

        const profileRef = doc(db, "users", user.uid);
        const profileSnapshot = await getDoc(profileRef);

        let displayName = user.displayName || "";

        if (profileSnapshot.exists()) {

            const data = profileSnapshot.data();

            if (data.displayName) {
                displayName = data.displayName;
            }

        }

        displayProfile(user, displayName);

    } catch (error) {

        console.error("Could not load profile:", error);

        displayProfile(user, user.displayName || "");

    }

});


// =========================
// SAVE PROFILE
// =========================

profileSave.addEventListener("click", async function() {

    if (!currentUser) return;

    const newName = profileNameInput.value.trim();

    if (!newName) {
        alert("Please enter a display name.");
        return;
    }

    profileSave.disabled = true;
    profileSave.textContent = "Saving...";

    try {

        await updateProfile(currentUser, {
            displayName: newName
        });

        await setDoc(
            doc(db, "users", currentUser.uid),
            {
                displayName: newName
            },
            {
                merge: true
            }
        );

        displayProfile(currentUser, newName);

        alert("Profile updated successfully!");

    } catch (error) {

        console.error("Could not update profile:", error);

        alert("Could not update your profile. Please try again.");

    } finally {

        profileSave.disabled = false;
        profileSave.textContent = "Save Changes";

    }

});
