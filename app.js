
// Jasser & Jana — Shared App
// Firebase v10.14.1

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  doc,
  setDoc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  updateDoc,
  deleteDoc,
  arrayUnion,
  where
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCOmXbV7tmeCpdBd4VS5efKq4E6xLtxs_E",
  authDomain: "jasser-and-jana.firebaseapp.com",
  projectId: "jasser-and-jana",
  storageBucket: "jasser-and-jana.firebasestorage.app",
  messagingSenderId: "273472823856",
  appId: "1:273472823856:web:bba0ff10ccb42712f443f5",
  measurementId: "G-N1QMSSN7E3"
};

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const i18n = {
  ar: {
    updated: "تم التعديل.",
    deleted: "تم الحذف.",
    edit: "تعديل",
    delete: "حذف",
    confirmDelete: "هل أنت متأكد من حذف هذا العنصر؟",
    you: "أنت",
    partner: "الطرف الآخر",
    noSpace: "أنشئ مساحة أو انضم لمساحة أولًا.",
    noTitle: "اكتب عنوانًا أولًا.",
    noText: "اكتب شيئًا أولًا.",
    noDate: "اختر التاريخ أولًا.",
    saved: "تم الحفظ بنجاح.",
    permission: "لا تملك صلاحية تنفيذ هذه العملية.",
    photoSetup: "رفع الصور يحتاج إعداد Firebase Storage أولًا.",
    ambientSetup: "مشغل الموسيقى الخلفية يحتاج ملفًا صوتيًا.",
    noEvents: "لا توجد مناسبات حتى الآن.",
    noSurprises: "لا توجد مفاجآت حتى الآن.",
    noNotifications: "لا توجد إشعارات جديدة.",
    noActivities: "لا يوجد نشاط حتى الآن.",
    question: "سؤال اليوم",
    guess: "لعبة التخمين",
    choices: "اختيار بين اثنين",
    challenge: "تحدي اليوم",
    answer: "اكتب إجابتك هنا",
    sendAnswer: "إرسال الإجابة",
    correct: "تم تسجيل إجابتك!",
    empty: "لا يوجد محتوى حتى الآن.",
    browserNotification: "تم تفعيل إشعارات المتصفح على هذا الجهاز.",
    notificationDenied: "لم يسمح المتصفح بالإشعارات.",
    connected: "متصل بالمساحة المشتركة.",
    joined: "تم الانضمام للمساحة.",
    invalidCode: "كود الدعوة غير صحيح.",
    fullSpace: "المساحة مكتملة بالفعل.",
    copied: "تم نسخ كود الدعوة."
  },

  en: {
    updated: "Updated.",
    deleted: "Deleted.",
    edit: "Edit",
    delete: "Delete",
    confirmDelete: "Are you sure you want to delete this item?",
    you: "You",
    partner: "Partner",
    noSpace: "Create or join a space first.",
    noTitle: "Enter a title first.",
    noText: "Enter some text first.",
    noDate: "Choose a date first.",
    saved: "Saved successfully.",
    permission: "You do not have permission to do this.",
    photoSetup: "Photo uploads require Firebase Storage setup.",
    ambientSetup: "The background player needs an audio file.",
    noEvents: "No events yet.",
    noSurprises: "No surprises yet.",
    noNotifications: "No new notifications.",
    noActivities: "No activity yet.",
    question: "Question of the day",
    guess: "Guessing game",
    choices: "Choose between two",
    challenge: "Daily challenge",
    answer: "Write your answer here",
    sendAnswer: "Send answer",
    correct: "Your answer has been saved!",
    empty: "Nothing here yet.",
    browserNotification: "Browser notifications enabled on this device.",
    notificationDenied: "The browser did not allow notifications.",
    connected: "Connected to the shared space.",
    joined: "Joined the shared space.",
    invalidCode: "Invalid invite code.",
    fullSpace: "This space is already full.",
    copied: "Invite code copied."
  }
};

