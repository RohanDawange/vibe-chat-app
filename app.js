import { app } from "./firebase.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

const auth = getAuth(app);
const db = getFirestore(app);

// ================= SIGNUP =================
window.signup = async function () {
  const email = document.getElementById("email").value;
  const pass = document.getElementById("password").value;

  try {
    await createUserWithEmailAndPassword(auth, email, pass);
    window.location.href = "chat.html";
  } catch (err) {
    alert(err.message);
  }
};

// ================= LOGIN =================
window.login = async function () {
  const email = document.getElementById("email").value;
  const pass = document.getElementById("password").value;

  try {
    await signInWithEmailAndPassword(auth, email, pass);
    window.location.href = "chat.html";
  } catch (err) {
    alert(err.message);
  }
};

// ================= SEND MESSAGE =================
window.sendMessage = async function () {
  const msgInput = document.getElementById("message");
  if (!msgInput || msgInput.value.trim() === "") return;

  await addDoc(collection(db, "messages"), {
    text: msgInput.value,
    uid: auth.currentUser.uid,
    time: Date.now()
  });

  msgInput.value = "";
};

// ================= READ MESSAGES =================
const chatBox = document.getElementById("chatBox");

if (chatBox) {
  const q = query(collection(db, "messages"), orderBy("time"));

  onSnapshot(q, (snapshot) => {
    chatBox.innerHTML = "";

    snapshot.forEach((doc) => {
      const msg = doc.data();
      const div = document.createElement("div");

      div.classList.add("msg");
      div.classList.add(
        msg.uid === auth.currentUser.uid ? "me" : "other"
      );

      div.innerText = msg.text;
      chatBox.appendChild(div);
    });

    chatBox.scrollTop = chatBox.scrollHeight;
  });
}
