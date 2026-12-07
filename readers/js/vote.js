import { addComment, castVote, initConsent, listComments, myCommentAuthor, myVote, voteResults } from "./api.js";

const voteMessage = document.getElementById("msg");
const results = document.getElementById("results");
const needle = document.getElementById("swingometer-needle");
const voteButtons = document.querySelectorAll("[data-choice]");
const banner = document.getElementById("banner");
const chatGate = document.getElementById("chat-gate");
const chatMessage = document.getElementById("chat-msg");
const commentsList = document.getElementById("list");
const form = document.getElementById("form");
const authorInput = document.getElementById("author");
const bodyInput = document.getElementById("body");
const replyingTo = document.getElementById("replying-to");
const cancelReply = document.getElementById("cancel-reply");
let voter = null;
let hasVoted = false;
let replyParent = null;

function showResults(counts) {
  if (!Number.isSafeInteger(counts.did) || counts.did < 0 ||
      !Number.isSafeInteger(counts.didnt) || counts.didnt < 0) {
    throw new Error("The vote results couldn't be displayed. Please try again.");
  }
  const total = counts.did + counts.didnt;
  if (total === 0) {
    needle.style.visibility = "hidden";
    results.textContent = "No votes yet. Be the first to vote!";
    return;
  }
  const didPercent = Math.round(counts.did / total * 100);
  const angle = (counts.didnt / total * 160) - 80;
  needle.setAttribute("transform", `rotate(${angle} 120 120)`);
  needle.style.visibility = "visible";
  results.textContent = `She did: ${didPercent}% · She didn't: ${100 - didPercent}%`;
}

function updateChatAccess() {
  form.hidden = !hasVoted;
  chatGate.textContent = hasVoted
    ? "You've voted. You can now comment or reply to a reader."
    : "Vote above to join the conversation or reply.";
  commentsList.querySelectorAll("[data-reply]").forEach((button) => {
    button.hidden = !hasVoted;
  });
}

function setReply(comment) {
  replyParent = comment;
  replyingTo.textContent = `Replying to ${comment.author}: ${comment.body}`;
  replyingTo.hidden = false;
  cancelReply.hidden = false;
  bodyInput.focus();
}

function clearReply() {
  replyParent = null;
  replyingTo.hidden = true;
  cancelReply.hidden = true;
  replyingTo.textContent = "";
}

function renderComment(comment) {
  const article = document.createElement("article");
  article.className = "chat-message";

  const header = document.createElement("header");
  header.className = "chat-message-header";
  const name = document.createElement("strong");
  name.textContent = comment.author;
  const time = document.createElement("time");
  time.dateTime = comment.created_at;
  time.textContent = new Date(comment.created_at).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  header.append(name, time);

  const body = document.createElement("p");
  body.className = "chat-message-body";
  body.textContent = comment.body;
  const reply = document.createElement("button");
  reply.className = "text-link chat-reply";
  reply.type = "button";
  reply.dataset.reply = "";
  reply.textContent = "Reply";
  reply.addEventListener("click", () => setReply(comment));

  article.append(header, body, reply);
  const replies = document.createElement("div");
  replies.className = "chat-replies";
  comment.replies.forEach((child) => replies.append(renderComment(child)));
  if (comment.replies.length) article.append(replies);
  return article;
}

function showComments(rows) {
  const byId = new Map(rows.slice().reverse().map((comment) => [comment.id, { ...comment, replies: [] }]));
  const roots = [];
  byId.forEach((comment) => {
    const parent = byId.get(comment.parent_id);
    if (parent) parent.replies.push(comment);
    else roots.push(comment);
  });
  if (roots.length) {
    commentsList.replaceChildren(...roots.map(renderComment));
  } else {
    const empty = document.createElement("p");
    empty.className = "chat-empty";
    empty.textContent = "No comments yet. Be the first to share what you think.";
    commentsList.replaceChildren(empty);
  }
  updateChatAccess();
}

async function loadComments() {
  try {
    showComments(await listComments());
  } catch (error) {
    chatMessage.textContent = error.message;
  }
}

async function refreshVoteState() {
  if (!voter) {
    hasVoted = false;
    voteButtons.forEach((button) => { button.disabled = true; });
    voteMessage.textContent = "Accept the cookie to cast your vote.";
    updateChatAccess();
    return;
  }

  voteButtons.forEach((button) => { button.disabled = true; });
  voteMessage.textContent = "Checking your vote and posting name...";
  try {
    const [previousVote, savedAuthor] = await Promise.all([myVote(voter), myCommentAuthor(voter)]);
    hasVoted = Boolean(previousVote);
    authorInput.value = savedAuthor ?? "";
    authorInput.readOnly = savedAuthor !== null;
    voteButtons.forEach((button) => { button.disabled = false; });
    voteMessage.textContent = "";
    if (previousVote) {
      voteMessage.textContent = `You voted: ${previousVote === "did" ? "She did" : "She didn't"}. You can change your vote.`;
    }
    updateChatAccess();
  } catch (error) {
    hasVoted = false;
    voteMessage.textContent = `Couldn't check your vote and posting name. Please refresh the page. ${error.message}`;
    updateChatAccess();
  }
}

voteResults().then(showResults).catch((error) => {
  results.textContent = error.message;
});

initConsent(banner, (id) => {
  voter = id;
  return refreshVoteState();
});

voteButtons.forEach((button) => button.addEventListener("click", async () => {
  if (!voter) return;
  button.disabled = true;
  try {
    showResults(await castVote(voter, button.dataset.choice));
    hasVoted = true;
    voteMessage.textContent = "Thanks, your vote is in. You can change it at any time.";
    updateChatAccess();
  } catch (error) {
    voteMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}));

cancelReply.addEventListener("click", clearReply);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!voter || !hasVoted) {
    chatMessage.textContent = "Cast your vote above before commenting.";
    return;
  }

  const submitButton = form.querySelector('[type="submit"]');
  submitButton.disabled = true;
  try {
    const author = authorInput.value.trim();
    await addComment(voter, author, bodyInput.value, replyParent?.id ?? null);
    authorInput.value = author;
    authorInput.readOnly = true;
    bodyInput.value = "";
    clearReply();
    chatMessage.textContent = "Your comment has been posted.";
    await loadComments();
  } catch (error) {
    chatMessage.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
});

loadComments();
