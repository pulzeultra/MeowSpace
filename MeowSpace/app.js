const cats = [
  {name:"Mittens", emoji:"😺", personality:"friendly", age:3, bio:"Professional napper. Amateur keyboard thief.", following:false},
  {name:"Luna", emoji:"😻", personality:"sleepy", age:5, bio:"I wake up exclusively for snacks.", following:false},
  {name:"Oliver", emoji:"😼", personality:"chaotic", age:2, bio:"Your furniture is my obstacle course.", following:false},
  {name:"Garfield", emoji:"😾", personality:"grumpy", age:8, bio:"No meetings before breakfast.", following:false},
  {name:"Nala", emoji:"😸", personality:"friendly", age:1, bio:"Making friends is my full-time job.", following:false},
  {name:"Shadow", emoji:"🙀", personality:"chaotic", age:4, bio:"I saw a cucumber once. Never again.", following:false},
  {name:"Mochi", emoji:"😽", personality:"sleepy", age:6, bio:"If found, please return me to the blanket.", following:false},
  {name:"Simba", emoji:"😹", personality:"friendly", age:7, bio:"Laughing at humans since 2019.", following:false}
];

const STORAGE_KEY = "meowspace-posts-v1";
const SESSION_STORAGE_KEY = "meowspace-current-user-v1";
const FOLLOWING_STORAGE_KEY = "meowspace-following-by-user-v1";
const LEGACY_FOLLOWING_STORAGE_KEY = "meowspace-following-v1";
const LIKED_POSTS_STORAGE_KEY = "meowspace-liked-posts-by-user-v1";
const MESSAGES_STORAGE_KEY = "meowspace-direct-messages-v1";
const DEMO_ACCOUNTS = {
  "cat@example.com": { name: "Pixel", role: "user", avatar: "😸" },
  "admin@meowspace.com": { name: "Mittens", role: "admin", avatar: "😺" }
};
const defaultPosts = [
  {id:1, cat:"Mittens", emoji:"😺", type:"photos", text:"I found the perfect cardboard box. Please respect my privacy.", likes:12, liked:false, comments:[]},
  {id:2, cat:"Oliver", emoji:"😼", type:"questions", text:"Why do humans say 'no' when I clearly need to inspect the kitchen counter?", likes:8, liked:false, comments:[]},
  {id:3, cat:"Luna", emoji:"😻", type:"stories", text:"Today I slept for 16 hours. I am exhausted and will need another nap.", likes:21, liked:false, comments:[]}
];

function loadPosts() {
  try {
    const savedPosts = localStorage.getItem(STORAGE_KEY);
    if (savedPosts) {
      const parsedPosts = JSON.parse(savedPosts);
      if (Array.isArray(parsedPosts)) {
        let addedTimestamps = false;
        const loadedPosts = parsedPosts.map(post => {
          const hasValidTimestamp = Number.isFinite(Number(post.createdAt)) && Number(post.createdAt) > 0;
          if (!hasValidTimestamp) addedTimestamps = true;
          return {
            ...post,
            // Posts from older versions remain public unless explicitly marked private.
            isPublic: post.isPublic !== false,
            authorEmail: typeof post.authorEmail === "string" ? post.authorEmail : null,
            createdAt: hasValidTimestamp ? Number(post.createdAt) : Date.now(),
            comments: Array.isArray(post.comments) ? post.comments : []
          };
        });
        // Older versions did not save post timestamps. Give those posts a one-time
        // migration timestamp so their displayed age remains stable after refresh.
        if (addedTimestamps) localStorage.setItem(STORAGE_KEY, JSON.stringify(loadedPosts));
        return loadedPosts;
      }
    }
  } catch (error) {
    console.warn("Could not load saved MeowSpace posts:", error);
  }
  const initialPosts = defaultPosts.map(post => ({...post, createdAt: Date.now(), comments: [...post.comments]}));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialPosts));
  } catch (error) {
    console.warn("Could not save initial MeowSpace posts:", error);
  }
  return initialPosts;
}

let posts = loadPosts();

function loadCurrentUser() {
  try {
    const savedUser = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!savedUser) return null;
    const parsedUser = JSON.parse(savedUser);
    if (parsedUser && typeof parsedUser.email === "string" && ["user", "admin"].includes(parsedUser.role)) {
      return parsedUser;
    }
  } catch (error) {
    console.warn("Could not restore the MeowSpace login:", error);
  }
  return null;
}

function loadFollowingByUser() {
  try {
    const saved = localStorage.getItem(FOLLOWING_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    }

    // Migrate the previous version's single shared follow list to the active identity.
    const legacy = JSON.parse(localStorage.getItem(LEGACY_FOLLOWING_STORAGE_KEY) || "[]");
    const migrated = {};
    if (Array.isArray(legacy) && legacy.length) {
      migrated[currentUser?.email || "anonymous"] = legacy;
      localStorage.setItem(FOLLOWING_STORAGE_KEY, JSON.stringify(migrated));
    }
    return migrated;
  } catch (error) {
    console.warn("Could not load followed cats:", error);
    return {};
  }
}

