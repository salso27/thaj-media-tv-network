
/* ThaJ_Media TV - Christmas 2026
   Temporary Christmas experience
*/

(() => {
  // Christmas theme ends on 28 December 2026,
  // Tanzania time (UTC+3).
  const expiryDate = new Date("2026-12-28T00:00:00+03:00");

  if (new Date() >= expiryDate) return;

  function startChristmas() {
    if (document.getElementById("thaj-christmas")) return;

    // Main Christmas layer
    const layer = document.createElement("div");
    layer.id = "thaj-christmas";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);

    // Christmas banner
    const banner = document.createElement("div");
    banner.className = "thaj-christmas-banner";
    banner.innerHTML =
      ' <span>✦ MERRY CHRISTMAS 2026 ✦</span> ' +
      ' — Entertainment Without Borders ';
    document.body.prepend(banner);

    // Snowfall
    for (let i = 0; i < 24; i++) {
      const snow = document.createElement("span");
      snow.className = "thaj-snow";
      snow.textContent = "❄";

      snow.style.left = Math.random() * 100 + "%";
      snow.style.animationDuration = (7 + Math.random() * 10) + "s";
      snow.style.animationDelay = (-Math.random() * 15) + "s";
      snow.style.fontSize = (10 + Math.random() * 14) + "px";

      layer.appendChild(snow);
    }

    // Christmas gift button
    const gift = document.createElement("button");
    gift.className = "thaj-gift";
    gift.type = "button";
    gift.textContent = "🎁";
    gift.setAttribute("aria-label", "Christmas greeting");
    document.body.appendChild(gift);

    // Greeting popup
    gift.addEventListener("click", () => {
      if (document.getElementById("thaj-christmas-popup")) return;

      const popup = document.createElement("div");
      popup.id = "thaj-christmas-popup";

      popup.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 10000;
        display: grid;
        place-items: center;
        padding: 20px;
        background: rgba(0,0,0,.78);
        backdrop-filter: blur(8px);
      `;

      popup.innerHTML = `
        <div style="
          width: min(420px, 100%);
          padding: 32px 24px;
          text-align: center;
          color: #f8e9c5;
          background: linear-gradient(145deg,#101827,#292014);
          border: 1px solid #d8b66c;
          border-radius: 18px;
          box-shadow: 0 15px 60px rgba(0,0,0,.5);
        ">
          <div style="font-size:42px">🎄</div>
          <h2 style="color:#e7c477;margin:14px 0">
            Merry Christmas!
          </h2>
          <p style="line-height:1.7">
            ThaJ_Media TV wishes you joy, peace
            and unforgettable entertainment this Christmas.
          </p>
          <p style="color:#e7c477;font-weight:bold">
            Entertainment Without Borders
          </p>
          <button id="thaj-close-popup" style="
            margin-top:12px;
            padding:11px 26px;
            border:1px solid #d8b66c;
            border-radius:30px;
            background:#d8b66c;
            color:#101827;
            font-weight:bold;
            cursor:pointer;
          ">Continue Watching</button>
        </div>
      `;

      document.body.appendChild(popup);

      document.getElementById("thaj-close-popup")
        .addEventListener("click", () => popup.remove());

      popup.addEventListener("click", (event) => {
        if (event.target === popup) popup.remove();
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startChristmas);
  } else {
    startChristmas();
  }
})();
