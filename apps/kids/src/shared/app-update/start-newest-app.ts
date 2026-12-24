const MAX_WAIT_MS = 15_000;

/** Looks for a new app, waits until it is installed and starts it. Without one, only starts anew. */
export async function startNewestApp(): Promise<void> {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await Promise.race([installNewest(registration), wait(MAX_WAIT_MS)]);
  } catch {
    // Offline or refused: starting anew still helps when the new app is already here.
  }
  window.location.reload();
}

async function installNewest(registration: ServiceWorkerRegistration): Promise<void> {
  await registration.update();
  const worker = registration.installing ?? registration.waiting;
  if (!worker) return;
  await new Promise<void>((resolve) => {
    const settle = () => {
      if (worker.state === 'activated' || worker.state === 'redundant') resolve();
    };
    worker.addEventListener('statechange', settle);
    settle();
  });
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
