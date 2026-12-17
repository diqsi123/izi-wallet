const icons = {
  grid:'<path d="M2 6C2 5.45 2.448 5 3 5H21C21.552 5 22 5.45 22 6C22 6.55 21.552 7 21 7H3C2.448 7 2 6.55 2 6Z"/><path d="M2 12C2 11.45 2.448 11 3 11H21C21.552 11 22 11.45 22 12C22 12.55 21.552 13 21 13H3C2.448 13 2 12.55 2 12Z"/><path d="M2 18C2 17.45 2.448 17 3 17H15C15.552 17 16 17.45 16 18C16 18.55 15.552 19 15 19H3C2.448 19 2 18.55 2 18Z"/>',
  search:'<path d="M11 2C6.029 2 2 6.03 2 11C2 15.97 6.029 20 11 20C13.125 20 15.078 19.26 16.618 18.03L20.293 21.71C20.683 22.1 21.317 22.1 21.707 21.71C22.098 21.32 22.098 20.68 21.707 20.29L18.032 16.62C19.264 15.08 20 13.13 20 11C20 6.03 15.971 2 11 2ZM4 11C4 7.13 7.134 4 11 4C14.866 4 18 7.13 18 11C18 14.87 14.866 18 11 18C7.134 18 4 14.87 4 11Z" fill-rule="evenodd"/>',
  down:'<path d="M5.29 8.293C5.68 7.902 6.32 7.902 6.71 8.293L12 13.586L17.29 8.293C17.68 7.902 18.32 7.902 18.71 8.293C19.1 8.683 19.1 9.317 18.71 9.707L12.71 15.707C12.32 16.098 11.68 16.098 11.29 15.707L5.29 9.707C4.9 9.317 4.9 8.683 5.29 8.293Z" fill-rule="evenodd"/>',
  box:'<path d="M10.92 3.76 5.45 6.49 3.32 5.17a.56.56 0 0 1 .04-.97l5.09-2.55a.91.91 0 0 1 .95.09l1.58 1.17a.49.49 0 0 1-.06.85Zm2.16 0 5.47 2.73 2.13-1.32a.56.56 0 0 0-.04-.97l-5.09-2.55a.91.91 0 0 0-.95.09l-1.58 1.17a.49.49 0 0 0 .06.85Z"/><path d="m4.74 7.97 6.38 3.18a.45.45 0 0 1 .16.68l-2.39 3.05a.72.72 0 0 1-.88.2L1.4 11.77a.47.47 0 0 1-.16-.72l2.56-2.91a.77.77 0 0 1 .94-.17Zm14.52 0-6.38 3.18a.45.45 0 0 0-.16.68l2.39 3.05a.72.72 0 0 0 .88.2l6.61-3.31a.47.47 0 0 0 .16-.72L20.2 8.14a.77.77 0 0 0-.94-.17Z"/><path d="m4.04 14.65 3.21 1.61a2.29 2.29 0 0 0 2.88-.63l1.13-1.45v7.53l-6.51-3.25a1.28 1.28 0 0 1-.71-1.14Zm15.92 0-3.21 1.61a2.29 2.29 0 0 1-2.88-.63l-1.13-1.45v7.53l6.51-3.25a1.28 1.28 0 0 0 .71-1.14Z"/>',
  shield:'<g transform="scale(1.5)"><path d="M8 0.959961C8.256 0.959961 8.496 1.00796 8.736 1.08796L13.472 2.75196C14.024 2.94396 14.4 3.45596 14.4 4.04796V7.42396C14.4 10.656 12.368 13.144 8.664 14.88C8.24 15.08 7.76 15.08 7.336 14.88C3.632 13.144 1.6 10.656 1.6 7.42396V4.04796C1.6 3.45596 1.976 2.94396 2.528 2.75196L7.264 1.08796C7.504 1.00796 7.744 0.959961 8 0.959961ZM4.536 7.91996L6.56 9.95996C6.912 10.312 7.464 10.32 7.816 9.96796L11.576 6.19196C11.912 5.85596 11.912 5.31996 11.576 4.98396C11.24 4.64796 10.704 4.64796 10.368 4.98396L7.192 8.16796L5.744 6.71196C5.408 6.37596 4.872 6.37596 4.536 6.71196C4.2 7.04796 4.2 7.58396 4.536 7.91996Z" fill-rule="evenodd"/></g>',
  chat:'<path fill-rule="evenodd" d="M12 3a9 9 0 0 0-8.1 12.9l-.8 3.9a1 1 0 0 0 1.2 1.2l4-.9A9 9 0 1 0 12 3Zm-4.5 8.1a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3Zm4.5 0a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3Zm4.5 0a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3Z"/>',
  bell:'<path d="M10.5 3.5a1.5 1.5 0 0 1 3 0v.4a6.3 6.3 0 0 1 4.8 6.1v1.7c0 1.9.6 3.2 1.8 4.6.6.8.1 1.9-.9 1.9H4.8c-1 0-1.5-1.1-.9-1.9 1.2-1.4 1.8-2.7 1.8-4.6V10a6.3 6.3 0 0 1 4.8-6.1v-.4Zm-1.3 16h5.6a2.9 2.9 0 0 1-5.6 0Z"/>',
  user:'<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.1"/><path d="M5 19c.6-3 3.1-4.8 7-4.8s6.4 1.8 7 4.8"/></g>'
};