let currentUser = loadCurrentUser();
let followingByUser = loadFollowingByUser();
let followedCats = new Set(followingByUser[currentUser?.email || "anonymous"] || []);
cats.forEach(cat => { cat.following = followedCats.has(cat.name); });

function currentIdentity() {
  return currentUser?.email || "anonymous";
}

function loadMessages() {
  try {
    const saved = localStorage.getItem(MESSAGES_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.filter(message =>
      message && typeof message.id === "string" &&
      typeof message.from === "string" && typeof message.to === "string" &&
      typeof message.text === "string" && Number.isFinite(Number(message.createdAt))
    ).map(message => ({ ...message, readBy: Array.isArray(message.readBy) ? message.readBy : [] })) : [];
  } catch (error) {
    console.warn("Could not load MeowSpace messages:", error);
    return [];
  }
}

let directMessages = loadMessages();
let messagesSectionActive = false;
let messagesWindowOpen = false;

function saveMessages() {
  try {
    localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(directMessages));
  } catch (error) {
    console.warn("Could not save MeowSpace messages:", error);
    toast("Could not save messages in this browser.");
  }
}

function getOtherAccountEmail() {
  if (!currentUser) return null;
  return currentUser.email === "admin@meowspace.com" ? "cat@example.com" : "admin@meowspace.com";
}

function getMessageAccountName(email) {
  if (currentUser?.email === email) return currentUser.profileName || currentUser.name || DEMO_ACCOUNTS[email]?.name || "Cat friend";
  const role = DEMO_ACCOUNTS[email]?.role || "user";
  return getUserProfileForEmail(email, role).profileName || DEMO_ACCOUNTS[email]?.name || "Cat friend";
}

function getUnreadMessagesCount(email = currentUser?.email) {
  if (!email) return 0;
  return directMessages.filter(message => message.to === email && !message.readBy.includes(email)).length;
}

function updateUnreadMessageBadge() {
  const count = getUnreadMessagesCount();
  const badge = $("unreadMessageBadge");
  if (!badge) return;
  badge.textContent = count > 99 ? "99+" : String(count);
  badge.classList.toggle("hidden", !currentUser || count === 0);
  badge.setAttribute("aria-label", `${count} unread message${count === 1 ? "" : "s"}`);
}

function markMessagesAsRead() {
  if (!currentUser) return;
  let changed = false;
  directMessages.forEach(message => {
    if (message.to === currentUser.email && !message.readBy.includes(currentUser.email)) {
      message.readBy.push(currentUser.email);
      changed = true;
    }
  });
  if (changed) saveMessages();
  updateUnreadMessageBadge();
}