let english = false;
let auth = null;
let db = null;
let currentUser = null;
let spaceId = null;
let spaceMembers = [];
let unsubs = [];
let entries = {
  memories: [],
  messages: [],
  music: [],
  events: [],
  surprises: [],
  notifications: [],
  activities: [],
  games: [],
  photos: [],
  albums: []
};

const t = key => i18n[english ? "en" : "ar"][key] || key;

const authBox = $("#auth");
const appBox = $("#app");
const authMsg = $("#authMsg");
const spaceMsg = $("#spaceMsg");

function message(element, text) {
  if (element) element.textContent = text || "";
}

function friendly(error) {
  const code = error?.code || "";

  const errors = {
    "auth/email-already-in-use": "البريد الإلكتروني مستخدم بالفعل.",
    "auth/invalid-email": "البريد الإلكتروني غير صحيح.",
    "auth/weak-password": "كلمة المرور يجب أن تكون 6 أحرف على الأقل.",
    "auth/invalid-credential": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    "auth/user-not-found": "الحساب غير موجود.",
    "auth/wrong-password": "كلمة المرور غير صحيحة.",
    "auth/too-many-requests": "محاولات كثيرة. حاول لاحقًا.",
    "permission-denied": t("permission"),
    "unavailable": "الاتصال بقاعدة البيانات غير متاح حاليًا."
  };

  return errors[code] || error?.message || "حدث خطأ. حاول مرة أخرى.";
}

function showSpaceMessage(text) {
  message(spaceMsg, text);
}

function stopListeners() {
  unsubs.forEach(fn => fn());
  unsubs = [];
}

function clearLists() {
  [
    "memoryList", "messageList", "musicList",
    "eventList", "surpriseList", "notificationList",
    "activityList", "galleryAlbums", "photoGrid"
  ].forEach(id => {
    const element = $("#" + id);
    if (element) element.replaceChildren();
  });

  Object.keys(entries).forEach(key => {
    entries[key] = [];
  });
}

function safeWebUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol)
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function dateText(value) {
  if (!value) return "";

  const date = value.toDate
    ? value.toDate()
    : new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString(english ? "en-US" : "ar-EG");
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

// Firebase initialization
try {
  const firebaseApp = initializeApp(firebaseConfig);
  auth = getAuth(firebaseApp);
  db = getFirestore(firebaseApp);
} catch (error) {
  message(authMsg, friendly(error));
}

// Authentication
$("#signup")?.addEventListener("click", async () => {
  try {
    await createUserWithEmailAndPassword(
      auth,
      $("#email").value.trim(),
      $("#password").value
    );

    message(authMsg, "");
  } catch (error) {
    message(authMsg, friendly(error));
  }
});

$("#login")?.addEventListener("click", async () => {
  try {
    await signInWithEmailAndPassword(
      auth,
      $("#email").value.trim(),
      $("#password").value
    );

    message(authMsg, "");
  } catch (error) {
    message(authMsg, friendly(error));
  }
});

$("#reset")?.addEventListener("click", async () => {
  const email = $("#email")?.value.trim();

  if (!email) {
    message(authMsg, "اكتب بريدك الإلكتروني أولًا.");
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    message(authMsg, "تم إرسال رابط إعادة تعيين كلمة المرور.");
  } catch (error) {
    message(authMsg, friendly(error));
  }
});

$("#logout")?.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    showSpaceMessage(friendly(error));
  }
});

onAuthStateChanged(auth, async user => {
  currentUser = user;

  if (authBox) authBox.hidden = Boolean(user);
  if (appBox) appBox.hidden = !user;

  if (user) {
    await loadSpace();
  } else {
    spaceId = null;
    spaceMembers = [];
    stopListeners();
    clearLists();
  }
});

