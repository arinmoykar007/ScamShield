// Load GIS only inside the dedicated same-origin frame after local reauthentication.
window.addEventListener('message', function initialize(event) {
  if (
    window === parent ||
    event.source !== parent ||
    event.origin !== location.origin ||
    event.data?.type !== 'init'
  )
    return;
  window.removeEventListener('message', initialize);
  const { client, nonce, language } = event.data;
  document.documentElement.lang = language;
  const send = (data) => parent.postMessage(data, location.origin);
  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  script.onerror = () => send({ type: 'failed' });
  script.onload = () => {
    try {
      const id = window.google.accounts.id;
      id.initialize({
        client_id: client,
        nonce,
        auto_select: false,
        ux_mode: 'popup',
        callback: ({ credential }) => send({ type: 'credential', credential }),
      });
      id.renderButton(document.getElementById('button'), {
        type: 'standard',
        text: 'continue_with',
        locale: language,
        size: 'medium',
      });
    } catch {
      send({ type: 'failed' });
    }
  };
  document.head.append(script);
});