Object.assign(icons,{
  check:'M5 12.5 9.5 17 19 7',
  back:'M20 12H4m7 7-7-7 7-7',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  right:'M9 5l7 7-7 7',
  close:'m6 6 12 12M6 18 18 6',
  plus:'M4 12h16M12 4v16',
  info:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18M12 11v5m0-9v.4',
  question:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1.6 1.3-1.7 1.6-1.7 2.7m0 3v.1',
  clock:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18M12 7v5l3 2',
  wallet:'M20 9V8a2 2 0 0 0-2-2H5a2 2 0 0 1-.2-4h11M3 4v14a3 3 0 0 0 3 3h12a2 2 0 0 0 2-2v-3m1-6h-5a3 3 0 0 0 0 6h5zM16.5 13h.3',
  history:'M3 4v5h5m-4.8 0A9 9 0 1 1 4 16M12 7v5l3 2',
  settings:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  copy:'M11 8h7q3 0 3 3v7q0 3-3 3h-7q-3 0-3-3v-7q0-3 3-3ZM4 16q-1-1-1-3V6q0-3 3-3h7q2 0 3 1',
  book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
  file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h5',
  bank:'M3 9h18L12 3 3 9Zm0 12h18M6 12v6m6-6v6m6-6v6',
  warn:'M10 4 2 18q-1 3 2 3h16q3 0 2-3L14 4q-2-3-4 0M12 10v4m0 3v.2',
  tg:'<path d="M21 3 2.3 10.4c-1.2.5-1.1 1.2-.1 1.5l4.7 1.5 10.7-6.7c.5-.3.8-.1.4.3l-8.6 7.8-.3 4.6c.6 0 .9-.3 1.3-.7l2.2-2.1 4.6 3.4c.9.5 1.5.3 1.8-.9L22 4.4c.3-1.3-.2-1.8-1-1.4Z"/>'
})
// Match the disc and tick in a single coordinate system, including at 1×.
function selectionMark(className='chosen-mark'){
  return `<span class="${className}" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <circle class="mark-ring" cx="8" cy="8" r="7.25" stroke="#696970" stroke-width="1.5"/>
    <g class="mark-ink">
      <circle cx="8" cy="8" r="8" fill="currentColor"/>
      <path d="M4.4 8.15 6.85 10.6 11.7 5.55" stroke="#0e3025" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </svg></span>`
}
function icon(key,size=18){
  const shape=icons[key]
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor">${shape.startsWith('<')?shape:`<path d="${shape}" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`}</svg>`
}

