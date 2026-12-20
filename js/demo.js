// Start independently of the page's module graph. Native controls work without JS.
(() => {
  const demo = document.querySelector("#demo");
  const video = demo.querySelector("video");
  const play = demo.querySelector(".demo-play");
  const quality = demo.querySelector("select");
  const direct = demo.querySelector(".demo-tools a");
  const status = demo.querySelector("[role=status]");
  const sources = { 360: "media/figo-360p.mp4?v=english68", 540: video.getAttribute("src"), 1080: "media/figo-demo.mp4?v=english68" };
  const connection = navigator.connection;
  let automatic = true;
  let timer;

  function select(value, resume) {
    clearTimeout(timer);
    const time = video.ended ? 0 : video.currentTime;
    quality.value = value;
    direct.href = sources[value];
    video.src = sources[value];
    if (time) video.currentTime = time;
    if (resume) start();
  }

  function start() {
    play.hidden = true;
    video.controls = true;
    video.play().catch((error) => {
      // Changing sources cancels a pending play request.
      if (error.name !== "AbortError" && !video.error) status.textContent = "Press play to resume";
    });
  }

  function useLite() {
    if (!automatic || quality.value !== "540") return false;
    select("360", true);
    return true;
  }

  if (connection?.saveData || connection?.downlink < 1.4 || ["slow-2g", "2g", "3g"].includes(connection?.effectiveType)) {
    select("360", false);
  }
  video.controls = false;
  play.hidden = false;
  quality.hidden = false;
  play.addEventListener("click", () => {
    start();
    video.focus({ preventScroll: true });
  });
  quality.addEventListener("change", () => {
    automatic = false;
    status.textContent = "";
    select(quality.value, !video.paused);
  });
  video.addEventListener("waiting", () => {
    if (video.paused) return;
    status.textContent = "Buffering…";
    clearTimeout(timer);
    if (automatic && quality.value === "540") timer = setTimeout(useLite, 4000);
  });
  for (const event of ["playing", "pause", "ended"]) {
    video.addEventListener(event, () => {
      clearTimeout(timer);
      if (!video.error) status.textContent = "";
    });
  }
  video.addEventListener("error", () => {
    clearTimeout(timer);
    if (play.hidden && useLite()) return;
    status.textContent = "Try another quality";
  });
})();