function formatMessageTime(timestamp) {
  const date = new Date(Number(timestamp));
  if (Number.isNaN(date.getTime())) return "Time unknown";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function renderMessages() {
  const section = $("messages");
  if (!section) return;
  if (!currentUser) {
    messagesWindowOpen = false;
    messagesSectionActive = false;
    section.classList.add("hidden");
    section.classList.remove("is-minimized");
    updateUnreadMessageBadge();
    return;
  }
  section.classList.toggle("hidden", !messagesWindowOpen);
  updateUnreadMessageBadge();

  const otherEmail = getOtherAccountEmail();
  const otherAccount = DEMO_ACCOUNTS[otherEmail] || DEMO_ACCOUNTS["cat@example.com"];
  const otherProfile = getUserProfileForEmail(otherEmail, otherAccount.role);
  const otherName = getMessageAccountName(otherEmail);
  const otherAvatar = otherProfile.profileAvatar || otherAccount.avatar;
  const conversation = directMessages.filter(message =>
    (message.from === currentUser.email && message.to === otherEmail) ||
    (message.from === otherEmail && message.to === currentUser.email)
  ).sort((a, b) => Number(a.createdAt) - Number(b.createdAt));

  $("chatAvatar").textContent = otherAvatar;
  $("chatName").textContent = otherName;
  $("chatStatus").textContent = otherAccount.role === "admin" ? "Administrator" : "MeowSpace member";

  $("messageList").innerHTML = conversation.map(message => {
    const ownMessage = message.from === currentUser.email;
    const timestamp = Number(message.createdAt);
    const exactTime = new Date(timestamp).toLocaleString();
    return `<article class="chat-message ${ownMessage ? "own-message" : "received-message"}" data-message-id="${escapeHtml(message.id)}">
      <span class="chat-message-sender">${ownMessage ? "You" : escapeHtml(getMessageAccountName(message.from))}</span>
      <p>${escapeHtml(message.text)}</p>
      <time datetime="${new Date(timestamp).toISOString()}" title="${escapeHtml(exactTime)}">${formatMessageTime(timestamp)}</time>
    </article>`;
  }).join("") || `<p class="chat-empty">No messages yet. Send the first meow! 😺</p>`;
  $("messageFormStatus").textContent = "";
  $("messageList").scrollTop = $("messageList").scrollHeight;
  updateUnreadMessageBadge();
}



function loadLikedPostsByUser() {
  try {
    const saved = localStorage.getItem(LIKED_POSTS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    }

    // Migrate the previous version's liked state to the currently active identity.
    const legacyLikedPostIds = posts.filter(post => post.liked).map(post => post.id);
    const migrated = legacyLikedPostIds.length ? { [currentIdentity()]: legacyLikedPostIds } : {};
    localStorage.setItem(LIKED_POSTS_STORAGE_KEY, JSON.stringify(migrated));
    return migrated;
  } catch (error) {
    console.warn("Could not load liked posts:", error);
    return {};
  }
}

let likedPostsByUser = loadLikedPostsByUser();
let likedPostIds = new Set(likedPostsByUser[currentIdentity()] || []);

function isPostLikedByCurrentUser(postId) {
  return likedPostIds.has(postId);
}

function saveLikedPosts() {
  try {
    likedPostsByUser[currentIdentity()] = [...likedPostIds];
    localStorage.setItem(LIKED_POSTS_STORAGE_KEY, JSON.stringify(likedPostsByUser));
  } catch (error) {
    console.warn("Could not save liked posts:", error);
    toast("Could not save liked posts in this browser.");
  }
}

function loadLikesForCurrentUser() {
  likedPostIds = new Set(likedPostsByUser[currentIdentity()] || []);
  updateLikeCount();
}

function loadFollowingForCurrentUser() {
  followedCats = new Set(followingByUser[currentUser?.email || "anonymous"] || []);
  cats.forEach(cat => { cat.following = followedCats.has(cat.name); });
  updateFriendCount();
  renderCats();
}

function saveCurrentUser() {
  try {
    if (currentUser) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(currentUser));
    else localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (error) {
    console.warn("Could not save the MeowSpace login:", error);
    toast("Could not remember your login in this browser.");
  }
}

const PROFILE_DEFAULTS = {
  admin: { profileName: "Mittens", profileBio: "Professional napper. Amateur keyboard thief.", profileAvatar: "😺" },
  user: { profileName: "Pixel", profileBio: "Tiny paws, big opinions. Collector of sunbeams and snack crumbs.", profileAvatar: "😸" }
};

function getUserProfile(user = currentUser) {
  if (!user) return { profileName: "Anonymous Cat", profileBio: "Pawsing by incognito. Log in to show the world which cat you are!", profileAvatar: "🐾" };
  const defaults = PROFILE_DEFAULTS[user.role] || PROFILE_DEFAULTS.user;
  return {
    profileName: user.profileName || defaults.profileName,
    profileBio: user.profileBio || defaults.profileBio,
    profileAvatar: user.profileAvatar || defaults.profileAvatar
  };
}

const PROFILE_STORAGE_KEY = "meowspace-profiles-v1";
function loadSavedProfiles() {
  try {
    const profiles = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || "{}");
    return profiles && typeof profiles === "object" ? profiles : {};
  } catch (error) {
    console.warn("Could not load saved MeowSpace profiles:", error);
    return {};
  }
}
function getUserProfileForEmail(email, role) {
  const savedProfiles = loadSavedProfiles();
  return savedProfiles[email] || PROFILE_DEFAULTS[role] || PROFILE_DEFAULTS.user;
}
function saveUserProfile() {
  if (!currentUser) return;
  try {
    const savedProfiles = loadSavedProfiles();
    savedProfiles[currentUser.email] = {
      profileName: currentUser.profileName,
      profileBio: currentUser.profileBio,
      profileAvatar: currentUser.profileAvatar
    };
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(savedProfiles));
  } catch (error) {
    console.warn("Could not save the MeowSpace profile:", error);
    toast("Could not save this profile in your browser.");
  }
}

function renderProfile() {
  const profile = getUserProfile();
  $("profileName").textContent = profile.profileName;
  $("profileBio").textContent = profile.profileBio;
  $("profileAvatar").textContent = profile.profileAvatar;
  $("editProfileBtn").classList.toggle("hidden", !currentUser);
  $("profileLoginHint").classList.toggle("hidden", Boolean(currentUser));
  $("profileCard").classList.toggle("anonymous-profile", !currentUser);
}

function saveFollowing() {
  try {
    const identity = currentUser?.email || "anonymous";
    followingByUser[identity] = cats.filter(cat => cat.following).map(cat => cat.name);
    localStorage.setItem(FOLLOWING_STORAGE_KEY, JSON.stringify(followingByUser));
  } catch (error) {
    console.warn("Could not save followed cats:", error);
    toast("Could not save followed cats in this browser.");
  }
}

function updateFriendCount() {
  // Each followed cat counts as one friend; there is no hard-coded starting value.
  $("friendCount").textContent = followedCats.size;
}

