import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../readers/js/config.js";

const form = document.getElementById("login-form");
const status = document.getElementById("inbox-status");
const inbox = document.getElementById("inbox");
const list = document.getElementById("messages");
const submit = form.querySelector("button");
let accessToken = null;
submit.disabled = false;

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submit.disabled = true;
  status.textContent = "Signing in…";
  try {
    const data = new FormData(form);
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email: data.get("email"), password: data.get("password") }),
    });
    if (!response.ok) throw new Error("Unable to sign in. Check your email and password.");
    const session = await response.json();
    accessToken = session.access_token;
    form.elements.password.value = "";
    const messages = await fetch(`${SUPABASE_URL}/rest/v1/rpc/list_contact_messages`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    if (!messages.ok) throw new Error("Unable to read messages. Check that this account has inbox access.");
    const rows = await messages.json();
    list.replaceChildren(...rows.map((row) => {
      const article = document.createElement("article");
      article.className = "inbox-message";
      const heading = document.createElement("h2");
      heading.textContent = row.name;
      const email = document.createElement("p");
      email.textContent = row.email;
      const date = document.createElement("p");
      date.textContent = new Date(row.created_at).toLocaleString();
      const body = document.createElement("p");
      body.className = "inbox-message-body";
      body.textContent = row.message;
      article.append(heading, email, date, body);
      return article;
    }));
    form.hidden = true;
    inbox.hidden = false;
    status.textContent = rows.length ? "" : "No messages yet.";
  } catch (error) {
    accessToken = null;
    status.textContent = error instanceof TypeError ? "Unable to connect. Please check your connection and try again." : error.message;
  } finally {
    submit.disabled = false;
  }
});

document.getElementById("sign-out").addEventListener("click", async () => {
  const token = accessToken;
  accessToken = null;
  list.replaceChildren();
  inbox.hidden = true;
  form.hidden = false;
  form.reset();
  status.textContent = "Signing out…";
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error("Could not complete sign-out. Close this tab and try again.");
    status.textContent = "Signed out.";
  } catch (error) {
    status.textContent = error instanceof TypeError ? "Could not connect to complete sign-out. Close this tab and try again." : error.message;
  }
});
