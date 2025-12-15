export function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/service-worker.js")
        .then((registration) => {
          console.log("[v0] ServiceWorker registered:", registration)
        })
        .catch((error) => {
          console.log("[v0] ServiceWorker registration failed:", error)
        })
    })
  }
}
