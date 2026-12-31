const $ = (id) => document.getElementById(id),
  canvas = $("world");
function fail(
  message = "The plaza needs WebGL 2. Enable graphics acceleration or try another browser.",
) {
  $("loading").style.display = "grid";
  $("loading").innerHTML =
    message + '<button onclick="location.reload()">Try again</button>';
}
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  fail();
});
if (canvas.getContext("webgl2", { antialias: true })) {
  $("loading").querySelector("progress").value = 36;
  import("./main").catch((e) => {
    console.error(e);
    fail("The plaza could not load. Check your connection and try again.");
  });
} else fail();