// Shared space
$("#createSpace")?.addEventListener("click", async () => {
  if (!currentUser) return;

  try {
    const existing = await getDoc(
      doc(db, "users", currentUser.uid)
    );

    if (existing.exists() && existing.data().spaceId) {
      showSpaceMessage("لديك مساحة بالفعل. استخدمها بدل إنشاء مساحة جديدة.");
      await loadSpace();
      return;
    }

    const code = Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase();

    const spaceRef = await addDoc(collection(db, "spaces"), {
      members: [currentUser.uid],
      inviteCode: code,
      createdAt: serverTimestamp()
    });

    await setDoc(doc(db, "users", currentUser.uid), {
      spaceId: spaceRef.id
    }, { merge: true });

    await loadSpace();

    showSpaceMessage(
      `كود الدعوة: ${code} — شاركه مع الشخص الآخر فقط.`
    );

    $("#inviteCode") && ($("#inviteCode").value = code);
  } catch (error) {
    showSpaceMessage(friendly(error));
  }
});

$("#joinSpace")?.addEventListener("click", async () => {
  const code = $("#inviteCode")?.value.trim().toUpperCase();

  if (!code) {
    showSpaceMessage("اكتب كود الدعوة أولًا.");
    return;
  }

  try {
    const q = query(
      collection(db, "spaces"),
      where("inviteCode", "==", code)
    );

    const result = await getDocs(q);

    if (result.empty) {
      showSpaceMessage(t("invalidCode"));
      return;
    }

    const found = result.docs[0];
    const members = found.data().members || [];

    if (members.length >= 2 && !members.includes(currentUser.uid)) {
      showSpaceMessage(t("fullSpace"));
      return;
    }

    await updateDoc(doc(db, "spaces", found.id), {
      members: arrayUnion(currentUser.uid)
    });

    await setDoc(doc(db, "users", currentUser.uid), {
      spaceId: found.id
    }, { merge: true });

    await loadSpace();
    showSpaceMessage(t("joined"));
  } catch (error) {
    showSpaceMessage(friendly(error));
  }
});

// Copy invite code
$("#inviteCode")?.addEventListener("dblclick", async () => {
  const value = $("#inviteCode").value.trim();

  if (!value) return;

  try {
    await navigator.clipboard.writeText(value);
    showSpaceMessage(t("copied"));
  } catch {
    showSpaceMessage(value);
  }
});

// Database helpers
async function addItem(type, data) {
  if (!currentUser || !spaceId) {
    showSpaceMessage(t("noSpace"));
    return false;
  }

  try {
    await addDoc(collection(db, "spaces", spaceId, type), {
      ...data,
      uid: currentUser.uid,
      createdAt: serverTimestamp()
    });

    // Notify the other member inside the app
    const partner = spaceMembers.find(
      uid => uid !== currentUser.uid
    );

    if (partner && type !== "notifications") {
      try {
        await addDoc(
          collection(db, "spaces", spaceId, "notifications"),
          {
            uid: currentUser.uid,
            targetUid: partner,
            text: notificationText(type),
            createdAt: serverTimestamp(),
            read: false
          }
        );
      } catch (error) {
        console.warn("Notification could not be saved:", error);
      }
    }

    showSpaceMessage(t("saved"));
    return true;
  } catch (error) {
    showSpaceMessage(friendly(error));
    return false;
  }
}

function notificationText(type) {
  const labels = {
    memories: "تمت إضافة ذكرى جديدة.",
    messages: "وصلتك رسالة جديدة.",
    music: "تمت إضافة أغنية جديدة.",
    events: "تمت إضافة مناسبة جديدة.",
    surprises: "هناك مفاجأة جديدة!",
    games: "تم تسجيل نشاط لعبة جديد."
  };

  return labels[type] || "هناك تحديث جديد في مساحتكما.";
}

async function editItem(type, id, data) {
  try {
    await updateDoc(
      doc(db, "spaces", spaceId, type, id),
      data
    );

    showSpaceMessage(t("updated"));
  } catch (error) {
    showSpaceMessage(friendly(error));
  }
}

async function removeItem(type, id) {
  if (!window.confirm(t("confirmDelete"))) return;

  try {
    await deleteDoc(
      doc(db, "spaces", spaceId, type, id)
    );

    showSpaceMessage(t("deleted"));
  } catch (error) {
    showSpaceMessage(friendly(error));
  }
}

