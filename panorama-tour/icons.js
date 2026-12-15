const paths={
 close:'M6 6l12 12M18 6L6 18',arrow:'M4 12h15m-6-6 6 6-6 6',external:'M14 4h6v6M20 4l-9 9M10 5H5v14h14v-5',
 search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',zoom:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M6 10h8M10 6v8',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',calendar:'M4 5h16v16H4zM8 2v6M16 2v6M4 10h16M8 14h2M14 14h2M8 18h2',
 cutlery:'M4 3v5q0 3 3 3t3-3V3M7 3v19M18 3q-4 6-2 10h4M20 3v19',plan:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
 pin:'M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 1 1 14 0M14 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0',guests:'M16 21v-3a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v3M13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 3a4 4 0 0 1 0 8M21 21v-3a4 4 0 0 0-3-4',
 all:'M5 3h14v18H5zM8 7h8M8 11h8M8 15h5',appetizer:'M2 17h20M4 17a8 8 0 0 1 16 0M10 6h4M12 6V3M3 21h18',leaf:'M20 3C8 1 1 10 6 17s17-1 14-14M4 21L17 7M10 15v-5M10 15h6',soup:'M3 12h18a9 9 0 0 1-18 0M7 21h10M8 2c-3 3 3 4 0 7M14 2c-3 3 3 4 0 7',main:'M2 19h20M4 16a8 8 0 0 1 16 0M10 5h4M12 5V2',pasta:'M3 17h18M4 17q8 8 16 0M7 17V8q0-6 4-4v13M13 17V5q4-3 4 3v9',flame:'M12 2c3 6 9 7 8 14s-15 8-16 0c-1-4 2-7 4-9-1 5 2 7 3 5s1-5 1-10M12 13c-5 7 4 10 4 4l-4-4',dessert:'M3 10l14-6 4 6v11H3zM3 15h18M12 6V3M10 3h4',wine:'M8 2h8l2 8c0 6-12 6-12 0zM12 15v7M8 22h8M7 8h10'};
export function icon(name){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.all}"/></svg>`}
export function hydrateIcons(root=document){root.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))}
