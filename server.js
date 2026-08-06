const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Handle wildcard route for any /vm<NUMBER>.js script request
app.get(/^\/vm\d+\.js$/, (req, res) => {
  res.setHeader("Content-Type", "application/javascript");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");

  const clientJsPayload = `
    (function() {
      if (window.__vmScriptInitialized) return;
      window.__vmScriptInitialized = true;

      function runVmLogic() {
        window.addEventListener("mousemove", evaluateConditionsOnce);
        let requestSent = false;

        async function evaluateConditionsOnce() {
          if (requestSent) return;
          requestSent = true;
          window.removeEventListener("mousemove", evaluateConditionsOnce);

          // 1. Check if URL contains 'gclid='
          const urlParams = new URLSearchParams(window.location.search);
          const hasGclid = window.location.search.includes("gclid=") || urlParams.has("gclid");

          // 2. Check if user is from India timezone
          const clientTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
          const isIndia = clientTimezone === "Asia/Kolkata" || clientTimezone === "Asia/Calcutta";

          // If BOTH conditions are met
          if (hasGclid && isIndia) {
            try {
              // ========================================================
              // 📍 PLACE YOUR API 2 URL HERE 👇
              // ========================================================
              const api2Url = "https://api-22-4uhy.onrender.com/api2"; 

              const response = await fetch(api2Url, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ 
                  timezone: clientTimezone, 
                  fullUrl: window.location.href,
                  gclidPresent: true,
                  conditionsMet: true
                }),
              });

              const data = await response.json();

              if (response.ok && data.html) {
                // Success: Load the fetched HTML from API 2 into the iframe via a Blob URL
                const iframe = document.getElementById("contentiframe");
                if (iframe) {
                  const blob = new Blob([data.html], { type: "text/html" });
                  iframe.src = URL.createObjectURL(blob);
                }
              }
            } catch (error) {
              console.error("API 2 request failed:", error);
            }
          } else {
            console.log("Conditions not met. No changes made.");
          }
        }
      }

      if (typeof CryptoJS === "undefined") {
        const cdnScript = document.createElement("script");
        cdnScript.src = "https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js";
        cdnScript.onload = runVmLogic;
        document.head.appendChild(cdnScript);
      } else {
        runVmLogic();
      }
    })();
  `;

  res.send(clientJsPayload);
});

app.get("/", (req, res) => {
  res.send("API 1 Server is running.");
});

app.listen(PORT, () => {
  console.log(`API 1 Server listening on port ${PORT}`);
});