// Entry rendering
function addOwnerAndDate(container, data) {
  const owner = createElement(
    "small",
    "entry-owner",
    data.uid === currentUser?.uid ? t("you") : t("partner")
  );

  const date = createElement(
    "small",
    "entry-date",
    dateText(data.createdAt)
  );

  container.append(owner, date);
}

function addControls(container, type, id, data) {
  if (data.uid !== currentUser?.uid) return;

  const controls = createElement("div", "entry-actions");

  const edit = createElement("button", "secondary entry-edit", t("edit"));
  edit.type = "button";

  edit.onclick = () => {
    if (type === "music") {
      const title = prompt("اسم الأغنية:", data.title || "");
      if (title === null) return;

      const url = prompt("رابط الأغنية:", data.url || "");
      if (url === null) return;

      const cleanUrl = url.trim();

      if (cleanUrl && !safeWebUrl(cleanUrl)) {
        showSpaceMessage("الرابط يجب أن يبدأ بـ https:// أو http://");
        return;
      }

      if (title.trim()) {
        editItem(type, id, {
          title: title.trim(),
          url: cleanUrl
        });
      }
    } else {
      const text = prompt("عدّل المحتوى:", data.text || "");
      if (text !== null && text.trim()) {
        editItem(type, id, { text: text.trim() });
      }
    }
  };

  const del = createElement("button", "entry-delete", t("delete"));
  del.type = "button";
  del.onclick = () => removeItem(type, id);

  controls.append(edit, del);
  container.append(controls);
}

function renderBasicList(type, targetId) {
  const target = $("#" + targetId);
  if (!target) return;

  target.replaceChildren();

  entries[type].forEach(item => {
    const div = createElement("div", "entry");

    if (type === "music") {
      const title = createElement(
        "strong",
        "",
        item.title || "أغنية"
      );

      div.append(title);

      if (item.url && safeWebUrl(item.url)) {
        const link = createElement("a", "music-link", "فتح الأغنية");
        link.href = safeWebUrl(item.url);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        div.append(link);
      }
    } else {
      div.append(createElement("p", "", item.text || ""));
    }

    addOwnerAndDate(div, item);
    addControls(div, type, item.id, item);

    target.append(div);
  });

  if (!entries[type].length) {
    target.append(createElement("p", "empty-state", t("empty")));
  }
}

function renderEvents() {
  const target = $("#eventList");
  if (!target) return;

  target.replaceChildren();

  entries.events.forEach(item => {
    const div = createElement("div", "entry");
    div.append(createElement("h3", "", item.title || "مناسبة"));

    if (item.date) {
      div.append(createElement("p", "", `📅 ${item.date}`));
    }

    if (item.notes) {
      div.append(createElement("p", "", item.notes));
    }

    addOwnerAndDate(div, item);
    addControls(div, "events", item.id, item);
    target.append(div);
  });

  if (!entries.events.length) {
    target.append(createElement("p", "", t("noEvents")));
  }
}

function renderSurprises() {
  const target = $("#surpriseList");
  if (!target) return;

  target.replaceChildren();

  entries.surprises.forEach(item => {
    const div = createElement("div", "entry");
    div.append(createElement("h3", "", `🎁 ${item.title || "مفاجأة"}`));

    if (item.date) {
      div.append(createElement("p", "", `📅 ${item.date}`));
    }

    const content = createElement("p", "", item.text || "");
    div.append(content);

    addOwnerAndDate(div, item);
    addControls(div, "surprises", item.id, item);
    target.append(div);
  });

  if (!entries.surprises.length) {
    target.append(createElement("p", "", t("noSurprises")));
  }
}

