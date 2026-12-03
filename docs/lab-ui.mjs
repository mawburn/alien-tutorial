const html = String.raw
export const stage = (title, aria, buttons = '', footer = '') => html`
  <div class="stage">
    <div class="stage-head"><h2>${title}</h2><div class="buttons">${buttons}</div></div>
    <div class="viewport"><canvas role="img" aria-label="${aria}"></canvas></div>
    <div class="stage-foot">${footer}</div>
  </div>`
export const lab = (controls, view) => '<div class="lab"><div class="controls">' + controls + '</div>' + view + '</div>'
export const range = (id, label, min, max, value, step = 1) => html`
  <div class="range"><label for="${id}">${label}<output id="${id}-value"></output></label>
  <input id="${id}" type="range" min="${min}" max="${max}" value="${value}" step="${step}"></div>`
export const button = (id, label) => html`<button id="${id}" class="button" type="button">${label}</button>`
