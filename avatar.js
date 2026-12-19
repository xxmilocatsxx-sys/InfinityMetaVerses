(() => {
  'use strict';
  const preview = document.getElementById('avatarPreview');
  const controls = {
    skin: document.getElementById('skinColor'),
    shirt: document.getElementById('shirtColor'),
    pants: document.getElementById('pantsColor')
  };
  const defaults = { skin: '#f2c6a0', shirt: '#335fff', pants: '#26364f' };
  function update() {
    preview.style.setProperty('--skin', controls.skin.value);
    preview.style.setProperty('--shirt', controls.shirt.value);
    preview.style.setProperty('--pants', controls.pants.value);
  }
  Object.values(controls).forEach(control => control.addEventListener('change', update));
  document.getElementById('resetAvatar').addEventListener('click', () => {
    Object.entries(controls).forEach(([key, control]) => control.value = defaults[key]);
    update();
  });
})();