function renderNotifications() {
  const target = $("#notificationList");
  if (!target) return;

  target.replaceChildren();

  const mine = entries.notifications.filter(
    item => item.targetUid === currentUser?.uid
  );

  mine.forEach(item => {
    const div = createElement("div", "entry");
    div.append(createElement("p", "", `✦ ${item.text || "إشعار جديد"}`));
    div.append(createElement("small", "entry-date", dateText(item.createdAt)));
    target.append(div);
  });

  if (!mine.length) {
    target.append(createElement("p", "", t("noNotifications")));
  }
}

function renderActivities() {
  const target = $("#activityList");
  if (!target) return;

  target.replaceChildren();

  const combined = [
    ...entries.activities,
    ...entries.games
  ].sort((a, b) => {
    const da = a.createdAt?.toDate?.()?.getTime() || 0;
    const db = b.createdAt?.toDate?.()?.getTime() || 0;
    return db - da;
  }).slice(0, 10);

  combined.forEach(item => {
    const div = createElement("div", "entry");
    div.append(createElement("p", "", item.text || item.title || "نشاط جديد"));
    div.append(createElement("small", "entry-date", dateText(item.createdAt)));
    target.append(div);
  });

  if (!combined.length) {
    target.append(createElement("p", "", t("noActivities")));
  }
}

// Live database listeners
async function loadSpace() {
  if (!currentUser || !db) return;

  stopListeners();
  clearLists();

  try {
    const userDoc = await getDoc(
      doc(db, "users", currentUser.uid)
    );

    spaceId = userDoc.exists()
      ? userDoc.data().spaceId
      : null;

    if (!spaceId) {
      showSpaceMessage(t("noSpace"));
      return;
    }

    const spaceDoc = await getDoc(
      doc(db, "spaces", spaceId)
    );

    if (!spaceDoc.exists()) {
      spaceId = null;
      showSpaceMessage("لم يتم العثور على المساحة.");
      return;
    }

    spaceMembers = spaceDoc.data().members || [];

    showSpaceMessage(t("connected"));

    const collections = [
      "memories",
      "messages",
      "music",
      "events",
      "surprises",
      "notifications",
      "activities",
      "games",
      "photos",
      "albums"
    ];

    collections.forEach(type => {
      const q = query(
        collection(db, "spaces", spaceId, type),
        orderBy("createdAt", "desc")
      );

      const unsubscribe = onSnapshot(
        q,
        snapshot => {
          entries[type] = snapshot.docs.map(docSnap => ({
            id: docSnap.id,
            ...docSnap.data()
          }));

          if (type === "memories") {
            renderBasicList(type, "memoryList");
          }

          if (type === "messages") {
            renderBasicList(type, "messageList");
          }

          if (type === "music") {
            renderBasicList(type, "musicList");
          }

          if (type === "events") renderEvents();
          if (type === "surprises") renderSurprises();
          if (type === "notifications") renderNotifications();
          if (type === "activities" || type === "games") renderActivities();
        },
        error => showSpaceMessage(friendly(error))
      );

      unsubs.push(unsubscribe);
    });
  } catch (error) {
    showSpaceMessage(friendly(error));
  }
}

// Add memory
$("#addMemory")?.addEventListener("click", async () => {
  const field = $("#memoryText");
  const text = field?.value.trim();

  if (!text) {
    showSpaceMessage(t("noText"));
    return;
  }

  if (await addItem("memories", { text })) field.value = "";
});

// Add message
$("#addMessage")?.addEventListener("click", async () => {
  const field = $("#messageText");
  const text = field?.value.trim();

  if (!text) {
    showSpaceMessage(t("noText"));
    return;
  }

  if (await addItem("messages", { text })) field.value = "";
});

// Add song
$("#addSong")?.addEventListener("click", async () => {
  const titleField = $("#songTitle");
  const urlField = $("#songUrl");

  const title = titleField?.value.trim();
  const rawUrl = urlField?.value.trim() || "";
  const url = rawUrl ? safeWebUrl(rawUrl) : "";

  if (!title) {
    showSpaceMessage(t("noTitle"));
    return;
  }

  if (rawUrl && !url) {
    showSpaceMessage("الرابط يجب أن يبدأ بـ https:// أو http://");
    return;
  }

  if (await addItem("music", { title, url })) {
    titleField.value = "";
    urlField.value = "";
  }
});