function updateLikeCount() {
  // Count the posts liked by this account, rather than a placeholder number.
  $("likeCount").textContent = likedPostIds.size;
}

function updateLoginUI() {
  $("loginBtn").classList.toggle("hidden", Boolean(currentUser));
  $("logoutBtn").classList.toggle("hidden", !currentUser);
}

function savePosts() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  } catch (error) {
    console.warn("Could not save MeowSpace posts:", error);
    toast("Could not save changes in this browser.");
  }
}

const $ = id => document.getElementById(id);
const toast = msg => { $("toast").textContent = msg; $("toast").classList.add("show"); setTimeout(() => $("toast").classList.remove("show"), 1800); };

$("messagesNavLink").addEventListener("click", event => {
  event.preventDefault();
  if (!currentUser) {
    $("loginModal").classList.remove("hidden");
    toast("Log in to view your messages.");
    return;
  }
  messagesWindowOpen = true;
  messagesSectionActive = true;
  $("messages").classList.remove("hidden", "is-minimized");
  markMessagesAsRead();
  renderMessages();
});

$("closeMessagesBtn").addEventListener("click", () => {
  messagesWindowOpen = false;
  messagesSectionActive = false;
  $("messages").classList.add("hidden");
});

$("minimizeMessagesBtn").addEventListener("click", () => {
  const section = $("messages");
  const minimized = section.classList.toggle("is-minimized");
  $("minimizeMessagesBtn").textContent = minimized ? "□" : "−";
  $("minimizeMessagesBtn").setAttribute("aria-label", minimized ? "Restore messages" : "Minimize messages");
  $("minimizeMessagesBtn").title = minimized ? "Restore" : "Minimize";
});

// Enter sends a message; Shift+Enter keeps the normal textarea newline behaviour.
$("messageInput").addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    $("messageForm").requestSubmit();
  }
});

// Toggle the compact emoji picker and insert selected emojis at the caret.
$("toggleEmojiPickerBtn").addEventListener("click", () => {
  const picker = $("emojiPicker");
  const isOpening = picker.classList.contains("hidden");
  picker.classList.toggle("hidden", !isOpening);
  $("toggleEmojiPickerBtn").setAttribute("aria-expanded", String(isOpening));
});

$("emojiPicker").addEventListener("click", event => {
  const emojiButton = event.target.closest(".emoji-option");
  if (!emojiButton) return;

  const input = $("messageInput");
  const emoji = emojiButton.textContent;
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  input.value = input.value.slice(0, start) + emoji + input.value.slice(end);
  const caretPosition = start + emoji.length;
  input.focus();
  input.setSelectionRange(caretPosition, caretPosition);
  $("emojiPicker").classList.add("hidden");
  $("toggleEmojiPickerBtn").setAttribute("aria-expanded", "false");
});

// Close the picker when clicking elsewhere in the chat window.
document.addEventListener("click", event => {
  if (!event.target.closest("#emojiPicker") && !event.target.closest("#toggleEmojiPickerBtn")) {
    $("emojiPicker").classList.add("hidden");
    $("toggleEmojiPickerBtn").setAttribute("aria-expanded", "false");
  }
});

