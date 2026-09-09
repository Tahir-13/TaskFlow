// =========================
// TASKFLOW FIREBASE
// =========================

import { initializeApp } from
    "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";

import { getAuth } from
    "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

import { getFirestore } from
    "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


// Firebase configuration

const firebaseConfig = {

    apiKey: "AIzaSyCvL2YNUv_5x0nWe6dfNQ9NyIrAAciOHOs",

    authDomain: "taskflow-427a9.firebaseapp.com",

    projectId: "taskflow-427a9",

    storageBucket: "taskflow-427a9.firebasestorage.app",

    messagingSenderId: "565902166062",

    appId: "1:565902166062:web:00abb2b6c7a70b5c7d77bf"

};


// Initialize Firebase

const app = initializeApp(firebaseConfig);


// Firebase Authentication

export const auth = getAuth(app);


// Firestore Database

export const db = getFirestore(app);