// Add calendar event
$("#addEvent")?.addEventListener("click", async () => {
  const title = $("#eventTitle")?.value.trim();
  const date = $("#eventDate")?.value;
  const notes = $("#eventNotes")?.value.trim() || "";

  if (!title) {
    showSpaceMessage(t("noTitle"));
    return;
  }

  if (!date) {
    showSpaceMessage(t("noDate"));
    return;
  }

  if (await addItem("events", { title, date, notes })) {
    $("#eventTitle").value = "";
    $("#eventDate").value = "";
    $("#eventNotes").value = "";
  }
});

// Add surprise
$("#addSurprise")?.addEventListener("click", async () => {
  const title = $("#surpriseTitle")?.value.trim();
  const text = $("#surpriseText")?.value.trim();
  const date = $("#surpriseDate")?.value || "";

  if (!title || !text) {
    showSpaceMessage(t("noText"));
    return;
  }

  if (await addItem("surprises", { title, text, date })) {
    $("#surpriseTitle").value = "";
    $("#surpriseText").value = "";
    $("#surpriseDate").value = "";
  }
});

// Games
const gameData = {
  questions: {
    title: "سؤال اليوم",
    prompt: "ما أجمل ذكرى تتمنى أن تعيشها مرة أخرى؟",
    type: "question"
  },
  guess: {
    title: "لعبة التخمين",
    prompt: "خمن: ما الشيء الذي أفكر فيه الآن؟ اكتب تخمينك.",
    type: "guess"
  },
  choices: {
    title: "اختيار بين اثنين",
    prompt: "رحلة إلى البحر 🌊 أم ليلة هادئة تحت النجوم 🌙؟",
    type: "choices",
    choices: ["البحر 🌊", "النجوم 🌙"]
  },
  challenge: {
    title: "تحدي اليوم",
    prompt: "اكتب شيئًا جميلًا لم تقله من قبل.",
    type: "challenge"
  }
};

function showGame(type) {
  const game = gameData[type];
  if (!game) return;

  const area = $("#gameArea");
  const title = $("#gameTitle");
  const content = $("#gameContent");
  const status = $("#gameStatus");

  if (!area || !content) return;

  if (title) title.textContent = game.title;
  if (status) status.textContent = "";

  content.replaceChildren();

  content.append(createElement("p", "", game.prompt));

  if (game.choices) {
    const choices = createElement("div", "game-choices");

    game.choices.forEach(choice => {
      const button = createElement("button", "secondary", choice);

      button.onclick = () => {
        const answer = createElement("p", "", `اختيارك: ${choice}`);
        content.append(answer);
        choices.querySelectorAll("button").forEach(b => b.disabled = true);
        saveGameAnswer(game.title, choice);
      };

      choices.append(button);
    });

    content.append(choices);
  } else {
    const input = createElement("textarea", "game-answer");
    input.placeholder = t("answer");
    input.rows = 3;

    const button = createElement("button", "primary", t("sendAnswer"));

    button.onclick = async () => {
      const answer = input.value.trim();

      if (!answer) {
        if (status) status.textContent = t("noText");
        return;
      }

      const success = await saveGameAnswer(game.title, answer);

      if (success) {
        input.value = "";
        if (status) status.textContent = t("correct");
      }
    };

    content.append(input, button);
  }

  area.hidden = false;
}

async function saveGameAnswer(title, answer) {
  return addItem("games", {
    title,
    text: `${title}: ${answer}`
  });
}

$$("[data-game]").forEach(button => {
  button.addEventListener("click", () => {
    showGame(button.dataset.game);
  });
});

