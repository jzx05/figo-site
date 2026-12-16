// The run screen: a real /figo-paper session replayed in a drawn pi terminal.
// The replay starts when the reader presses play, never at load, so it is the same
// every time; it keeps the run's order and relative pace, compressed to about 25 s.

const REPLAY_SECONDS = 25;
const STEP_MIN = 0.12; // seconds between two lines, so a burst still reads line by line

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

function render(line) {
  const el = document.createElement("div");
  el.className = `line ${line.kind}`;
  const text = (cls, t) => Object.assign(document.createElement("span"), { className: cls, textContent: t });
  if (line.kind === "command") el.append(text("ps1", "❯ "), text("cmd", line.text));
  else if (line.kind === "question") {
    el.append(text("q", `? ${line.text}`));
    for (const o of line.options) {
      const opt = text(`opt${o === line.answer ? " chosen" : ""}`, `${o === line.answer ? "●" : "○"} ${o}`);
      el.append(opt);
    }
  } else if (line.kind === "answer") el.append(text("a", `↳ ${line.auto ? "auto · " : ""}${line.text}`));
  else if (line.kind === "phase") el.append(text("ph", `━━ ${line.text}`));
  else if (line.kind === "fact") el.append(text("f", `   ${line.text}`));
  else if (line.kind === "item") el.append(text("i", `   ${line.text}`));
  else if (line.kind === "done") el.append(text("d", `✓ ${line.text}`));
  else el.append(text("t", line.text));
  return el;
}

export function initSession(root, replay, candidates) {
  const screen = root.querySelector(".term .screen-body");
  const thumbs = root.querySelector(".term .thumbs");
  const time = root.querySelector(".clock");
  const play = root.querySelector("button.play");
  const skip = root.querySelector("button.skip");
  const lines = replay.lines;
  const total = replay.duration;
  // Each line's moment in the replay: the run's own time, scaled, never closer than STEP_MIN.
  const when = [];
  lines.forEach((l, i) => {
    const scaled = (l.at / total) * REPLAY_SECONDS;
    when.push(i ? Math.max(scaled, when[i - 1] + STEP_MIN) : 0);
  });

  let timers = [];
  const stop = () => { timers.forEach(clearTimeout); timers = []; };

  function show(i) {
    const line = lines[i];
    const el = render(line);
    screen.append(el);
    if (line.kind === "done") {
      thumbs.replaceChildren(...candidates.map((src) => Object.assign(document.createElement("img"), { src, alt: "" })));
      thumbs.hidden = false;
    }
    time.textContent = `${clock(line.at)} of ${clock(total)} real time`;
    screen.scrollTop = screen.scrollHeight;
  }

  function reset() {
    stop();
    screen.replaceChildren();
    thumbs.hidden = true;
    thumbs.replaceChildren();
  }

  function finish() {
    reset();
    lines.forEach((_, i) => show(i));
    play.textContent = "Replay";
  }

  play.addEventListener("click", () => {
    reset();
    play.textContent = "Playing…";
    lines.forEach((_, i) => timers.push(setTimeout(() => {
      show(i);
      if (i === lines.length - 1) play.textContent = "Replay";
    }, when[i] * 1000)));
  });
  skip.addEventListener("click", finish);

  time.textContent = `${clock(total)} real time · replays in ${REPLAY_SECONDS} s`;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
}
