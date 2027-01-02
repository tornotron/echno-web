/*
 * Accessibility and phone keyboard fixes for the pages inherited from Keycloak.
 * They are made here rather than in copies of the templates, so the templates
 * stay Keycloak's own. Every form still works if this does not run.
 */
document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  // Keycloak names the language only when the realm offers several.
  if (!root.lang) root.lang = 'en';

  const controls = 'input:not([type="hidden"]), select, textarea';

  // Labels that point at a field which does not exist.
  for (const label of document.querySelectorAll('label[for]')) {
    if (document.querySelector(`#${CSS.escape(label.htmlFor)}`)) continue;
    const field = label.closest('.ec-group')?.querySelector(controls);
    if (field?.id) label.htmlFor = field.id;
  }

  // Read a field's hint and error out with the field.
  for (const note of document.querySelectorAll(
    '[id^="input-error-"]:not([id^="input-error-client-"]), [id^="form-help-text-"]'
  )) {
    const name = note.id.replace(
      /^(input-error-|form-help-text-(before|after)-)/,
      ''
    );
    const named = document.querySelector(`#${CSS.escape(name)}`);
    const field = named?.matches(controls)
      ? named
      : note.closest('.ec-group')?.querySelector(controls);
    if (!field) continue;
    const ids = new Set(
      (field.getAttribute('aria-describedby') ?? '').split(' ')
    );
    ids.add(note.id);
    field.setAttribute('aria-describedby', [...ids].join(' ').trim());
  }

  for (const alert of document.querySelectorAll('.ec-alert')) {
    alert.setAttribute(
      'role',
      alert.classList.contains('pf-m-danger') ? 'alert' : 'status'
    );
  }

  // Some notices use the same sentence as title and text.
  const title = document.querySelector('#kc-page-title')?.textContent.trim();
  const notice = document.querySelector('#kc-info-message > p:first-child');
  if (title && notice?.textContent.trim() === title) notice.hidden = true;

  // Rows that Keycloak made clickable for a mouse only.
  for (const row of document.querySelectorAll(
    'div[onclick], a[onclick]:not([href])'
  )) {
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      row.click();
    });
  }

  // Which of several authenticator apps the code is for.
  const tiles = [...document.querySelectorAll('div.ec-tile[onclick]')];
  if (tiles.length > 0) {
    const chosen = document.querySelector('#selectedCredentialId')?.value;
    const current =
      tiles.find(
        (tile) => chosen && tile.getAttribute('onclick').includes(chosen)
      ) ?? tiles[0];
    current.classList.add('ec-selected');
    const announce = () => {
      for (const tile of tiles) {
        tile.setAttribute(
          'aria-pressed',
          String(tile.classList.contains('ec-selected'))
        );
      }
    };
    announce();
    for (const tile of tiles) tile.addEventListener('click', announce);
  }

  // Stop phones from capitalising or correcting names, addresses and codes.
  for (const field of document.querySelectorAll(
    '#username, #email, #otp, #totp, #recoveryCodeInput, #device-user-code'
  )) {
    field.setAttribute('autocapitalize', 'none');
    field.setAttribute('autocorrect', 'off');
    field.spellcheck = false;
  }
  for (const field of document.querySelectorAll('#otp, #totp')) {
    field.inputMode = 'numeric';
    field.autocomplete = 'one-time-code';
  }

  // Start at the first field that needs fixing.
  const invalid = document.querySelector('[aria-invalid="true"]');
  if (invalid && !invalid.disabled) invalid.focus();
});
