/* SADACTYL theme runtime: applies theme.json accent/layout to the panel DOM. Front-end only. */
(function(){try{var t=JSON.parse(localStorage.getItem('sadactyl-theme')||'{}');if(t.accent)document.documentElement.style.setProperty('--sad-accent',t.accent);}catch(e){}})();
