const statusNode = document.querySelector("#api-status");
fetch("/api/health", { credentials: "same-origin", cache: "no-store" })
  .then((response) => {
    if (!response.ok) throw new Error("API unavailable");
    return response.json();
  })
  .then((data) => {
    statusNode.textContent = data.status === "ok" ? "API ONLINE · FOUNDATION ONLY" : "API STATUS UNKNOWN";
  })
  .catch(() => {
    statusNode.textContent = "API STATUS UNAVAILABLE";
  });
