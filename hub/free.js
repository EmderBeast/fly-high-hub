(function () {
  const wiki = location.pathname.indexOf("/wiki/") === 0;
  const paths = {"team-builder":"teambuilder","exercising-questions":"exercising","client/download":"/client/download/","client/tests":"/client/tests/","scan/app":"/client/download/#android"};
  function route() {
    const key = location.hash.slice(1).replace(/^wiki\//, "");
    if (wiki) {
      if (key !== "teambuilder" && key !== "exercising") {
        document.documentElement.hidden = true;
        location.replace("/");
      }
      return;
    }
    const video = /^video\/([\w.\-]+)/.exec(key);   // shared video link: guides play there without access
    if (video) { location.replace("/v/" + video[1]); return; }
    const target = Object.prototype.hasOwnProperty.call(paths,key) && paths[key];
    if (target) location.replace(target[0] === "/" ? target : "/wiki/#"+target);
  }
  if (wiki) {
    const css = document.createElement("style");
    css.textContent = "#snav .snav-sec,#snav .tab:not([data-tab=teambuilder]):not([data-tab=exercising]){display:none!important} #snav #tabTB,#snav #tabQ{display:block!important} #snav a.free-link{color:inherit;display:block;padding:12px}";
    document.head.appendChild(css);
    document.addEventListener("DOMContentLoaded", function () {
      const nav = document.getElementById("snav");
      if (nav) {
        const a = document.createElement("a");
        a.className = "free-link"; a.href = "/"; a.textContent = "← Help the sim";
        nav.appendChild(a);
      }
    });
  }
  route();
  addEventListener("hashchange",route,true);
  const leave = document.getElementById("leave");
  if (leave) leave.onclick = async function () {
    const r = await fetch("/api/acct/logout",{method:"POST"});
    if (r.ok) location.replace("/");
  };
})();
