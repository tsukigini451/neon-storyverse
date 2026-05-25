// FIREBASE IMPORTS

import { initializeApp } from
"https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import { getAuth } from
"https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import { getFirestore } from
"https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* FIREBASE CONFIG */

const firebaseConfig = {

  apiKey: "AIzaSyCSqlzXsYRNkDVV3Fcr4zP0PpUR5SJ611g",

  authDomain:
  "neon-storyverse-fa9la.firebaseapp.com",

  projectId:
  "neon-storyverse-fa9la",

  storageBucket:
  "neon-storyverse-fa9la.firebasestorage.app",

  messagingSenderId:
  "444369663796",

  appId:
  "1:444369663796:web:c2281df9bf9ac475fa5761"

};

/* INITIALIZE */

const app =
initializeApp(firebaseConfig);

/* EXPORT SERVICES */

export const auth =
getAuth(app);

export const db =
getFirestore(app);