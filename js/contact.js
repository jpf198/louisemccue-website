import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../readers/js/config.js";

const form = document.getElementById("contact-form");
const status = form.querySelector(".form-status");
const submit = form.querySelector("button");
submit.disabled = false;

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const name = data.get("name").trim();
  const email = data.get("email").trim();
  const message = data.get("message").trim();
  if (!name || !email || !message) {
    status.textContent = "Please fill in all fields.";
    return;
  }
  submit.disabled = true;
  status.textContent = "Sending your message…";
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_contact_message`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_name: name, p_email: email, p_message: message }),
    });
    if (!response.ok) throw new Error("Unable to send your message. Please try again later.");
    form.reset();
    status.textContent = "Thank you! Your message has been sent to Lou.";
  } catch (error) {
    status.textContent = error instanceof TypeError ? "Unable to connect. Please check your connection and try again." : error.message;
  } finally {
    submit.disabled = false;
  }
});
