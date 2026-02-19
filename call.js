import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

import { app } from "./firebase.js";

const db = getFirestore(app);

let localStream;
let remoteStream;
let pc;

const servers = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" }
  ]
};

// ---------- START VOICE ----------
window.startVoice = async () => {
  await startCall(false);
};

// ---------- START VIDEO ----------
window.startVideo = async () => {
  await startCall(true);
};

async function startCall(video) {
  pc = new RTCPeerConnection(servers);

  localStream = await navigator.mediaDevices.getUserMedia({
    audio: true,
    video: video
  });

  remoteStream = new MediaStream();

  document.getElementById("localVideo").srcObject = localStream;
  document.getElementById("remoteVideo").srcObject = remoteStream;

  localStream.getTracks().forEach(track => {
    pc.addTrack(track, localStream);
  });

  pc.ontrack = event => {
    event.streams[0].getTracks().forEach(track => {
      remoteStream.addTrack(track);
    });
  };

  const callDoc = doc(db, "calls", "room1");
  const offerCandidates = doc(db, "calls", "room1", "offerCandidates", "candidate");
  const answerCandidates = doc(db, "calls", "room1", "answerCandidates", "candidate");

  pc.onicecandidate = event => {
    if (event.candidate) {
      setDoc(offerCandidates, event.candidate.toJSON());
    }
  };

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);

  await setDoc(callDoc, {
    offer: {
      type: offer.type,
      sdp: offer.sdp
    }
  });

  onSnapshot(callDoc, snapshot => {
    const data = snapshot.data();
    if (!pc.currentRemoteDescription && data?.answer) {
      pc.setRemoteDescription(data.answer);
    }
  });

  onSnapshot(answerCandidates, snapshot => {
    if (snapshot.exists()) {
      pc.addIceCandidate(snapshot.data());
    }
  });
}

// ---------- ANSWER CALL ----------
window.answerCall = async () => {
  pc = new RTCPeerConnection(servers);

  localStream = await navigator.mediaDevices.getUserMedia({
    audio: true,
    video: true
  });

  remoteStream = new MediaStream();

  document.getElementById("localVideo").srcObject = localStream;
  document.getElementById("remoteVideo").srcObject = remoteStream;

  localStream.getTracks().forEach(track => {
    pc.addTrack(track, localStream);
  });

  pc.ontrack = event => {
    event.streams[0].getTracks().forEach(track => {
      remoteStream.addTrack(track);
    });
  };

  const callDoc = doc(db, "calls", "room1");
  const answerCandidates = doc(db, "calls", "room1", "answerCandidates", "candidate");

  pc.onicecandidate = event => {
    if (event.candidate) {
      setDoc(answerCandidates, event.candidate.toJSON());
    }
  };

  const callData = (await getDoc(callDoc)).data();
  await pc.setRemoteDescription(callData.offer);

  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);

  await setDoc(callDoc, {
    answer: {
      type: answer.type,
      sdp: answer.sdp
    }
  }, { merge: true });
};

// ---------- END CALL ----------
window.hangUp = () => {
  pc.close();
  localStream.getTracks().forEach(track => track.stop());
  remoteStream.getTracks().forEach(track => track.stop());
};