// The slot and paper share an axis. The first and last animation frames
// show identical copies of the print, exactly one receipt (72 units) apart.
function transactionReceipt(){
  return `<div class="history-art" aria-hidden="true">
    <svg viewBox="0 0 136 136" width="128" height="128" fill="none" stroke-linecap="round" stroke-linejoin="round" focusable="false">
      <defs>
        <linearGradient id="receipt-ink" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-68" y2="0">
          <stop stop-color="white" stop-opacity="0"/>
          <stop offset=".13" stop-color="white"/>
          <stop offset=".90" stop-color="white"/>
          <stop offset="1" stop-color="white" stop-opacity="0"/>
        </linearGradient>
        <mask id="receipt-window" maskUnits="userSpaceOnUse" x="0" y="-68" width="50" height="68">
          <path fill="url(#receipt-ink)" d="M0-68H50V0H0Z"/>
        </mask>
        <g id="receipt-print">
          <path transform="translate(19 -65) scale(.128)" fill="#a2a2a2" d="M21.4227 108C21.4227 108 22.3488 100.555 23.5165 95.9017C30.9917 69.126 76.8201 37.3832 76.8201 37.3832C76.8201 37.3832 31.6689 55.2108 30.2671 37.3832C29.7087 30.2821 36.297 20.1366 36.297 20.1366C36.297 20.1366 57.4148 28.7392 71.6294 28.7392C85.844 28.7392 106.961 20.1366 106.961 20.1366C106.961 20.1366 106.064 24.5676 104.911 29.2214C97.5221 59.0539 51.5206 90.7534 51.5206 90.7534C51.5206 90.7534 96.7199 72.9089 98.1165 90.7534C98.6724 97.8546 92.0872 108 92.0872 108C92.0872 108 70.9826 99.2602 56.7548 99.2602C42.527 99.2602 21.4227 108 21.4227 108Z"/>
          <g stroke="#919191" stroke-width="1.45">
            <path d="M7-40h5M7-29h5"/>
            <path d="M9.5-42.5v5" opacity="var(--first-plus,1)"/>
            <path d="M9.5-31.5v5" opacity="var(--second-plus,0)"/>
          </g>
          <path d="M16-40h10M35-40h8M16-29h6M32-29h11" stroke="#707070" stroke-width="1.75"/>
          <path d="M7-20H43" stroke="#606060" stroke-dasharray="2 2.85"/>
          <path d="M7-11h11M30-11h13" stroke="#939393" stroke-width="2.1"/>
        </g>
      </defs>
      <g stroke-width="1.1">
        <path d="M18.1 78v15.5Q18.1 95.55 21 97l58 29c3.86 1.94 10.14 1.94 14 0l22-11q2.9-1.45 2.9-3.5V96" fill="#222222" stroke="#656565"/>
        <path d="M18.1 89.5q0 2.05 2.9 3.5l58 29c3.86 1.94 10.14 1.94 14 0l22-11q2.9-1.45 2.9-3.5M86 111.95v11.5" stroke="#414141"/>
        <path d="M21 74.5l22-11c3.86-1.94 10.14-1.94 14 0l58 29c3.86 1.94 3.86 5.06 0 7l-22 11c-3.86 1.94-10.14 1.94-14 0l-58-29c-3.86-1.94-3.86-5.06 0-7Z" fill="#252525" stroke="#747474"/>
        <rect x="7" y="14.75" width="58" height="6.5" rx="3.25" transform="matrix(1 .5 1 -.5 14 78)" fill="#141414" stroke="#555"/>
      </g>
      <g transform="matrix(1 .5 0 1 43 74.5)">
        <g class="receipt-paper">
          <path d="M14-69H64C73-69 76-61 76-52H14Z" fill="#222" stroke="#565656"/>
          <path d="M0 0V-46C0-61 5-69 14-69H64C55-69 50-61 50-46V0" fill="#282828" stroke="#919191" stroke-width="1.1"/>
          <g mask="url(#receipt-window)">
            <g class="receipt-feed">
              <use href="#receipt-print"/>
              <use href="#receipt-print" y="72"/>
            </g>
          </g>
        </g>
      </g>
    </svg>
  </div>`
}

// All operation glyphs use a 24-unit viewBox and a common optical centre.
function operationGlyph(state){
  const paths={
    waiting:`<circle cx="12" cy="12" r="9.25"/><path class="hand short" d="M12 12 15.5 14"/><path class="hand long" d="M12 12V6.4"/>`,
    processing:`<circle cx="12" cy="12" r="9" opacity=".22"/><g class="orbit"><path d="M12 3a9 9 0 0 1 9 9"/><circle cx="21" cy="12" r="1.4" fill="currentColor" stroke="none"/></g>`,
    success:`<path class="done-base" d="m3.45 12.35 5.59 5.53L20.55 6.35"/><path class="done-ink" pathLength="1" d="m3.45 12.35 5.59 5.53L20.55 6.35"/>`,
    failed:`<circle cx="12" cy="12" r="9.25"/><path class="warn-ink" d="M12 7.3v5.3M12 16.4v.1"/>`,
    expired:`<g class="sand"><path d="M5 3.25h14M5 20.75h14M6.5 3.5v2.05c0 3.4 3.4 4.42 4.22 6.45C9.9 14.03 6.5 15.05 6.5 18.45v2.05M17.5 3.5v2.05c0 3.4-3.4 4.42-4.22 6.45.82 2.03 4.22 3.05 4.22 6.45v2.05"/><path d="M9.3 18.55q2.7-4.8 5.4 0Z" fill="currentColor" stroke="none"/></g>`,
    cancelled:`<circle cx="12" cy="12" r="9.25"/><path class="cancel-ink" d="m8.6 8.6 6.8 6.8m-6.8 0 6.8-6.8"/>`
  }
  return `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${state==='success'?2.9:2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[state]}</svg>`
}
function transferGlyph(){
  return `<svg class="transfer-flow" width="36" height="24" viewBox="0 0 36 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="m5 7 5 5-5 5"/><path d="m15 7 5 5-5 5"/><path d="m25 7 5 5-5 5"/>
  </svg>`
}