// Dashboard shortcuts and tabs
function openTab(tabName) {
  if (!tabName) return;

  const target = $("#" + tabName);
  if (!target) return;

  $$(".tab").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.tab === tabName
    );
  });

  $$(".tabpage").forEach(page => {
    page.hidden = page.id !== tabName;
  });

  target.scrollIntoView?.({
    behavior: "smooth",
    block: "start"
  });
}

$$(".tab").forEach(button => {
  button.addEventListener("click", () => {
    openTab(button.dataset.tab);
  });
});

$$("[data-open-tab]").forEach(button => {
  button.addEventListener("click", () => {
    openTab(button.dataset.openTab);
  });
});

// Browser notifications
$("#enableNotifications")?.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    showSpaceMessage("هذا المتصفح لا يدعم الإشعارات.");
    return;
  }

  const permission = await Notification.requestPermission();

  if (permission === "granted") {
    showSpaceMessage(t("browserNotification"));
  } else {
    showSpaceMessage(t("notificationDenied"));
  }
});

$("#notificationButton")?.addEventListener("click", () => {
  openTab("notifications");
});

$("#notificationBtn")?.addEventListener("click", () => {
  openTab("notifications");
});

$("#markNotificationsRead")?.addEventListener("click", () => {
  showSpaceMessage(
    "تم عرض الإشعارات. حالة القراءة لا تُحفظ على الحساب الآخر حاليًا."
  );
});

// Photo upload placeholder
$("#selectPhotosBtn")?.addEventListener("click", () => {
  showSpaceMessage(t("photoSetup"));
});

$("#photoImageBtn")?.addEventListener("click", () => {
  showSpaceMessage(t("photoSetup"));
});

$("#photoInput")?.addEventListener("change", () => {
  showSpaceMessage(t("photoSetup"));
});

// Photo viewer close
$("#closePhotoViewer")?.addEventListener("click", () => {
  const viewer = $("#photoViewer");
  if (viewer) viewer.hidden = true;
});

// Music controls
$("#playMusic")?.addEventListener("click", () => {
  const player = $("#audioPlayer");

  if (player?.src) {
    player.play().catch(() => {
      showSpaceMessage("اضغط على مشغل الصوت للسماح بالتشغيل.");
    });
  } else {
    showSpaceMessage("اختار رابط أغنية من قائمة الأغاني أولًا.");
  }
});

$("#pauseMusic")?.addEventListener("click", () => {
  $("#audioPlayer")?.pause();
});

// Background audio placeholder
$("#ambientPlay")?.addEventListener("click", () => {
  const audio = $("#ambientAudio");

  if (audio?.src) {
    audio.play().catch(() => {
      showSpaceMessage("اضغط مرة أخرى للسماح بتشغيل الصوت.");
    });
  } else {
    showSpaceMessage(t("ambientSetup"));
  }
});

$("#ambientStop")?.addEventListener("click", () => {
  const audio = $("#ambientAudio");
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
});

$("#ambientVolume")?.addEventListener("input", event => {
  const audio = $("#ambientAudio");
  if (audio) audio.volume = Number(event.target.value);
});

// Language
function applyLanguage() {
  const dict = i18n[english ? "en" : "ar"];

  document.documentElement.lang = english ? "en" : "ar";
  document.documentElement.dir = english ? "ltr" : "rtl";

  $$("[data-i18n]").forEach(element => {
    const key = element.dataset.i18n;
    if (dict[key]) element.textContent = dict[key];
  });

  $$("[data-i18n-placeholder]").forEach(element => {
    const key = element.dataset.i18nPlaceholder;
    if (dict[key]) element.placeholder = dict[key];
  });

  renderBasicList("memories", "memoryList");
  renderBasicList("messages", "messageList");
  renderBasicList("music", "musicList");
  renderEvents();
  renderSurprises();
  renderNotifications();
  renderActivities();
}

$("#langBtn")?.addEventListener("click", () => {
  english = !english;

  const button = $("#langBtn");
  if (button) button.textContent = english ? "AR" : "EN";

  applyLanguage();
});

applyLanguage();

// Service worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      console.warn("Service worker registration failed:", error);
    });
  });
}
