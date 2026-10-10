export default defineBackground(() => {
  // Block list and site interception (JAC-12, JAC-13) will live here.
  console.log('Garden background started', { id: browser.runtime.id });
});