$("messageForm").addEventListener("submit", event => {
  event.preventDefault();
  if (!currentUser) {
    toast("Please log in to send a message.");
    return;
  }
  const input = $("messageInput");
  const text = input.value.trim();
  if (!text) {
    $("messageFormStatus").textContent = "Write a message before sending.";
    return;
  }
  const recipient = getOtherAccountEmail();
  if (!recipient) return;
  directMessages.push({
    id: `message-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    from: currentUser.email,
    to: recipient,
    text,
    createdAt: Date.now(),
    readBy: [currentUser.email]
  });
  saveMessages();
  input.value = "";
  renderMessages();
  toast("Message sent! 💌");
});

// Keep other tabs in sync when they share the same browser storage.
window.addEventListener("storage", event => {
  if (event.key === MESSAGES_STORAGE_KEY) {
    const previousMessages = directMessages;
    directMessages = loadMessages();
    const hasNewIncomingMessage = currentUser && directMessages.some(message =>
      message.to === currentUser.email &&
      !message.readBy.includes(currentUser.email) &&
      !previousMessages.some(previous => previous.id === message.id)
    );
    if (hasNewIncomingMessage) {
      messagesWindowOpen = true;
      messagesSectionActive = true;
    }
    if (messagesSectionActive && currentUser) markMessagesAsRead();
    renderMessages();
  }
});

function updateRoleUI() {
  const badge = $("roleBadge");
  if (!currentUser) {
    badge.classList.add("hidden");
    badge.textContent = "";
    return;
  }
  badge.classList.remove("hidden");
  badge.textContent = currentUser.role === "admin" ? "👑 Administrator" : "🐱 Member";
  badge.dataset.role = currentUser.role;
}

function formatRelativeTime(timestamp) {
  const date = new Date(Number(timestamp));
  if (Number.isNaN(date.getTime())) return "Date unknown";
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds} seconds ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString(undefined, {year: "numeric", month: "short", day: "numeric"});
}

function updatePostTimestamps() {
  document.querySelectorAll("time.post-timestamp").forEach(timeElement => {
    const timestamp = Number(timeElement.dataset.timestamp);
    timeElement.textContent = formatRelativeTime(timestamp);
    timeElement.title = new Date(timestamp).toLocaleString();
  });
}

function renderPosts() {
  const filter = $("feedFilter").value;
  // Public posts are visible to everyone. Private posts are visible only to
  // the account that created them; anonymous visitors cannot see private posts.
  const visible = posts.filter(p => {
    const canSeePost = p.isPublic !== false || Boolean(currentUser && p.authorEmail === currentUser.email);
    return canSeePost && (filter === "all" || p.type === filter);
  });
  // The Posts statistic reflects posts visible to the current visitor, so it
  // does not reveal the existence of another account's private posts.
  $("postCount").textContent = visible.length;
  $("feedList").innerHTML = visible.map(p => {
    const createdAt = Number(p.createdAt) || Date.now();
    const createdDate = new Date(createdAt);
    return `
    <article class="post" data-post-id="${p.id}">
      <div class="post-head">
        <div class="mini-avatar">${p.emoji}</div>
        <div class="post-meta"><strong>${escapeHtml(p.cat)}</strong><time class="post-timestamp" data-timestamp="${createdAt}" datetime="${createdDate.toISOString()}" title="${escapeHtml(createdDate.toLocaleString())}">${formatRelativeTime(createdAt)}</time></div>
        <span class="post-type">${p.isPublic === false ? `🔒 Private · ${p.type}` : p.type}</span>
      </div>
      ${p.image ? `<img class="post-photo" src="${p.image}" alt="Photo shared by ${escapeHtml(p.cat)}">` : ""}
      <p class="post-body">${escapeHtml(p.text)}</p>
      <div class="post-actions">
        <button class="btn secondary like-btn ${isPostLikedByCurrentUser(p.id) ? "liked":""}" data-like="${p.id}" aria-label="Like post">
          ${isPostLikedByCurrentUser(p.id) ? "❤️" : "🤍"} <span>${p.likes}</span>
        </button>
        <button class="btn secondary comment-btn" type="button" data-comment-toggle="${p.id}" aria-expanded="true">💬 Comment (${p.comments.length})</button>
        <button class="btn secondary delete-btn ${currentUser?.role === "admin" ? "" : "hidden"}" data-delete="${p.id}" aria-label="Delete post">🗑️ Delete</button>
      </div>
      <section class="comments-section" aria-label="Comments on ${escapeHtml(p.cat)}'s post">
        <div class="comment-list" data-comment-list="${p.id}">
          ${p.comments.map((comment, index) => `
            <div class="comment" data-comment-id="${comment.id ?? index}">
              <div class="comment-content">
                <strong>${escapeHtml(comment.name || "Cat friend")}</strong>
                ${comment.text ? `<p>${escapeHtml(comment.text)}</p>` : ""}
                ${comment.image ? `<img class="comment-photo" src="${comment.image}" alt="Photo attached by ${escapeHtml(comment.name || "Cat friend")}">` : ""}
              </div>
              ${currentUser?.role === "admin" ? `<button class="btn secondary delete-comment-btn" type="button" data-delete-comment-post="${p.id}" data-delete-comment-id="${comment.id ?? index}" aria-label="Delete comment by ${escapeHtml(comment.name || "Cat friend")}">🗑️ Delete</button>` : ""}
            </div>
          `).join("") || `<p class="no-comments">No comments yet. Be the first to leave a meow!</p>`}
        </div>
        <form class="comment-form" data-comment-form="${p.id}">
          <div class="comment-form-main">
            <label class="sr-only" for="comment-${p.id}">Write a comment on ${escapeHtml(p.cat)}'s post</label>
            <input id="comment-${p.id}" name="comment" type="text" maxlength="200" placeholder="Write a comment...">
            <label class="comment-photo-label" for="comment-photo-${p.id}">📷 Add photo</label>
            <input id="comment-photo-${p.id}" class="visually-hidden" name="commentPhoto" type="file" accept="image/*" aria-label="Attach a photo to your comment">
            <button class="btn primary" type="submit">Post comment</button>
          </div>
          <div class="comment-photo-preview-wrap hidden">
            <img id="comment-photo-preview-${p.id}" class="comment-photo-preview" alt="Comment photo preview">
            <button class="btn secondary remove-selected-photo" type="button" data-remove-comment-photo aria-label="Remove selected comment photo">✕ Remove photo</button>
          </div>
        </form>
      </section>
    </article>
  `;
  }).join("") || `<p class="empty">No posts match this filter.</p>`;
  updatePostTimestamps();
}

function renderCats() {
  const search = $("catSearch").value.toLowerCase().trim();
  const personality = $("personalityFilter").value;
  const visible = cats.filter(c => c.name.toLowerCase().includes(search) && (personality === "all" || c.personality === personality));
  $("catGrid").innerHTML = visible.map(c => `
    <article class="cat-card" data-cat-name="${c.name}">
      <div class="cat-photo">${c.emoji}</div>
      <div class="cat-info">
        <h3>${escapeHtml(c.name)}</h3>
        <p>${c.age} years old</p>
        <p>${escapeHtml(c.bio)}</p>
        <span class="tag">${c.personality}</span>
        <button class="btn ${c.following ? "primary":"secondary"} follow-btn" data-follow="${c.name}" style="margin-top:12px">
          ${c.following ? "Following ✓" : "Follow"}
        </button>
      </div>
    </article>
  `).join("");
  $("noCats").classList.toggle("hidden", visible.length !== 0);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
}

$("feedFilter").addEventListener("change", renderPosts);
$("catSearch").addEventListener("input", renderCats);
$("personalityFilter").addEventListener("change", renderCats);

document.addEventListener("click", e => {
  const removeCommentPhoto = e.target.closest("[data-remove-comment-photo]");
  if (removeCommentPhoto) {
    const form = removeCommentPhoto.closest("[data-comment-form]");
    const input = form?.querySelector('input[name="commentPhoto"]');
    const previewWrap = form?.querySelector(".comment-photo-preview-wrap");
    const preview = form?.querySelector(".comment-photo-preview");
    const photoLabel = form?.querySelector(".comment-photo-label");
    if (input) input.value = "";
    if (preview) preview.src = "";
    previewWrap?.classList.add("hidden");
    photoLabel?.classList.remove("hidden");
    return;
  }

  if (e.target.closest("#removePostPhoto")) {
    $("postPhoto").value = "";
    $("photoPreview").src = "";
    $("photoPreviewWrap").classList.add("hidden");
    $("postPhotoName").textContent = "";
    $("postPhotoName").classList.add("hidden");
    $("postMessage").textContent = "Photo removed. You can choose another one.";
    return;
  }

  const like = e.target.closest("[data-like]");
  if (like) {
    const post = posts.find(p => String(p.id) === like.dataset.like);
    if (!post) return;
    const postId = post.id;
    if (likedPostIds.has(postId)) {
      likedPostIds.delete(postId);
      post.likes = Math.max(0, Number(post.likes || 0) - 1);
    } else {
      likedPostIds.add(postId);
      post.likes = Number(post.likes || 0) + 1;
    }
    saveLikedPosts();
    savePosts();
    updateLikeCount();
    renderPosts();
    return;
  }

  const follow = e.target.closest("[data-follow]");
  if (follow) {
    const cat = cats.find(c => c.name === follow.dataset.follow);
    cat.following = !cat.following;
    if (cat.following) followedCats.add(cat.name);
    else followedCats.delete(cat.name);
    saveFollowing();
    updateFriendCount();
    renderCats();
    toast(cat.following ? `You are now following ${cat.name}! 🐾` : `You unfollowed ${cat.name}.`);
    return;
  }

  const deleteCommentButton = e.target.closest("[data-delete-comment-post]");
  if (deleteCommentButton) {
    if (currentUser?.role !== "admin") {
      toast("Only an administrator can delete comments.");
      return;
    }
    const post = posts.find(p => String(p.id) === deleteCommentButton.dataset.deleteCommentPost);
    if (!post) return;
    const commentId = deleteCommentButton.dataset.deleteCommentId;
    const comment = post.comments.find((item, index) => String(item.id ?? index) === commentId);
    if (!comment) return;
    const confirmed = confirm(`Delete this comment by ${comment.name || "Cat friend"}?\n\nThis action cannot be undone.`);
    if (!confirmed) return;
    post.comments = post.comments.filter((item, index) => String(item.id ?? index) !== commentId);
    savePosts();
    renderPosts();
    toast("Comment deleted successfully. 🗑️");
    return;
  }

  const deleteButton = e.target.closest("[data-delete]");
  if (deleteButton) {
    if (currentUser?.role !== "admin") {
      toast("Only an administrator can delete posts.");
      return;
    }
    const post = posts.find(p => p.id == deleteButton.dataset.delete);
    if (!post) return;
    const confirmed = confirm(`Delete ${post.cat}'s post?\n\nThis action cannot be undone.`);
    if (!confirmed) return;
    const deletedPostId = post.id;
    posts = posts.filter(p => p.id != deleteButton.dataset.delete);
    // A deleted post should no longer count toward any account's liked-post total.
    Object.keys(likedPostsByUser).forEach(identity => {
      likedPostsByUser[identity] = (likedPostsByUser[identity] || []).filter(id => id !== deletedPostId);
    });
    likedPostIds = new Set(likedPostsByUser[currentIdentity()] || []);
    saveLikedPosts();
    savePosts();
    renderPosts();
    updateLikeCount();
    toast("Post deleted successfully. 🗑️");
    return;
  }

  const commentToggle = e.target.closest("[data-comment-toggle]");
  if (commentToggle) {
    const input = $("comment-" + commentToggle.dataset.commentToggle);
    if (input) input.focus();
    return;
  }

  const scroll = e.target.closest("[data-scroll]");
  if (scroll) document.querySelector(scroll.dataset.scroll).scrollIntoView({behavior:"smooth"});
});

document.addEventListener("change", e => {
  const photoInput = e.target.closest('input[name="commentPhoto"]');
  if (!photoInput) return;
  const form = photoInput.closest("[data-comment-form]");
  const previewWrap = form?.querySelector(".comment-photo-preview-wrap");
  const preview = form?.querySelector(".comment-photo-preview");
  const photoLabel = form?.querySelector(".comment-photo-label");
  const file = photoInput.files[0];
  if (!preview || !previewWrap || !photoLabel) return;

  const clearSelection = () => {
    photoInput.value = "";
    preview.src = "";
    previewWrap.classList.add("hidden");
    photoLabel.classList.remove("hidden");
  };

  if (!file) {
    clearSelection();
    return;
  }
  if (!file.type.startsWith("image/")) {
    clearSelection();
    toast("Please choose an image file.");
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    clearSelection();
    toast("Please choose an image smaller than 2 MB.");
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    preview.src = reader.result;
    previewWrap.classList.remove("hidden");
    photoLabel.classList.add("hidden");
  };
  reader.onerror = () => {
    clearSelection();
    toast("The photo could not be read. Please try another file.");
  };
  reader.readAsDataURL(file);
});

document.addEventListener("submit", e => {
  const form = e.target.closest("[data-comment-form]");
  if (!form) return;
  e.preventDefault();
  const post = posts.find(p => String(p.id) === form.dataset.commentForm);
  const input = form.querySelector('input[name="comment"]');
  const photoInput = form.querySelector('input[name="commentPhoto"]');
  const text = input.value.trim();
  const file = photoInput.files[0];
  if (!post) return;
  if (!text && !file) {
    toast("Write a comment or attach a photo first.");
    return;
  }
  if (file && (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024)) {
    toast(file.type.startsWith("image/") ? "Please choose an image smaller than 2 MB." : "Please choose an image file.");
    return;
  }
  const publishComment = imageData => {
    post.comments.push({
      id: Date.now(),
      name: currentUser?.profileName || currentUser?.name || "Guest Cat",
      text,
      image: imageData,
      createdAt: Date.now()
    });
    savePosts();
    renderPosts();
    const newInput = $("comment-" + post.id);
    if (newInput) newInput.focus();
    toast("Comment posted! 💬");
  };
  if (file) {
    const reader = new FileReader();
    reader.onload = () => publishComment(reader.result);
    reader.onerror = () => toast("The photo could not be read. Please try another file.");
    reader.readAsDataURL(file);
  } else {
    publishComment(null);
  }
});

function clearPostPhotoSelection() {
  $("postPhoto").value = "";
  $("photoPreview").src = "";
  $("photoPreviewWrap").classList.add("hidden");
  $("postPhotoName").textContent = "";
  $("postPhotoName").classList.add("hidden");
}

$("postType").addEventListener("change", () => {
  const needsPhoto = $("postType").value === "photos";
  $("photoUploadGroup").classList.toggle("hidden", !needsPhoto);
  $("postPhoto").required = needsPhoto;
  if (!needsPhoto) clearPostPhotoSelection();
});

$("postPhoto").addEventListener("change", () => {
  const file = $("postPhoto").files[0];
  const preview = $("photoPreview");
  if (!file) {
    clearPostPhotoSelection();
    return;
  }
  if (!file.type.startsWith("image/")) {
    clearPostPhotoSelection();
    $("postMessage").textContent = "Please choose an image file.";
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    clearPostPhotoSelection();
    $("postMessage").textContent = "Please choose an image smaller than 2 MB.";
    return;
  }
  $("postPhotoName").textContent = file.name;
  $("postPhotoName").classList.remove("hidden");
  const reader = new FileReader();
  reader.onload = () => {
    preview.src = reader.result;
    $("photoPreviewWrap").classList.remove("hidden");
    $("postMessage").textContent = "Photo ready to post! 📸";
  };
  reader.onerror = () => {
    clearPostPhotoSelection();
    $("postMessage").textContent = "The photo could not be read. Please try another file.";
  };
  reader.readAsDataURL(file);
});

$("postForm").addEventListener("submit", e => {
  e.preventDefault();
  const catName = $("postCat").value.trim();
  const type = $("postType").value;
  const text = $("postText").value.trim();
  const file = $("postPhoto").files[0];
  if (!catName || !type || text.length < 5) {
    $("postMessage").textContent = "Please complete all fields. Your meow is too short!";
    return;
  }
  if (type === "photos" && !file) {
    $("postMessage").textContent = "Please choose a photo for your photo post.";
    return;
  }
  const isPublic = $("postPublic").checked;
  if (!isPublic && !currentUser) {
    $("postMessage").textContent = "Please log in to create a private post. Only your account will be able to see it.";
    return;
  }

  const publishPost = imageData => {
    posts.unshift({
      id: Date.now(),
      cat: catName,
      emoji: currentUser?.profileAvatar || "😺",
      type,
      text,
      image: imageData,
      likes: 0,
      liked: false,
      comments: [],
      isPublic,
      authorEmail: currentUser?.email || null,
      createdAt: Date.now()
    });
    savePosts();
    renderPosts();
    $("postForm").reset();
    $("postPublic").checked = true;
    $("photoUploadGroup").classList.add("hidden");
    $("postPhoto").required = false;
    clearPostPhotoSelection();
    $("postMessage").textContent = "Post published successfully! 🐾";
  };

  if (type === "photos" && file) {
    const reader = new FileReader();
    reader.onload = () => publishPost(reader.result);
    reader.onerror = () => { $("postMessage").textContent = "The photo could not be read. Please try another file."; };
    reader.readAsDataURL(file);
  } else {
    publishPost(null);
  }
});

$("loginBtn").addEventListener("click", () => $("loginModal").classList.remove("hidden"));
$("logoutBtn").addEventListener("click", () => {
  currentUser = null;
  saveCurrentUser();
  updateLoginUI();
  updateRoleUI();
  loadFollowingForCurrentUser();
  loadLikesForCurrentUser();
  renderProfile();
  renderPosts();
  messagesSectionActive = false;
  messagesWindowOpen = false;
  renderMessages();
  toast("You have been logged out.");
});

$("loginForm").addEventListener("submit", e => {
  e.preventDefault();
  const email = $("loginEmail").value.trim();
  const password = $("loginPassword").value;
  const accounts = {
    "cat@example.com": { password: "meow123", name: "Pixel", role: "user" },
    "admin@meowspace.com": { password: "admin123", name: "Mittens", role: "admin" }
  };

  const account = accounts[email];
  if (account && account.password === password) {
    const defaults = PROFILE_DEFAULTS[account.role];
    currentUser = {
      email,
      name: account.name,
      role: account.role,
      ...defaults,
      ...getUserProfileForEmail(email, account.role)
    };
    saveCurrentUser();
    $("loginMessage").textContent = "Login successful!";
    $("loginModal").classList.add("hidden");
    updateLoginUI();
    updateRoleUI();
    loadFollowingForCurrentUser();
    loadLikesForCurrentUser();
    renderProfile();
    renderPosts();
    renderMessages();
    toast(account.role === "admin" ? "Welcome, Administrator! 👑" : "Welcome back, Pixel! 😸");
  } else {
    $("loginMessage").textContent = "Invalid email or password.";
  }
});

$("editProfileBtn").addEventListener("click", () => {
  if (!currentUser) return;
  const profile = getUserProfile();
  $("editName").value = profile.profileName;
  $("editBio").value = profile.profileBio;
  $("editAvatar").value = profile.profileAvatar;
  $("profileModal").classList.remove("hidden");
});

$("profileForm").addEventListener("submit", e => {
  e.preventDefault();
  if (!currentUser) return;
  currentUser.profileName = $("editName").value.trim();
  currentUser.profileBio = $("editBio").value.trim();
  currentUser.profileAvatar = $("editAvatar").value;
  currentUser.name = currentUser.profileName;
  saveUserProfile();
  saveCurrentUser();
  renderProfile();
  $("profileMessage").textContent = "Profile saved successfully!";
  setTimeout(() => $("profileModal").classList.add("hidden"), 700);
});

document.querySelectorAll("[data-close]").forEach(btn => btn.addEventListener("click", () => $(btn.dataset.close).classList.add("hidden")));

const THEME_STORAGE_KEY = "meowspace-theme-v1";
function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark", isDark);
  $("themeToggle").textContent = isDark ? "☀️" : "🌙";
  $("themeToggle").setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}

try {
  applyTheme(localStorage.getItem(THEME_STORAGE_KEY) || "light");
} catch (error) {
  applyTheme("light");
}

$("themeToggle").addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("dark") ? "light" : "dark";
  applyTheme(nextTheme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch (error) {
    console.warn("Could not save the selected theme:", error);
  }
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") document.querySelectorAll(".modal:not(.hidden)").forEach(m => m.classList.add("hidden"));
});

updateLoginUI();
updateRoleUI();
renderProfile();
renderPosts();
updateFriendCount();
updateLikeCount();
renderCats();
renderMessages();
if (location.hash === "#messages" && currentUser) {
  messagesWindowOpen = true;
  messagesSectionActive = true;
  markMessagesAsRead();
  renderMessages();
}

// Keep relative post times fresh while the page remains open.
setInterval(updatePostTimestamps, 60 * 1000);
