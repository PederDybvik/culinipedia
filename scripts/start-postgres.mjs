import { spawnSync } from "node:child_process";

const containerName = "culinipedia-postgres";
const image = "postgres:16";
const dbName = "culinipedia";
const dbUser = "culinipedia";
const dbPassword = "culinipedia";
const port = "5432";

function runPodman(args, options = {}) {
  const result = spawnSync("podman", args, {
    encoding: "utf8",
    stdio: options.stdio ?? "pipe",
  });

  if (options.allowFailure) {
    return result;
  }

  if (result.status !== 0) {
    const message = result.stderr || result.stdout || `podman ${args.join(" ")} failed`;
    throw new Error(message.trim());
  }

  return result;
}

function containerExists() {
  return runPodman(["container", "exists", containerName], {
    allowFailure: true,
  }).status === 0;
}

function containerIsRunning() {
  const result = runPodman(
    ["inspect", "-f", "{{.State.Running}}", containerName],
    { allowFailure: true },
  );

  return result.status === 0 && result.stdout.trim() === "true";
}

function waitForDatabase() {
  for (let attempt = 1; attempt <= 30; attempt += 1) {
    const result = runPodman(
      ["exec", containerName, "pg_isready", "-U", dbUser, "-d", dbName],
      { allowFailure: true },
    );

    if (result.status === 0) {
      return;
    }

    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
  }

  throw new Error("Postgres did not become ready within 30 seconds.");
}

if (containerExists()) {
  if (!containerIsRunning()) {
    runPodman(["start", containerName], { stdio: "inherit" });
  }
} else {
  runPodman(
    [
      "run",
      "--name",
      containerName,
      "-e",
      `POSTGRES_USER=${dbUser}`,
      "-e",
      `POSTGRES_PASSWORD=${dbPassword}`,
      "-e",
      `POSTGRES_DB=${dbName}`,
      "-p",
      `${port}:5432`,
      "-v",
      "culinipedia-postgres-data:/var/lib/postgresql/data",
      "-d",
      image,
    ],
    { stdio: "inherit" },
  );
}

waitForDatabase();
console.log(`Postgres is ready at postgresql://${dbUser}:${dbPassword}@localhost:${port}/${dbName}`);
