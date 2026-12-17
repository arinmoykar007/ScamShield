// Probe loopback services only. Do not load the application's private environment.
const { existsSync } = require("node:fs");
const { connect } = require("node:net");
const { setTimeout: sleep } = require("node:timers/promises");

const api = "http://127.0.0.1:4000/api/v1";
const site = "http://localhost:5173";
const mongoHelp =
  "Check backend/.env locally, MongoDB connectivity, database permissions and your current Atlas IP entry. Keep TLS verification on.";

function occupied(host, port) {
  return new Promise((resolve) => {
    const socket = connect({ host, port });
    function finish(busy) {
      socket.destroy();
      resolve(busy);
    }
    socket.setTimeout(1000, () => finish(true));
    socket.once("connect", () => finish(true));
    socket.once("error", (error) =>
      finish(
        !["ECONNREFUSED", "EAFNOSUPPORT", "EADDRNOTAVAIL"].includes(error.code),
      ),
    );
  });
}

async function matches(url, test) {
  try {
    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(1800),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return false;
    }
    return test(await response.text());
  } catch {
    return false;
  }
}

function backend() {
  return matches(api + "/openapi.json", (text) => {
    const spec = JSON.parse(text);
    return (
      spec.info?.title === "ScamShield" && !!spec.paths?.["/auth/current"]?.get
    );
  });
}

function frontend() {
  // The live Vite plugin prepends this layer declaration only in live mode.
  return matches(
    site,
    (html) =>
      html.includes("<title>ScamShield</title>") &&
      html.includes("/src/main.tsx") &&
      html.includes("@layer theme, base, components, utilities;"),
  );
}

async function preflight(service) {
  const isApi = service === "backend";
  const port = isApi ? 4000 : 5173;
  const hosts = isApi ? ["127.0.0.1"] : ["127.0.0.1", "::1"];
  const listeners = await Promise.all(
    hosts.map((host) => occupied(host, port)),
  );
  if (listeners.some(Boolean)) {
    if (
      listeners.filter(Boolean).length > 1 ||
      !(await (isApi ? backend() : frontend()))
    ) {
      console.error(
        "Port " +
          port +
          " is occupied or ambiguous. Check for another app or mock mode. No process was stopped.",
      );
      return 1;
    }
    console.log("Reusing ScamShield " + service + " on port " + port + ".");
    return 0;
  }
  if (
    !existsSync(service + "/package.json") ||
    !existsSync(service + "/node_modules/" + (isApi ? "tsx" : "vite"))
  ) {
    console.error(
      "Check the " +
        service +
        " folder and run npm.cmd ci there once if dependencies are missing.",
    );
    return 1;
  }
  if (isApi && !existsSync("backend/.env")) {
    console.error(
      "Missing backend/.env. See README.md for private configuration.",
    );
    return 1;
  }
  return 2;
}

async function ready(wait) {
  let diagnostic = "Startup timed out.";
  const deadline = setTimeout(() => {
    console.error(diagnostic);
    process.exit(1);
  }, 60000);
  const ping = (base) =>
    matches(base + "/ready", (text) => JSON.parse(text).ready === true);
  try {
    do {
      if (!(await backend())) {
        diagnostic = "Backend unavailable on port 4000. " + mongoHelp;
      } else if (!(await ping(api))) {
        diagnostic = "MongoDB is not ready. " + mongoHelp;
      } else if (!(await frontend())) {
        diagnostic =
          "Live Vite frontend unavailable on port 5173. Check the frontend window and stop any mock server you started.";
      } else if (!(await ping(site + "/api/v1"))) {
        diagnostic =
          "Live API proxy is not ready. Check the frontend window and backend port 4000.";
      } else {
        console.log("ScamShield API, MongoDB and live frontend are ready.");
        return 0;
      }
      if (wait) await sleep(1500);
    } while (wait);
    console.error(diagnostic);
    return 1;
  } finally {
    clearTimeout(deadline);
  }
}

async function main(command) {
  if (command === "backend" || command === "frontend")
    return preflight(command);
  if (command === "wait" || command === "check")
    return ready(command === "wait");
  return 1;
}

main(process.argv[2]).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("Local readiness check failed. See README.md.");
    process.exitCode = 1;
  },
);
