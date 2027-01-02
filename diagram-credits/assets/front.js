/* Downloads without leaving the page. Without this script the buttons still work as normal forms. */
document.addEventListener("submit", async (e) => {
  const form = e.target.closest(".dc-form");
  if (!form || !window.fetch || !window.HTMLDialogElement) return;
  e.preventDefault();
  const T = window.dcText, btn = form.querySelector("button"), row = form.closest(".dc-file");
  const msg = form.closest(".dc-files,.dc-mine").querySelector(".dc-msg"), label = btn.textContent;
  msg.hidden = true; btn.disabled = true; btn.textContent = T.working;
  try {
    const body = new FormData(form); body.append("ajax", "1");
    const r = await fetch(form.getAttribute("action"), { method: "POST", body, credentials: "same-origin" });
    if (!r.ok || (r.headers.get("content-type") || "").indexOf("image/") !== 0) {
      const j = await r.json().catch(() => ({ error: T.lost }));
      msg.textContent = j.error; msg.hidden = false; btn.textContent = label;
      document.dispatchEvent(new CustomEvent("dc:refused", { detail: { code: j.code, el: msg } }));
      return;
    }
    const left = r.headers.get("x-dc-balance"), paid = +r.headers.get("x-dc-paid");
    const name = (/filename="([^"]+)"/.exec(r.headers.get("content-disposition") || "") || [])[1] || "diagram.png";
    const url = URL.createObjectURL(await r.blob());
    document.querySelectorAll(".dc-balance").forEach((b) => (b.textContent = left));
    if (row.dataset.cost > 0) { row.dataset.cost = 0; row.querySelector("em").textContent = T.yours; }
    btn.textContent = T.again;
    const d = document.createElement("dialog"); d.className = "dc-dialog"; d.setAttribute("aria-label", T.title);
    const h = document.createElement("h2"), p = document.createElement("p"), img = new Image(), a = document.createElement("a"), x = document.createElement("button"), bar = document.createElement("div");
    h.textContent = T.title; p.textContent = paid ? T.paid.replace("%1$s", paid).replace("%2$s", left) : T.free;
    img.src = url; img.alt = T.title; a.href = url; a.download = name; a.textContent = T.save; a.className = "dc-btn"; x.textContent = T.close; x.className = "dc-plain"; x.type = "button"; bar.className = "dc-bar"; bar.append(a, x);
    d.append(h, p, img, bar); document.body.append(d); d.showModal();
    x.onclick = () => d.close(); d.onclick = (ev) => ev.target === d && d.close();
    d.onclose = () => { d.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
  } catch (_) { msg.textContent = T.lost; msg.hidden = false; btn.textContent = label; }
  finally { btn.disabled = false; }
});
