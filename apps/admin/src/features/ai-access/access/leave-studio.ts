/** Leaves the Studio for an address that our own server returned. Apart so that tests can replace it. */
export function leaveStudio(address: string): void {
  window.location.assign(address);
}
